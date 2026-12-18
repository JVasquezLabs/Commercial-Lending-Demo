#!/bin/bash
set -e

echo "🚀 Deploying backend Lambda with auth refresh fix..."

# Get Lambda function name from AWS
FUNCTION_NAME=$(aws lambda list-functions \
  --query "Functions[?contains(FunctionName, 'fundflow') || contains(FunctionName, 'portal')].FunctionName | [0]" \
  --output text 2>/dev/null)

if [ -z "$FUNCTION_NAME" ] || [ "$FUNCTION_NAME" == "None" ]; then
  echo "❌ Could not auto-detect Lambda function"
  echo "📋 Available Lambda functions:"
  aws lambda list-functions --query "Functions[].FunctionName" --output table
  echo ""
  echo "Please enter the Lambda function name:"
  read FUNCTION_NAME
fi

echo "📦 Target function: $FUNCTION_NAME"
echo ""

# Create deployment package
cd "$(dirname "$0")/.."
echo "📦 Creating deployment package from dist/lambda..."

rm -rf /tmp/lambda-deploy
mkdir -p /tmp/lambda-deploy
cp -r dist/lambda/* /tmp/lambda-deploy/

cd /tmp/lambda-deploy
zip -q -r /tmp/lambda-package.zip .

echo "⬆️  Uploading to AWS Lambda..."
aws lambda update-function-code \
  --function-name "$FUNCTION_NAME" \
  --zip-file fileb:///tmp/lambda-package.zip

echo "✅ Upload complete! Waiting for function to update..."
aws lambda wait function-updated --function-name "$FUNCTION_NAME" 2>/dev/null || sleep 5

echo ""
echo "✅ Lambda deployment complete!"
echo "🔄 The /api/auth/refresh endpoint is now available"
