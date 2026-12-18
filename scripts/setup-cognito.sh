#!/bin/bash
set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Default values
POOL_NAME="fund-flow-users"
APP_CLIENT_NAME="fund-flow-portal"
CLOUD_AWS_REGION="${CLOUD_AWS_REGION:-${AWS_REGION:-us-east-1}}"
AWS_REGION="${AWS_REGION:-$CLOUD_AWS_REGION}"

# Parse command line arguments
while [[ $# -gt 0 ]]; do
  case $1 in
    --pool-name)
      POOL_NAME="$2"
      shift 2
      ;;
    --region)
      AWS_REGION="$2"
      shift 2
      ;;
    --help)
      echo "Usage: $0 [OPTIONS]"
      echo ""
      echo "Options:"
      echo "  --pool-name NAME    Name for the Cognito User Pool (default: fund-flow-users)"
      echo "  --region REGION     AWS region (default: us-east-1)"
      echo "  --help              Show this help message"
      exit 0
      ;;
    *)
      echo -e "${RED}Unknown option: $1${NC}"
      exit 1
      ;;
  esac
done

echo -e "${BLUE}╔════════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║         AWS Cognito User Pool Setup Script                ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════════════════════════╝${NC}"
echo ""

# Check if AWS CLI is installed
if ! command -v aws &> /dev/null; then
    echo -e "${RED}✗ AWS CLI is not installed${NC}"
    echo "  Please install it from: https://aws.amazon.com/cli/"
    exit 1
fi
echo -e "${GREEN}✓ AWS CLI is installed${NC}"

# Check if AWS credentials are configured
if ! aws sts get-caller-identity &> /dev/null; then
    echo -e "${RED}✗ AWS credentials are not configured${NC}"
    echo "  Run: aws configure"
    exit 1
fi

ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
echo -e "${GREEN}✓ AWS credentials configured${NC}"
echo -e "  Account ID: ${ACCOUNT_ID}"
echo -e "  Region: ${AWS_REGION}"
echo ""

# Show what will be created
echo -e "${YELLOW}Configuration:${NC}"
echo -e "  User Pool Name: ${POOL_NAME}"
echo -e "  App Client Name: ${APP_CLIENT_NAME}"
echo -e "  Region: ${AWS_REGION}"
echo -e "  Password Policy: Min 8 chars, uppercase, lowercase, number, special char"
echo -e "  Email Verification: Required"
echo -e "  Auth Flow: USER_PASSWORD_AUTH"
echo ""

read -p "$(echo -e ${YELLOW}Continue with creation? [y/N]:${NC} )" -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo -e "${RED}Cancelled${NC}"
    exit 0
fi

echo ""
echo -e "${BLUE}Creating Cognito User Pool...${NC}"

# Create User Pool
USER_POOL_OUTPUT=$(aws cognito-idp create-user-pool \
  --pool-name "${POOL_NAME}" \
  --region "${AWS_REGION}" \
  --policies '{
    "PasswordPolicy": {
      "MinimumLength": 8,
      "RequireUppercase": true,
      "RequireLowercase": true,
      "RequireNumbers": true,
      "RequireSymbols": true,
      "TemporaryPasswordValidityDays": 7
    }
  }' \
  --auto-verified-attributes "email" \
  --username-attributes "email" \
  --schema '[
    {
      "Name": "email",
      "AttributeDataType": "String",
      "Required": true,
      "Mutable": true
    },
    {
      "Name": "name",
      "AttributeDataType": "String",
      "Required": false,
      "Mutable": true
    }
  ]' \
  --email-configuration '{
    "EmailSendingAccount": "COGNITO_DEFAULT"
  }' \
  --admin-create-user-config '{
    "AllowAdminCreateUserOnly": false
  }' \
  --user-pool-tags '{
    "Environment": "Development",
    "Application": "CommercialLendingDemo",
    "ManagedBy": "CLI"
  }' \
  --output json)

USER_POOL_ID=$(echo "$USER_POOL_OUTPUT" | grep -o '"Id": "[^"]*"' | head -1 | cut -d'"' -f4)

if [ -z "$USER_POOL_ID" ]; then
    echo -e "${RED}✗ Failed to create User Pool${NC}"
    echo "$USER_POOL_OUTPUT"
    exit 1
fi

echo -e "${GREEN}✓ User Pool created${NC}"
echo -e "  User Pool ID: ${USER_POOL_ID}"
echo ""

# Create App Client
echo -e "${BLUE}Creating App Client...${NC}"

APP_CLIENT_OUTPUT=$(aws cognito-idp create-user-pool-client \
  --user-pool-id "${USER_POOL_ID}" \
  --client-name "${APP_CLIENT_NAME}" \
  --region "${AWS_REGION}" \
  --generate-secret false \
  --refresh-token-validity 30 \
  --access-token-validity 60 \
  --id-token-validity 60 \
  --token-validity-units '{
    "AccessToken": "minutes",
    "IdToken": "minutes",
    "RefreshToken": "days"
  }' \
  --explicit-auth-flows \
    "ALLOW_USER_PASSWORD_AUTH" \
    "ALLOW_REFRESH_TOKEN_AUTH" \
    "ALLOW_USER_SRP_AUTH" \
  --prevent-user-existence-errors "ENABLED" \
  --output json)

CLIENT_ID=$(echo "$APP_CLIENT_OUTPUT" | grep -o '"ClientId": "[^"]*"' | head -1 | cut -d'"' -f4)

if [ -z "$CLIENT_ID" ]; then
    echo -e "${RED}✗ Failed to create App Client${NC}"
    echo "$APP_CLIENT_OUTPUT"
    exit 1
fi

echo -e "${GREEN}✓ App Client created${NC}"
echo -e "  Client ID: ${CLIENT_ID}"
echo ""

# Success summary
echo -e "${GREEN}╔════════════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║                 Setup Complete! ✓                          ║${NC}"
echo -e "${GREEN}╚════════════════════════════════════════════════════════════╝${NC}"
echo ""

# Output environment variables
echo -e "${YELLOW}Add these to your .env.local file:${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo "# AWS Cognito Configuration"
echo "CLOUD_AWS_REGION=${AWS_REGION}"
echo "COGNITO_USER_POOL_ID=${USER_POOL_ID}"
echo "COGNITO_CLIENT_ID=${CLIENT_ID}"
echo ""
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

# Save to a file for reference
CONFIG_FILE=".cognito-config"
cat > "$CONFIG_FILE" <<EOF
# Cognito Configuration
# Generated on $(date)
CLOUD_AWS_REGION=${AWS_REGION}
COGNITO_USER_POOL_ID=${USER_POOL_ID}
COGNITO_CLIENT_ID=${CLIENT_ID}
EOF

echo -e "${GREEN}✓ Configuration saved to: ${CONFIG_FILE}${NC}"
echo ""

# Next steps
echo -e "${YELLOW}Next Steps:${NC}"
echo -e "  1. Copy the environment variables above to your .env.local file"
echo -e "  2. Restart your dev servers: ${BLUE}npm run dev${NC}"
echo -e "  3. Create a test user: ${BLUE}./scripts/create-test-user.sh --email demo@example.com${NC}"
echo ""

# Offer to create test user
read -p "$(echo -e ${YELLOW}Would you like to create a test user now? [y/N]:${NC} )" -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo ""
    read -p "Enter email address: " TEST_EMAIL
    read -s -p "Enter password (min 8 chars, uppercase, lowercase, number, symbol): " TEST_PASSWORD
    echo ""

    echo -e "${BLUE}Creating test user...${NC}"

    # Create user
    aws cognito-idp admin-create-user \
      --user-pool-id "${USER_POOL_ID}" \
      --username "${TEST_EMAIL}" \
      --user-attributes Name=email,Value="${TEST_EMAIL}" Name=email_verified,Value=true \
      --message-action SUPPRESS \
      --region "${AWS_REGION}" > /dev/null 2>&1

    # Set permanent password
    aws cognito-idp admin-set-user-password \
      --user-pool-id "${USER_POOL_ID}" \
      --username "${TEST_EMAIL}" \
      --password "${TEST_PASSWORD}" \
      --permanent \
      --region "${AWS_REGION}" > /dev/null 2>&1

    echo -e "${GREEN}✓ Test user created${NC}"
    echo -e "  Email: ${TEST_EMAIL}"
    echo -e "  Password: [hidden]"
    echo -e "  You can now sign in at: ${BLUE}http://localhost:5173/portal${NC}"
    echo ""
fi

echo -e "${GREEN}Done!${NC}"
