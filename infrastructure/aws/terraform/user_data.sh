#!/bin/bash
# User Data Script pour initialisation EC2

set -e

# Update system
apt-get update
apt-get upgrade -y

# Install Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs

# Install pnpm
npm install -g pnpm

# Install Nginx
apt-get install -y nginx

# Install PostgreSQL client
apt-get install -y postgresql-client

# Install certbot for Let's Encrypt
apt-get install -y certbot python3-certbot-nginx

# Install Docker (optional)
apt-get install -y docker.io docker-compose
systemctl enable docker
systemctl start docker

# Create arena user
useradd -m -s /bin/bash arena
usermod -aG docker arena

# Setup application directory
mkdir -p /var/www/arena
chown arena:arena /var/www/arena

# Clone repository (à adapter)
# sudo -u arena git clone <your-repo-url> /var/www/arena

# Setup environment
cat > /var/www/arena/.env <<EOF
NODE_ENV=production
DATABASE_URL=postgresql://arena:password@<RDS_ENDPOINT>/arena
JWT_SECRET=<CHANGE_ME>
STRIPE_SECRET_KEY=<STRIPE_KEY>
AWS_REGION=eu-west-1
AWS_S3_BUCKET=arena-media-${environment}
EOF

chown arena:arena /var/www/arena/.env
chmod 600 /var/www/arena/.env

# Setup systemd service
cat > /etc/systemd/system/arena-api.service <<EOF
[Unit]
Description=Arena API Server
After=network.target

[Service]
Type=simple
User=arena
WorkingDirectory=/var/www/arena/backend
ExecStart=/usr/bin/node dist/index.js
Restart=always
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
EOF

cat > /etc/systemd/system/arena-ws.service <<EOF
[Unit]
Description=Arena WebSocket Server
After=network.target

[Service]
Type=simple
User=arena
WorkingDirectory=/var/www/arena/backend
ExecStart=/usr/bin/node dist/ws-server.js
Restart=always
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable arena-api arena-ws

echo "EC2 initialization complete!"
