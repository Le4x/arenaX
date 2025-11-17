# Arena Live 1.0 - AWS Infrastructure avec Terraform

terraform {
  required_version = ">= 1.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = var.aws_region
}

# VPC
resource "aws_vpc" "arena" {
  cidr_block           = "10.0.0.0/16"
  enable_dns_hostnames = true
  enable_dns_support   = true

  tags = {
    Name        = "arena-vpc"
    Environment = var.environment
  }
}

# Subnets
resource "aws_subnet" "public_1" {
  vpc_id                  = aws_vpc.arena.id
  cidr_block              = "10.0.1.0/24"
  availability_zone       = "${var.aws_region}a"
  map_public_ip_on_launch = true

  tags = {
    Name = "arena-public-1"
  }
}

resource "aws_subnet" "public_2" {
  vpc_id                  = aws_vpc.arena.id
  cidr_block              = "10.0.2.0/24"
  availability_zone       = "${var.aws_region}b"
  map_public_ip_on_launch = true

  tags = {
    Name = "arena-public-2"
  }
}

# Internet Gateway
resource "aws_internet_gateway" "arena" {
  vpc_id = aws_vpc.arena.id

  tags = {
    Name = "arena-igw"
  }
}

# Route Table
resource "aws_route_table" "public" {
  vpc_id = aws_vpc.arena.id

  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.arena.id
  }

  tags = {
    Name = "arena-public-rt"
  }
}

resource "aws_route_table_association" "public_1" {
  subnet_id      = aws_subnet.public_1.id
  route_table_id = aws_route_table.public.id
}

resource "aws_route_table_association" "public_2" {
  subnet_id      = aws_subnet.public_2.id
  route_table_id = aws_route_table.public.id
}

# Security Group for EC2
resource "aws_security_group" "arena_ec2" {
  name        = "arena-ec2-sg"
  description = "Security group for Arena EC2 instance"
  vpc_id      = aws_vpc.arena.id

  ingress {
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = [var.admin_cidr]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name = "arena-ec2-sg"
  }
}

# EC2 Instance
resource "aws_instance" "arena" {
  ami           = var.ami_id
  instance_type = var.instance_type
  subnet_id     = aws_subnet.public_1.id
  key_name      = var.key_name

  vpc_security_group_ids = [aws_security_group.arena_ec2.id]

  user_data = templatefile("${path.module}/user_data.sh", {
    environment = var.environment
  })

  root_block_device {
    volume_size = 30
    volume_type = "gp3"
  }

  tags = {
    Name        = "arena-server"
    Environment = var.environment
  }
}

# Elastic IP
resource "aws_eip" "arena" {
  instance = aws_instance.arena.id
  domain   = "vpc"

  tags = {
    Name = "arena-eip"
  }
}

# RDS PostgreSQL
resource "aws_db_subnet_group" "arena" {
  name       = "arena-db-subnet-group"
  subnet_ids = [aws_subnet.public_1.id, aws_subnet.public_2.id]

  tags = {
    Name = "arena-db-subnet-group"
  }
}

resource "aws_security_group" "arena_rds" {
  name        = "arena-rds-sg"
  description = "Security group for Arena RDS"
  vpc_id      = aws_vpc.arena.id

  ingress {
    from_port       = 5432
    to_port         = 5432
    protocol        = "tcp"
    security_groups = [aws_security_group.arena_ec2.id]
  }

  tags = {
    Name = "arena-rds-sg"
  }
}

resource "aws_db_instance" "arena" {
  identifier             = "arena-db"
  engine                 = "postgres"
  engine_version         = "15.4"
  instance_class         = var.db_instance_class
  allocated_storage      = 20
  storage_type           = "gp3"
  db_name                = "arena"
  username               = var.db_username
  password               = var.db_password
  db_subnet_group_name   = aws_db_subnet_group.arena.name
  vpc_security_group_ids = [aws_security_group.arena_rds.id]
  skip_final_snapshot    = var.environment == "dev"
  publicly_accessible    = false

  tags = {
    Name        = "arena-db"
    Environment = var.environment
  }
}

# S3 Bucket for Media Storage
resource "aws_s3_bucket" "arena_media" {
  bucket = "arena-media-${var.environment}"

  tags = {
    Name        = "arena-media"
    Environment = var.environment
  }
}

resource "aws_s3_bucket_versioning" "arena_media" {
  bucket = aws_s3_bucket.arena_media.id

  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_cors_configuration" "arena_media" {
  bucket = aws_s3_bucket.arena_media.id

  cors_rule {
    allowed_headers = ["*"]
    allowed_methods = ["GET", "PUT", "POST", "DELETE"]
    allowed_origins = ["*"]
    max_age_seconds = 3000
  }
}

# Outputs
output "ec2_public_ip" {
  value = aws_eip.arena.public_ip
}

output "rds_endpoint" {
  value = aws_db_instance.arena.endpoint
}

output "s3_bucket_name" {
  value = aws_s3_bucket.arena_media.id
}
