#!/bin/bash
set -euo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." &>/dev/null && pwd)"
DIST_DIR="$ROOT_DIR/dist/lambda"
ZIP_PATH="$ROOT_DIR/dist/commercial-lending-lambda.zip"

echo "🧹 Cleaning previous Lambda build..."
rm -rf "$DIST_DIR" "$ZIP_PATH"
mkdir -p "$DIST_DIR"

echo "📦 Copying server sources..."
cp -R "$ROOT_DIR/server" "$DIST_DIR/server"

echo "📄 Preparing package manifest..."
cp "$ROOT_DIR/lambda/package.json" "$DIST_DIR/package.json"

pushd "$DIST_DIR" >/dev/null
echo "📥 Installing Lambda dependencies..."
npm install --omit=dev >/dev/null

echo "🧾 Writing environment placeholder..."
cat <<'EOF' > lambda-config.json
{
  "env": {
    "CLOUD_AWS_REGION": "us-east-1",
    "COGNITO_USER_POOL_ID": "us-east-1_example",
    "COGNITO_CLIENT_ID": "example",
    "HUBSPOT_ACCESS_TOKEN": "pat-xxxx",
    "HUBSPOT_CLIENT_SECRET": "",
    "HUBSPOT_PORTAL_ID": ""
  }
}
EOF

echo "🗜️  Creating deployment archive..."
zip -qr "$ZIP_PATH" .
popd >/dev/null

echo "✅ Lambda artifact ready at $ZIP_PATH"
