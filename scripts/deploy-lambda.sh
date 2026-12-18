#!/bin/bash
set -euo pipefail

if [ -z "${LAMBDA_FUNCTION_NAME:-}" ]; then
  echo "Set LAMBDA_FUNCTION_NAME to the target AWS Lambda function name."
  exit 1
fi

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." &>/dev/null && pwd)"
ZIP_PATH="$ROOT_DIR/dist/commercial-lending-lambda.zip"

if [ ! -f "$ZIP_PATH" ]; then
  echo "Lambda zip not found at $ZIP_PATH. Run scripts/build-lambda.sh first."
  exit 1
fi

AWS_REGION="${CLOUD_AWS_REGION:-${AWS_REGION:-us-east-1}}"

export AWS_PAGER="${AWS_PAGER:-}"
echo "🚀 Updating Lambda function $LAMBDA_FUNCTION_NAME in $AWS_REGION..."
aws --no-cli-pager lambda update-function-code \
  --function-name "$LAMBDA_FUNCTION_NAME" \
  --zip-file "fileb://$ZIP_PATH" \
  --region "$AWS_REGION" >/dev/null

echo "✅ Lambda updated. Remember to configure API Gateway to point to this function if you haven't already."
