#!/bin/bash
# Script de développement local avec hot reload

set -e

echo "🚀 Starting Arena Live in development mode..."

# Check if dependencies are installed
if [ ! -d "node_modules" ]; then
  echo "📦 Installing dependencies..."
  pnpm install
fi

# Start PostgreSQL with Docker (if needed)
if [ "$USE_DOCKER_DB" = "true" ]; then
  echo "🐳 Starting PostgreSQL..."
  cd infrastructure/docker
  docker-compose up -d postgres
  cd ../..
  sleep 3
fi

# Run migrations
echo "📊 Running migrations..."
cd backend
pnpm migrate || true
cd ..

# Start all services in parallel using turbo
echo "🔄 Starting development servers..."
pnpm dev
