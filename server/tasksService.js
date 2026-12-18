import { parseJsonBody, sendJson } from './utils.js';
import {
  uploadTaskDocumentToHubspot,
  getDealsByEmail,
  createFundingRequestForEmail,
  findOrCreateContactByEmail
} from './hubspotClient.js';
import { optionalCognitoAuth } from './cognitoAuth.js';

export function registerTaskRoutes(server) {
  // Upload document (protected route - requires auth)
  server.middlewares.use('/api/tasks/upload', optionalCognitoAuth, async (req, res) => {
    if (req.method !== 'POST') {
      sendJson(res, 405, { success: false, message: 'Method not allowed' });
      return;
    }

    try {
      const payload = await parseJsonBody(req);
      const { taskId, fileName, fileType, fileData, dealId } = payload;

      if (!taskId || !fileName || !fileData || !dealId) {
        sendJson(res, 400, { success: false, message: 'Missing required fields.' });
        return;
      }

      // Extract email from authenticated user (JWT token)
      const email = req.user.email;

      const result = await uploadTaskDocumentToHubspot({
        taskId,
        fileName,
        fileType,
        base64Data: fileData,
        dealId,
        email
      });

      sendJson(res, 200, { success: true, data: result });
    } catch (error) {
      console.error('Task upload failed:', error);
      sendJson(res, 500, { success: false, message: error.message || 'Upload failed' });
    }
  });

  // Get user's deals (protected route - requires auth)
  server.middlewares.use('/api/hubspot/deals', optionalCognitoAuth, async (req, res) => {
    if (req.method !== 'GET') {
      sendJson(res, 405, { success: false, message: 'Method not allowed' });
      return;
    }

    // Extract email from authenticated user (JWT token)
    // No longer accept email from query params for security
    const email = req.user.email;

    if (!email) {
      sendJson(res, 401, { success: false, message: 'Authentication required.' });
      return;
    }

    try {
      await findOrCreateContactByEmail(email);
      const info = await getDealsByEmail(email);
      sendJson(res, 200, { success: true, data: info });
    } catch (error) {
      console.error('Failed to fetch deal info:', error);
      sendJson(res, 500, { success: false, message: error.message || 'Unable to fetch deal' });
    }
  });

  // Create funding request (protected route - requires auth)
  server.middlewares.use('/api/funding-requests', optionalCognitoAuth, async (req, res) => {
    if (req.method !== 'POST') {
      sendJson(res, 405, { success: false, message: 'Method not allowed' });
      return;
    }

    try {
      const payload = await parseJsonBody(req);
      const { name, amount, notes } = payload;

      if (!name) {
        sendJson(res, 400, { success: false, message: 'Request name is required.' });
        return;
      }

      // Extract email from authenticated user (JWT token)
      const email = req.user.email;

      await findOrCreateContactByEmail(email);
      const result = await createFundingRequestForEmail(email, {
        businessName: name,
        loan_amount: amount,
        loan_purpose: notes
      });

      sendJson(res, 200, { success: true, data: result });
    } catch (error) {
      console.error('Funding request creation failed:', error);
      sendJson(res, 500, { success: false, message: error.message || 'Unable to create request' });
    }
  });
}
