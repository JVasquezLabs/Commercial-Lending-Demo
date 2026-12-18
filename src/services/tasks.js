const TASK_STATUS_KEY = 'demoTaskStatuses';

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

export async function uploadTaskDocument({ taskId, file, dealId, email }) {
  const base64Data = await fileToBase64(file);

  const response = await fetch('/api/tasks/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      taskId,
      fileName: file.name,
      fileType: file.type,
      fileData: base64Data,
      dealId,
      email
    })
  });

  const data = await response.json();
  if (!response.ok || !data?.success) {
    throw new Error(data?.message || 'Failed to upload document.');
  }

  return data.data;
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      const base64 = result.split(',').pop();
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
