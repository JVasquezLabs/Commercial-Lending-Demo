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
SKIP_CONFIRMATION=false

# Parse command line arguments
while [[ $# -gt 0 ]]; do
  case $1 in
    --pool-id)
      USER_POOL_ID="$2"
      shift 2
      ;;
    --region)
      AWS_REGION="$2"
      shift 2
      ;;
    --yes)
      SKIP_CONFIRMATION=true
      shift
      ;;
    --help)
      echo "Usage: $0 [OPTIONS]"
      echo ""
      echo "Options:"
      echo "  --pool-id ID        Cognito User Pool ID (required)"
      echo "  --region REGION     AWS region (default: us-east-1)"
      echo "  --yes               Skip confirmation prompt (dangerous!)"
      echo "  --help              Show this help message"
      echo ""
      echo "Examples:"
      echo "  $0 --pool-id us-east-1_XXXXXXXXX"
      echo "  $0 --pool-id us-east-1_XXXXXXXXX --yes"
      echo ""
      echo "WARNING: This will permanently delete the User Pool and all users!"
      exit 0
      ;;
    *)
      echo -e "${RED}Unknown option: $1${NC}"
      echo "Run with --help for usage information"
      exit 1
      ;;
  esac
done

echo -e "${RED}╔════════════════════════════════════════════════════════════╗${NC}"
echo -e "${RED}║         AWS Cognito User Pool Deletion Script             ║${NC}"
echo -e "${RED}║                      ⚠ WARNING ⚠                          ║${NC}"
echo -e "${RED}╚════════════════════════════════════════════════════════════╝${NC}"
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

# Try to load User Pool ID from .cognito-config if not provided
if [ -z "$USER_POOL_ID" ]; then
  if [ -f ".cognito-config" ]; then
    USER_POOL_ID=$(grep COGNITO_USER_POOL_ID .cognito-config | cut -d'=' -f2)
    echo -e "${BLUE}ℹ Loaded User Pool ID from .cognito-config${NC}"
    echo ""
  fi
fi

# Validate required parameters
if [ -z "$USER_POOL_ID" ]; then
  echo -e "${RED}✗ User Pool ID is required${NC}"
  echo "  Provide with --pool-id or ensure .cognito-config exists"
  exit 1
fi

# Get User Pool details
echo -e "${BLUE}Fetching User Pool details...${NC}"

POOL_INFO=$(aws cognito-idp describe-user-pool \
  --user-pool-id "${USER_POOL_ID}" \
  --region "${AWS_REGION}" \
  2>&1) || {
  echo -e "${RED}✗ Failed to find User Pool${NC}"
  echo "  User Pool ID: ${USER_POOL_ID}"
  echo "  This pool may not exist or you may not have permission to access it"
  exit 1
}

POOL_NAME=$(echo "$POOL_INFO" | grep -o '"Name": "[^"]*"' | head -1 | cut -d'"' -f4)
echo -e "${GREEN}✓ Found User Pool${NC}"
echo ""

# Get user count
echo -e "${BLUE}Checking for users...${NC}"
USERS=$(aws cognito-idp list-users \
  --user-pool-id "${USER_POOL_ID}" \
  --region "${AWS_REGION}" \
  --query "Users[*].Username" \
  --output json 2>/dev/null || echo "[]")

USER_COUNT=$(echo "$USERS" | grep -o '"' | wc -l)
USER_COUNT=$((USER_COUNT / 2))

echo -e "${YELLOW}User Pool Information:${NC}"
echo -e "  Name: ${POOL_NAME}"
echo -e "  ID: ${USER_POOL_ID}"
echo -e "  Region: ${AWS_REGION}"
echo -e "  Users: ${USER_COUNT}"
echo ""

# Warning
echo -e "${RED}⚠ WARNING: This action cannot be undone!${NC}"
echo -e "${RED}⚠ All users and data will be permanently deleted!${NC}"
echo ""

# Confirmation prompt
if [ "$SKIP_CONFIRMATION" = false ]; then
  read -p "$(echo -e ${YELLOW}Type the User Pool name to confirm deletion [${POOL_NAME}]:${NC} )" CONFIRM_NAME

  if [ "$CONFIRM_NAME" != "$POOL_NAME" ]; then
    echo -e "${RED}Cancelled - name does not match${NC}"
    exit 0
  fi

  read -p "$(echo -e ${RED}Are you absolutely sure? [y/N]:${NC} )" -n 1 -r
  echo
  if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo -e "${YELLOW}Cancelled${NC}"
    exit 0
  fi
fi

echo ""
echo -e "${BLUE}Deleting User Pool...${NC}"

# Get all app clients
echo -e "${BLUE}1/3 Deleting app clients...${NC}"

APP_CLIENTS=$(aws cognito-idp list-user-pool-clients \
  --user-pool-id "${USER_POOL_ID}" \
  --region "${AWS_REGION}" \
  --query "UserPoolClients[*].ClientId" \
  --output text 2>/dev/null || echo "")

if [ -n "$APP_CLIENTS" ]; then
  for CLIENT_ID in $APP_CLIENTS; do
    echo -e "  Deleting client: ${CLIENT_ID}"
    aws cognito-idp delete-user-pool-client \
      --user-pool-id "${USER_POOL_ID}" \
      --client-id "${CLIENT_ID}" \
      --region "${AWS_REGION}" > /dev/null 2>&1 || echo -e "${YELLOW}  ⚠ Failed to delete client${NC}"
  done
  echo -e "${GREEN}✓ App clients deleted${NC}"
else
  echo -e "${BLUE}  No app clients to delete${NC}"
fi

# Delete all users
echo -e "${BLUE}2/3 Deleting users...${NC}"

if [ "$USER_COUNT" -gt 0 ]; then
  USERNAMES=$(echo "$USERS" | grep -o '"[^"]*"' | tr -d '"')
  for USERNAME in $USERNAMES; do
    echo -e "  Deleting user: ${USERNAME}"
    aws cognito-idp admin-delete-user \
      --user-pool-id "${USER_POOL_ID}" \
      --username "${USERNAME}" \
      --region "${AWS_REGION}" > /dev/null 2>&1 || echo -e "${YELLOW}  ⚠ Failed to delete user${NC}"
  done
  echo -e "${GREEN}✓ Users deleted${NC}"
else
  echo -e "${BLUE}  No users to delete${NC}"
fi

# Delete the User Pool
echo -e "${BLUE}3/3 Deleting User Pool...${NC}"

aws cognito-idp delete-user-pool \
  --user-pool-id "${USER_POOL_ID}" \
  --region "${AWS_REGION}" > /dev/null 2>&1

echo -e "${GREEN}✓ User Pool deleted${NC}"
echo ""

# Clean up config file
if [ -f ".cognito-config" ]; then
  echo -e "${BLUE}Removing .cognito-config file...${NC}"
  rm -f .cognito-config
  echo -e "${GREEN}✓ Config file removed${NC}"
  echo ""
fi

# Success summary
echo -e "${GREEN}╔════════════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║                 Deletion Complete! ✓                       ║${NC}"
echo -e "${GREEN}╚════════════════════════════════════════════════════════════╝${NC}"
echo ""
echo -e "${YELLOW}Next Steps:${NC}"
echo -e "  1. Remove Cognito environment variables from .env.local"
echo -e "  2. If you want to recreate: ${BLUE}./scripts/setup-cognito.sh${NC}"
echo ""
echo -e "${GREEN}Done!${NC}"
