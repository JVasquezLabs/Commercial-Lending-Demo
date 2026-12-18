#!/usr/bin/env node

/**
 * AWS Cost Estimation Script
 *
 * Inventories all AWS resources across services and estimates monthly costs
 * based on current usage and AWS pricing (as of December 2025)
 */

import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

const REGION = process.env.AWS_REGION || 'us-east-1';

// AWS Pricing (us-east-1, December 2025 estimates)
const PRICING = {
  lambda: {
    requestPrice: 0.20 / 1_000_000, // $0.20 per 1M requests
    gbSecondPrice: 0.0000166667, // $0.0000166667 per GB-second
    freeRequests: 1_000_000, // First 1M requests/month free
    freeGBSeconds: 400_000 // First 400K GB-seconds/month free
  },
  s3: {
    storagePerGB: 0.023, // $0.023 per GB/month (Standard)
    putRequestsPer1000: 0.005, // $0.005 per 1,000 PUT requests
    getRequestsPer1000: 0.0004, // $0.0004 per 1,000 GET requests
    freeStorageGB: 5, // First 5 GB/month free (first 12 months)
    freePutRequests: 2000,
    freeGetRequests: 20000
  },
  dynamodb: {
    storagePerGB: 0.25, // $0.25 per GB/month
    writeRequestUnit: 1.25 / 1_000_000, // $1.25 per million WRUs
    readRequestUnit: 0.25 / 1_000_000, // $0.25 per million RRUs
    freeStorageGB: 25, // Always free tier
    freeWRUs: 25_000_000_000, // 25B WRUs/month free
    freeRRUs: 25_000_000_000 // 25B RRUs/month free
  },
  sqs: {
    requestPer1M: 0.40, // $0.40 per million requests (after free tier)
    freeRequests: 1_000_000 // First 1M requests/month free
  },
  textract: {
    detectText: 1.50 / 1000, // $1.50 per 1,000 pages
    analyzeDocument: 50.00 / 1000 // $50 per 1,000 pages (tables/forms)
  },
  secretsManager: {
    secretPerMonth: 0.40, // $0.40 per secret/month
    apiCallPer10k: 0.05 // $0.05 per 10,000 API calls
  },
  cloudwatch: {
    logsIngestionPerGB: 0.50, // $0.50 per GB ingested
    logsStoragePerGB: 0.03, // $0.03 per GB/month stored
    freeIngestionGB: 5, // First 5 GB/month free
    freeStorageGB: 5 // First 5 GB/month free
  },
  apiGateway: {
    restApiPer1M: 3.50, // $3.50 per million requests
    httpApiPer1M: 1.00, // $1.00 per million requests
    freeRequests: 1_000_000 // First 1M requests/month free (12 months)
  }
};

async function runCommand(command) {
  try {
    const { stdout } = await execAsync(command);
    return stdout.trim();
  } catch (error) {
    console.error(`Error running: ${command}`);
    console.error(error.message);
    return null;
  }
}

async function getLambdaFunctions() {
  const output = await runCommand(`aws lambda list-functions --region ${REGION} --output json`);
  if (!output) return [];

  const data = JSON.parse(output);
  const functions = [];

  for (const func of data.Functions || []) {
    functions.push({
      name: func.FunctionName,
      memoryMB: func.MemorySize,
      runtime: func.Runtime,
      timeout: func.Timeout,
      codeSize: func.CodeSize
    });
  }

  return functions;
}

async function getS3Buckets() {
  const output = await runCommand('aws s3 ls --output json 2>/dev/null || aws s3 ls');
  if (!output) return [];

  const lines = output.split('\n').filter(l => l.trim());
  const buckets = [];

  for (const line of lines) {
    const match = line.match(/\s+([^\s]+)$/);
    if (match) {
      const bucketName = match[1];

      // Get bucket size
      const sizeOutput = await runCommand(
        `aws s3 ls s3://${bucketName} --recursive --summarize 2>/dev/null | grep "Total Size" || echo "Total Size: 0"`
      );

      const sizeMatch = sizeOutput?.match(/Total Size:\s*(\d+)/);
      const sizeBytes = sizeMatch ? parseInt(sizeMatch[1]) : 0;

      buckets.push({
        name: bucketName,
        sizeGB: sizeBytes / (1024 * 1024 * 1024)
      });
    }
  }

  return buckets;
}

async function getDynamoDBTables() {
  const output = await runCommand(`aws dynamodb list-tables --region ${REGION} --output json`);
  if (!output) return [];

  const data = JSON.parse(output);
  const tables = [];

  for (const tableName of data.TableNames || []) {
    const descOutput = await runCommand(
      `aws dynamodb describe-table --table-name ${tableName} --region ${REGION} --output json`
    );

    if (descOutput) {
      const desc = JSON.parse(descOutput);
      tables.push({
        name: tableName,
        billingMode: desc.Table.BillingModeSummary?.BillingMode || 'PROVISIONED',
        itemCount: desc.Table.ItemCount || 0,
        sizeGB: (desc.Table.TableSizeBytes || 0) / (1024 * 1024 * 1024)
      });
    }
  }

  return tables;
}

async function getSQSQueues() {
  const output = await runCommand(`aws sqs list-queues --region ${REGION} --output json`);
  if (!output) return [];

  const data = JSON.parse(output);
  const queues = [];

  for (const queueUrl of data.QueueUrls || []) {
    const queueName = queueUrl.split('/').pop();
    queues.push({
      name: queueName,
      url: queueUrl
    });
  }

  return queues;
}

async function getSecretsManagerSecrets() {
  const output = await runCommand(`aws secretsmanager list-secrets --region ${REGION} --output json`);
  if (!output) return [];

  const data = JSON.parse(output);
  return (data.SecretList || []).map(s => ({ name: s.Name }));
}

async function getAPIGateways() {
  const restOutput = await runCommand(`aws apigateway get-rest-apis --region ${REGION} --output json`);
  const httpOutput = await runCommand(`aws apigatewayv2 get-apis --region ${REGION} --output json`);

  const apis = [];

  if (restOutput) {
    const data = JSON.parse(restOutput);
    for (const api of data.items || []) {
      apis.push({ name: api.name, type: 'REST' });
    }
  }

  if (httpOutput) {
    const data = JSON.parse(httpOutput);
    for (const api of data.Items || []) {
      apis.push({ name: api.Name, type: 'HTTP' });
    }
  }

  return apis;
}

function estimateLambdaCost(functions, monthlyInvocations = 10000) {
  let totalCost = 0;

  for (const func of functions) {
    // Assume average execution time is 50% of timeout
    const avgExecutionSeconds = func.timeout * 0.5;
    const gbSeconds = (func.memoryMB / 1024) * avgExecutionSeconds * monthlyInvocations;

    // Apply free tier
    const billableRequests = Math.max(0, monthlyInvocations - PRICING.lambda.freeRequests / functions.length);
    const billableGBSeconds = Math.max(0, gbSeconds - PRICING.lambda.freeGBSeconds / functions.length);

    const requestCost = billableRequests * PRICING.lambda.requestPrice;
    const computeCost = billableGBSeconds * PRICING.lambda.gbSecondPrice;

    totalCost += requestCost + computeCost;
  }

  return totalCost;
}

function estimateS3Cost(buckets, monthlyPuts = 1000, monthlyGets = 10000) {
  let totalCost = 0;

  const totalStorageGB = buckets.reduce((sum, b) => sum + b.sizeGB, 0);
  const billableStorageGB = Math.max(0, totalStorageGB - PRICING.s3.freeStorageGB);

  const billablePuts = Math.max(0, monthlyPuts - PRICING.s3.freePutRequests);
  const billableGets = Math.max(0, monthlyGets - PRICING.s3.freeGetRequests);

  totalCost += billableStorageGB * PRICING.s3.storagePerGB;
  totalCost += (billablePuts / 1000) * PRICING.s3.putRequestsPer1000;
  totalCost += (billableGets / 1000) * PRICING.s3.getRequestsPer1000;

  return totalCost;
}

function estimateDynamoDBCost(tables, monthlyWrites = 5000, monthlyReads = 50000) {
  let totalCost = 0;

  const totalStorageGB = tables.reduce((sum, t) => sum + t.sizeGB, 0);
  const billableStorageGB = Math.max(0, totalStorageGB - PRICING.dynamodb.freeStorageGB);

  // Assume 1KB average item size (1 WRU per write, 0.5 RRU per read)
  const totalWRUs = monthlyWrites * 1;
  const totalRRUs = monthlyReads * 0.5;

  const billableWRUs = Math.max(0, totalWRUs - PRICING.dynamodb.freeWRUs);
  const billableRRUs = Math.max(0, totalRRUs - PRICING.dynamodb.freeRRUs);

  totalCost += billableStorageGB * PRICING.dynamodb.storagePerGB;
  totalCost += billableWRUs * PRICING.dynamodb.writeRequestUnit;
  totalCost += billableRRUs * PRICING.dynamodb.readRequestUnit;

  return totalCost;
}

function estimateSQSCost(queues, monthlyMessages = 10000) {
  const billableRequests = Math.max(0, monthlyMessages - PRICING.sqs.freeRequests);
  return (billableRequests / 1_000_000) * PRICING.sqs.requestPer1M;
}

function estimateSecretsManagerCost(secrets) {
  return secrets.length * PRICING.secretsManager.secretPerMonth;
}

function estimateAPIGatewayCost(apis, monthlyRequests = 10000) {
  let totalCost = 0;

  for (const api of apis) {
    const billableRequests = Math.max(0, monthlyRequests - PRICING.apiGateway.freeRequests / apis.length);

    if (api.type === 'REST') {
      totalCost += (billableRequests / 1_000_000) * PRICING.apiGateway.restApiPer1M;
    } else {
      totalCost += (billableRequests / 1_000_000) * PRICING.apiGateway.httpApiPer1M;
    }
  }

  return totalCost;
}

function estimateTextractCost(monthlyDocuments = 100, avgPages = 5) {
  // Assume 80% use DetectText (cheaper), 20% use AnalyzeDocument
  const detectPages = monthlyDocuments * avgPages * 0.8;
  const analyzePages = monthlyDocuments * avgPages * 0.2;

  return (
    (detectPages / 1000) * PRICING.textract.detectText +
    (analyzePages / 1000) * PRICING.textract.analyzeDocument
  );
}

function estimateCloudWatchCost(logDataGB = 2) {
  const billableIngestion = Math.max(0, logDataGB - PRICING.cloudwatch.freeIngestionGB);
  const billableStorage = Math.max(0, logDataGB - PRICING.cloudwatch.freeStorageGB);

  return (
    billableIngestion * PRICING.cloudwatch.logsIngestionPerGB +
    billableStorage * PRICING.cloudwatch.logsStoragePerGB
  );
}

async function main() {
  console.log('🔍 AWS Cost Estimation Tool\n');
  console.log(`Region: ${REGION}`);
  console.log(`Account: ${await runCommand('aws sts get-caller-identity --query Account --output text')}\n`);

  console.log('📊 Inventorying AWS Resources...\n');

  // Gather resources
  const [lambdas, s3Buckets, dynamoTables, sqsQueues, secrets, apis] = await Promise.all([
    getLambdaFunctions(),
    getS3Buckets(),
    getDynamoDBTables(),
    getSQSQueues(),
    getSecretsManagerSecrets(),
    getAPIGateways()
  ]);

  console.log('📋 Current Resources:\n');
  console.log(`Lambda Functions: ${lambdas.length}`);
  lambdas.forEach(l => console.log(`  - ${l.name} (${l.memoryMB}MB, ${l.timeout}s timeout)`));

  console.log(`\nS3 Buckets: ${s3Buckets.length}`);
  s3Buckets.forEach(b => console.log(`  - ${b.name} (${b.sizeGB.toFixed(2)} GB)`));

  console.log(`\nDynamoDB Tables: ${dynamoTables.length}`);
  dynamoTables.forEach(t => console.log(`  - ${t.name} (${t.sizeGB.toFixed(3)} GB, ${t.itemCount.toLocaleString()} items, ${t.billingMode})`));

  console.log(`\nSQS Queues: ${sqsQueues.length}`);
  sqsQueues.forEach(q => console.log(`  - ${q.name}`));

  console.log(`\nSecrets Manager: ${secrets.length}`);
  secrets.forEach(s => console.log(`  - ${s.name}`));

  console.log(`\nAPI Gateways: ${apis.length}`);
  apis.forEach(a => console.log(`  - ${a.name} (${a.type})`));

  console.log('\n\n💰 Estimated Monthly Costs (Low/Medium/High Usage):\n');
  console.log('='.repeat(70));

  // Usage scenarios
  const scenarios = {
    low: { invocations: 5000, docs: 50, s3Puts: 500, s3Gets: 5000, dbWrites: 2000, dbReads: 20000, sqsMessages: 5000, apiRequests: 5000 },
    medium: { invocations: 25000, docs: 250, s3Puts: 2500, s3Gets: 25000, dbWrites: 10000, dbReads: 100000, sqsMessages: 25000, apiRequests: 25000 },
    high: { invocations: 100000, docs: 1000, s3Puts: 10000, s3Gets: 100000, dbWrites: 50000, dbReads: 500000, sqsMessages: 100000, apiRequests: 100000 }
  };

  for (const [scenario, usage] of Object.entries(scenarios)) {
    console.log(`\n${scenario.toUpperCase()} Usage Scenario:`);
    console.log(`  Documents/month: ${usage.docs.toLocaleString()}`);
    console.log(`  Lambda invocations: ${usage.invocations.toLocaleString()}`);
    console.log(`  API requests: ${usage.apiRequests.toLocaleString()}\n`);

    const costs = {
      lambda: estimateLambdaCost(lambdas, usage.invocations),
      s3: estimateS3Cost(s3Buckets, usage.s3Puts, usage.s3Gets),
      dynamodb: estimateDynamoDBCost(dynamoTables, usage.dbWrites, usage.dbReads),
      sqs: estimateSQSCost(sqsQueues, usage.sqsMessages),
      textract: estimateTextractCost(usage.docs, 5),
      secrets: estimateSecretsManagerCost(secrets),
      apiGateway: estimateAPIGatewayCost(apis, usage.apiRequests),
      cloudwatch: estimateCloudWatchCost(2)
    };

    console.log(`  Lambda:          $${costs.lambda.toFixed(2)}`);
    console.log(`  S3:              $${costs.s3.toFixed(2)}`);
    console.log(`  DynamoDB:        $${costs.dynamodb.toFixed(2)}`);
    console.log(`  SQS:             $${costs.sqs.toFixed(2)}`);
    console.log(`  Textract:        $${costs.textract.toFixed(2)}`);
    console.log(`  Secrets Manager: $${costs.secrets.toFixed(2)}`);
    console.log(`  API Gateway:     $${costs.apiGateway.toFixed(2)}`);
    console.log(`  CloudWatch Logs: $${costs.cloudwatch.toFixed(2)}`);
    console.log(`  ${'─'.repeat(25)}`);

    const total = Object.values(costs).reduce((sum, cost) => sum + cost, 0);
    console.log(`  TOTAL:           $${total.toFixed(2)}/month`);
  }

  console.log('\n\n📝 Notes:');
  console.log('  - Costs are estimates based on December 2025 us-east-1 pricing');
  console.log('  - Free tier benefits are applied where applicable');
  console.log('  - Actual costs depend on usage patterns and data transfer');
  console.log('  - Textract costs assume 5 pages/document average');
  console.log('  - Missing: Claude API costs (billed separately by Anthropic)');
  console.log('  - Missing: Data transfer costs (typically minimal for in-region)');
  console.log('\n');
}

main().catch(console.error);
