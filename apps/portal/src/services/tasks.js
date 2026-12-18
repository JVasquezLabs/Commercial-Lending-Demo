import { apiFetch } from '@/lib/apiClient';

const TASK_STATUS_KEY = 'demoTaskStatuses';
// Keep in sync with server/uploadsService.js MAX_UPLOAD_BYTES (10MB limit).
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

function readAllStatuses() {
  const stored = localStorage.getItem(TASK_STATUS_KEY);
  if (!stored) return {};
  try {
    return JSON.parse(stored);
  } catch {
    return {};
  }
}

export function loadTaskStatuses(dealId) {
  if (!dealId) return {};
  const all = readAllStatuses();
  return all[dealId] || {};
}

export function saveTaskStatuses(dealId, statuses) {
  if (!dealId) return;
  const all = readAllStatuses();
  all[dealId] = statuses;
  localStorage.setItem(TASK_STATUS_KEY, JSON.stringify(all));
}

export async function uploadTaskDocument({ taskId, file, dealId }) {
  const fileName = file.name;
  const fileType = file.type || 'application/octet-stream';
  const size = file.size;

  if (size > MAX_UPLOAD_BYTES) {
    throw new Error('File exceeds 10MB limit.');
  }

  const presignResponse = await apiFetch('/api/uploads/presign', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fileName,
      contentType: fileType,
      size,
      dealId,
      taskId
    })
  });

  const presignData = await presignResponse.json();
  if (!presignResponse.ok || !presignData?.success) {
    throw new Error(presignData?.message || 'Unable to prepare upload.');
  }

  const { uploadUrl, key } = presignData.data;

  const uploadResponse = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': fileType },
    body: file
  });

  if (!uploadResponse.ok) {
    throw new Error('Failed to upload file to storage.');
  }

  const completeResponse = await apiFetch('/api/uploads/complete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      key,
      dealId,
      fileName,
      fileType,
      size,
      taskId
    })
  });

  const completeData = await completeResponse.json();
  if (!completeResponse.ok || !completeData?.success) {
    throw new Error(completeData?.message || 'Failed to finalize upload.');
  }

  return {
    ...completeData.data,
    detectedDocType: completeData.data?.detectedDocType || null
  };
}
