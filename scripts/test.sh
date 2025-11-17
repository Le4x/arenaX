#!/bin/bash
# Script de test complet

set -e

echo "🧪 Running tests..."

# Backend tests
echo "Testing backend..."
cd backend
pnpm test
cd ..

# Frontend tests
echo "Testing web-player..."
cd apps/web-player
pnpm test
cd ../..

echo "Testing web-screen..."
cd apps/web-screen
pnpm test
cd ../..

# E2E tests (if implemented)
if [ -d "tests/e2e" ]; then
  echo "Running E2E tests..."
  cd tests/e2e
  pnpm test:e2e
  cd ../..
fi

echo "✅ All tests passed!"
