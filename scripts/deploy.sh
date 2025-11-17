#!/bin/bash
# Script de déploiement sur AWS EC2

set -e

# Configuration
SERVER_IP="${SERVER_IP:-}"
SERVER_USER="${SERVER_USER:-ubuntu}"
SSH_KEY="${SSH_KEY:-~/.ssh/arena-prod-key}"
REMOTE_DIR="/var/www/arena"

if [ -z "$SERVER_IP" ]; then
  echo "❌ Error: SERVER_IP environment variable not set"
  echo "Usage: SERVER_IP=1.2.3.4 ./scripts/deploy.sh"
  exit 1
fi

echo "🚀 Deploying Arena Live to $SERVER_IP..."

# Build everything
echo "Building project..."
./scripts/build.sh

# Create deployment archive
echo "Creating deployment archive..."
tar -czf arena-deploy.tar.gz \
  backend/dist \
  backend/package.json \
  backend/pnpm-lock.yaml \
  apps/web-player/dist \
  apps/web-screen/dist \
  apps/web-admin/dist \
  package.json

# Upload to server
echo "Uploading to server..."
scp -i "$SSH_KEY" arena-deploy.tar.gz "$SERVER_USER@$SERVER_IP:/tmp/"

# Deploy on server
echo "Deploying on server..."
ssh -i "$SSH_KEY" "$SERVER_USER@$SERVER_IP" << 'EOF'
  set -e

  # Stop services
  sudo systemctl stop arena-api arena-ws || true

  # Backup current version
  sudo mkdir -p /var/www/arena-backups
  sudo cp -r /var/www/arena "/var/www/arena-backups/arena-$(date +%Y%m%d-%H%M%S)" || true

  # Extract new version
  cd /tmp
  tar -xzf arena-deploy.tar.gz

  # Move to target directory
  sudo rsync -av --delete backend/dist/ /var/www/arena/backend/dist/
  sudo rsync -av --delete apps/web-player/dist/ /var/www/arena/frontend/player/
  sudo rsync -av --delete apps/web-screen/dist/ /var/www/arena/frontend/screen/
  sudo rsync -av --delete apps/web-admin/dist/ /var/www/arena/frontend/admin/

  # Install dependencies
  cd /var/www/arena/backend
  sudo -u arena pnpm install --prod --frozen-lockfile

  # Run migrations
  sudo -u arena pnpm migrate

  # Start services
  sudo systemctl start arena-api arena-ws
  sudo systemctl status arena-api arena-ws

  # Cleanup
  rm -f /tmp/arena-deploy.tar.gz

  echo "✅ Deployment complete!"
EOF

# Cleanup local archive
rm -f arena-deploy.tar.gz

echo "✅ Deployment successful!"
echo "🌐 API: https://api.arena.evoludream.com/health"
echo "🌐 Web: https://arena.evoludream.com"
