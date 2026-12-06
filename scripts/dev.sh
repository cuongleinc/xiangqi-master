#!/bin/bash
set -e

echo "🏯 Xiangqi Master — Local Dev (100% Browser AI, Zero Docker)"
echo "=========================================================="
echo ""

echo "🔨 Building shared workspace packages..."
pnpm --filter=@repo/shared build
pnpm --filter=@repo/xiangqi-core build
echo ""

echo "🎨 Starting Web Dev Server (http://localhost:5173)..."
pnpm --filter=@repo/web dev
