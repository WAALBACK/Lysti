#!/bin/bash

echo "🔄 Starting dependency update process..."
echo ""

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Check for Node.js
if ! command_exists node; then
    echo -e "${RED}❌ Node.js is not installed. Please install Node.js 18+ first.${NC}"
    exit 1
fi

# Check Node version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo -e "${RED}❌ Node.js version 18+ is required. Current version: $(node -v)${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Node.js $(node -v) detected${NC}"
echo ""

# Clean install for main project
echo -e "${YELLOW}📦 Updating main project dependencies...${NC}"
if [ -f "package-lock.json" ]; then
    rm package-lock.json
fi
npm install

echo ""
echo -e "${YELLOW}📦 Updating dashboard dependencies...${NC}"
cd dashboard

if [ -f "package-lock.json" ]; then
    rm package-lock.json
fi

# Install dashboard dependencies
npm install

# Generate Prisma client
echo ""
echo -e "${YELLOW}🗄️  Generating Prisma client...${NC}"
npx prisma generate

# Return to root
cd ..

echo ""
echo -e "${GREEN}✅ All dependencies updated successfully!${NC}"
echo ""
echo "Next steps:"
echo "1. Run 'node scripts/cleanup.js' to remove duplicate files"
echo "2. Run 'npm test' to verify everything is working"
echo "3. Reload the Chrome extension"
echo "4. Start the dashboard with 'cd dashboard && npm run dev'"