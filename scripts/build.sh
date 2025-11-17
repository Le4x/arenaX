#!/bin/bash
# Script de build complet pour Arena Live

set -e

echo "🏗️  Building Arena Live..."

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Clean previous builds
echo -e "${BLUE}Cleaning previous builds...${NC}"
rm -rf apps/*/dist
rm -rf backend/dist
rm -rf packages/*/dist

# Install dependencies
echo -e "${BLUE}Installing dependencies...${NC}"
pnpm install --frozen-lockfile

# Build packages first (dependencies)
echo -e "${BLUE}Building shared packages...${NC}"
cd packages/shared && pnpm build && cd ../..
cd packages/are-format && pnpm build && cd ../..
cd packages/ws-client && pnpm build && cd ../..
cd packages/ui && pnpm build && cd ../..

# Build backend
echo -e "${BLUE}Building backend...${NC}"
cd backend
pnpm build
cd ..

# Build frontend apps
echo -e "${BLUE}Building web player...${NC}"
cd apps/web-player
pnpm build
cd ../..

echo -e "${BLUE}Building web screen...${NC}"
cd apps/web-screen
pnpm build
cd ../..

echo -e "${BLUE}Building web admin...${NC}"
cd apps/web-admin
pnpm build
cd ../..

# Build Tauri app (optional, takes longer)
if [ "$BUILD_TAURI" = "true" ]; then
  echo -e "${BLUE}Building desktop regie (Tauri)...${NC}"
  cd apps/desktop-regie
  pnpm tauri build
  cd ../..
fi

echo -e "${GREEN}✅ Build complete!${NC}"

# Summary
echo ""
echo "📦 Build artifacts:"
echo "  - Backend: backend/dist/"
echo "  - Web Player: apps/web-player/dist/"
echo "  - Web Screen: apps/web-screen/dist/"
echo "  - Web Admin: apps/web-admin/dist/"
if [ "$BUILD_TAURI" = "true" ]; then
  echo "  - Desktop: apps/desktop-regie/src-tauri/target/release/"
fi
