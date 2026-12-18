import serverlessExpress from '@vendia/serverless-express'
import { createApp } from './app.js'

const app = createApp()

// Configure serverless-express for API Gateway HTTP API v2
const serverlessExpressHandler = serverlessExpress({
  app,
  eventSourceName: 'AWS_API_GATEWAY_V2'
})

// Async handler for AWS Lambda
export const handler = async (event, context) => {
  return serverlessExpressHandler(event, context)
}
