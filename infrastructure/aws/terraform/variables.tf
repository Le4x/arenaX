# Variables Terraform pour Arena Live

variable "aws_region" {
  description = "AWS Region"
  default     = "eu-west-1"
}

variable "environment" {
  description = "Environment (dev, staging, prod)"
  default     = "prod"
}

variable "instance_type" {
  description = "EC2 Instance Type"
  default     = "t3.medium"
}

variable "ami_id" {
  description = "AMI ID (Ubuntu 22.04 LTS)"
  default     = "ami-0905a3c97561e0b69" # Ubuntu 22.04 eu-west-1
}

variable "key_name" {
  description = "SSH Key Pair Name"
  type        = string
}

variable "admin_cidr" {
  description = "Admin IP CIDR for SSH access"
  default     = "0.0.0.0/0" # Change this in production!
}

variable "db_instance_class" {
  description = "RDS Instance Class"
  default     = "db.t4g.micro"
}

variable "db_username" {
  description = "Database Username"
  default     = "arena"
  sensitive   = true
}

variable "db_password" {
  description = "Database Password"
  type        = string
  sensitive   = true
}
