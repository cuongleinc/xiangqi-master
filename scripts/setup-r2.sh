#!/usr/bin/env bash
set -euo pipefail

BUCKET_NAME="xiangqi-nnue"
NNUE_DIR=".pikafish-assets"
NNUE_FILE="$NNUE_DIR/pikafish.nnue"
NNUE_SHA256="7d13d73569a9b571ba0eb20cf1596247bc2a42738967e61afef6482b231e900e"
NNUE_URL="https://huggingface.co/123456Lynguyen/pikafish-engine/resolve/main/pikafish.nnue"

mkdir -p "$NNUE_DIR"

ACTUAL_SHA=""
if [ -f "$NNUE_FILE" ]; then
  ACTUAL_SHA=$(shasum -a 256 "$NNUE_FILE" | awk '{print $1}')
fi

if [ "$ACTUAL_SHA" != "$NNUE_SHA256" ]; then
  echo "▶ Downloading pinned Pikafish NNUE (~50.7 MB, sha256: ${NNUE_SHA256:0:12}...)..."
  curl -fL -o "$NNUE_FILE" "$NNUE_URL"
  ACTUAL_SHA=$(shasum -a 256 "$NNUE_FILE" | awk '{print $1}')
  if [ "$ACTUAL_SHA" != "$NNUE_SHA256" ]; then
    echo "❌ SHA-256 mismatch! Expected $NNUE_SHA256, got $ACTUAL_SHA"
    exit 1
  fi
else
  echo "✓ Verified pinned NNUE at $NNUE_FILE (${NNUE_SHA256:0:12}...)"
fi

echo "▶ Ensuring R2 bucket '$BUCKET_NAME' exists..."
if ! npx wrangler r2 bucket info "$BUCKET_NAME" >/dev/null 2>&1; then
  npx wrangler r2 bucket create "$BUCKET_NAME"
fi

echo "▶ Uploading $NNUE_FILE to R2 ($BUCKET_NAME/pikafish.nnue)..."
npx wrangler r2 object put "$BUCKET_NAME/pikafish.nnue" \
  --file "$NNUE_FILE" \
  --content-type "application/octet-stream" \
  --cache-control "public, max-age=31536000, immutable" \
  --remote

echo "✅ R2 setup complete! Now run: pnpm run deploy"
