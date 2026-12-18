#!/bin/bash
set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Default values
CLOUD_AWS_REGION="${CLOUD_AWS_REGION:-${AWS_REGION:-us-east-1}}"
AWS_REGION="${AWS_REGION:-$CLOUD_AWS_REGION}"
USER_POOL_ID=""
EMAIL=""
PASSWORD=""
NAME=""
CREATE_HUBSPOT_CONTACT=false

# Parse command line arguments
while [[ $# -gt 0 ]]; do
  case $1 in
    --pool-id)
      USER_POOL_ID="$2"
      shift 2
      ;;
    --email)
      EMAIL="$2"
      shift 2
      ;;
    --password)
      PASSWORD="$2"
      shift 2
      ;;
    --name)
      NAME="$2"
      shift 2
      ;;
    --region)
      AWS_REGION="$2"
      shift 2
      ;;
    --with-hubspot)
      CREATE_HUBSPOT_CONTACT=true
      shift
      ;;
    --help)
      echo "Usage: $0 [OPTIONS]"
      echo ""
      echo "Options:"
      echo "  --pool-id ID        Cognito User Pool ID (required)"
      echo "  --email EMAIL       User email address (required)"
      echo "  --password PASS     User password (required, min 8 chars)"
      echo "  --name NAME         User's full name (optional)"
      echo "  --region REGION     AWS region (default: us-east-1)"
      echo "  --with-hubspot      Also create HubSpot contact (requires .env.local)"
      echo "  --help              Show this help message"
      echo ""
      echo "Examples:"
      echo "  $0 --pool-id us-east-1_XXXXXXXXX --email demo@example.com --password 'Test123!'"
      echo "  $0 --pool-id us-east-1_XXXXXXXXX --email demo@example.com --password 'Test123!' --name 'Test User' --with-hubspot"
      exit 0
      ;;
    *)
      echo -e "${RED}Unknown option: $1${NC}"
      echo "Run with --help for usage information"
      exit 1
      ;;
  esac
done

echo -e "${BLUE}╔════════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║         AWS Cognito Test User Creation Script             ║${NC}"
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
echo -e "${GREEN}✓ AWS credentials configured${NC}"
echo ""

# Try to load User Pool ID from .cognito-config if not provided
if [ -z "$USER_POOL_ID" ]; then
  if [ -f ".cognito-config" ]; then
    USER_POOL_ID=$(grep COGNITO_USER_POOL_ID .cognito-config | cut -d'=' -f2)
    echo -e "${BLUE}ℹ Loaded User Pool ID from .cognito-config${NC}"
  fi
fi

# Validate required parameters
if [ -z "$USER_POOL_ID" ]; then
  echo -e "${RED}✗ User Pool ID is required${NC}"
  echo "  Provide with --pool-id or ensure .cognito-config exists"
  exit 1
fi

if [ -z "$EMAIL" ]; then
  echo -e "${YELLOW}Enter email address:${NC}"
  read -r EMAIL
fi

if [ -z "$PASSWORD" ]; then
  echo -e "${YELLOW}Enter password (min 8 chars, uppercase, lowercase, number, symbol):${NC}"
  read -s PASSWORD
  echo ""
fi

# Validate password requirements
if [ ${#PASSWORD} -lt 8 ]; then
  echo -e "${RED}✗ Password must be at least 8 characters${NC}"
  exit 1
fi

echo -e "${YELLOW}Configuration:${NC}"
echo -e "  User Pool ID: ${USER_POOL_ID}"
echo -e "  Email: ${EMAIL}"
echo -e "  Name: ${NAME:-[not provided]}"
echo -e "  Region: ${AWS_REGION}"
echo -e "  Create HubSpot Contact: ${CREATE_HUBSPOT_CONTACT}"
echo ""

echo -e "${BLUE}Creating test user...${NC}"

# Build user attributes array
USER_ATTRIBUTES="Name=email,Value=${EMAIL} Name=email_verified,Value=true"
if [ -n "$NAME" ]; then
  USER_ATTRIBUTES="${USER_ATTRIBUTES} Name=name,Value=${NAME}"
fi

# Create user
CREATE_OUTPUT=$(aws cognito-idp admin-create-user \
  --user-pool-id "${USER_POOL_ID}" \
  --username "${EMAIL}" \
  --user-attributes ${USER_ATTRIBUTES} \
  --message-action SUPPRESS \
  --region "${AWS_REGION}" \
  2>&1) || {
  if echo "$CREATE_OUTPUT" | grep -q "UsernameExistsException"; then
    echo -e "${YELLOW}⚠ User already exists${NC}"
    echo -e "  Email: ${EMAIL}"
    echo ""
    read -p "$(echo -e ${YELLOW}Update password for existing user? [y/N]:${NC} )" -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
      echo -e "${YELLOW}Cancelled${NC}"
      exit 0
    fi
  else
    echo -e "${RED}✗ Failed to create user${NC}"
    echo "$CREATE_OUTPUT"
    exit 1
  fi
}

echo -e "${GREEN}✓ User created/verified${NC}"

# Set permanent password
echo -e "${BLUE}Setting permanent password...${NC}"

aws cognito-idp admin-set-user-password \
  --user-pool-id "${USER_POOL_ID}" \
  --username "${EMAIL}" \
  --password "${PASSWORD}" \
  --permanent \
  --region "${AWS_REGION}" > /dev/null 2>&1

echo -e "${GREEN}✓ Password set${NC}"
echo ""

# Create HubSpot contact if requested
if [ "$CREATE_HUBSPOT_CONTACT" = true ]; then
  echo -e "${BLUE}Creating HubSpot contact...${NC}"

  if [ ! -f ".env.local" ]; then
    echo -e "${YELLOW}⚠ .env.local not found, skipping HubSpot contact creation${NC}"
  else
    # Extract HUBSPOT_ACCESS_TOKEN from .env.local
    HUBSPOT_TOKEN=$(grep HUBSPOT_ACCESS_TOKEN .env.local | cut -d'=' -f2 | tr -d '"' | tr -d "'")

    if [ -z "$HUBSPOT_TOKEN" ]; then
      echo -e "${YELLOW}⚠ HUBSPOT_ACCESS_TOKEN not found in .env.local, skipping${NC}"
    else
      # Parse name into first/last
      FIRST_NAME=$(echo "$NAME" | awk '{print $1}')
      LAST_NAME=$(echo "$NAME" | awk '{$1=""; print $0}' | xargs)

      # Create HubSpot contact via API
      HUBSPOT_RESPONSE=$(curl -s -X POST \
        "https://api.hubapi.com/crm/v3/objects/contacts" \
        -H "Authorization: Bearer ${HUBSPOT_TOKEN}" \
        -H "Content-Type: application/json" \
        -d "{
          \"properties\": {
            \"email\": \"${EMAIL}\",
            \"firstname\": \"${FIRST_NAME}\",
            \"lastname\": \"${LAST_NAME}\",
            \"lifecyclestage\": \"lead\"
          }
        }" 2>&1) || {
        echo -e "${YELLOW}⚠ Failed to create HubSpot contact${NC}"
        echo "  You may need to create it manually"
      }

      if echo "$HUBSPOT_RESPONSE" | grep -q '"id"'; then
        echo -e "${GREEN}✓ HubSpot contact created${NC}"
      elif echo "$HUBSPOT_RESPONSE" | grep -q "CONTACT_EXISTS"; then
        echo -e "${YELLOW}⚠ HubSpot contact already exists${NC}"
      else
        echo -e "${YELLOW}⚠ Could not verify HubSpot contact creation${NC}"
      fi
    fi
  fi
  echo ""
fi

# Success summary
echo -e "${GREEN}╔════════════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║                 Test User Created! ✓                       ║${NC}"
echo -e "${GREEN}╚════════════════════════════════════════════════════════════╝${NC}"
echo ""
echo -e "${YELLOW}User Details:${NC}"
echo -e "  Email: ${EMAIL}"
echo -e "  Password: [hidden]"
echo -e "  Name: ${NAME:-[not provided]}"
echo -e "  Status: CONFIRMED"
echo ""
echo -e "${BLUE}You can now sign in at:${NC}"
echo -e "  Development: http://localhost:5173/portal"
echo -e "  Production: https://your-domain.com/portal"
echo ""
echo -e "${GREEN}Done!${NC}"
