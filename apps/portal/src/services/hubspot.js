import { apiFetch } from '@/lib/apiClient';

export async function submitLoanApplication(formData) {
  const response = await apiFetch('/api/hubspot/submit', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(formData)
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok || !data?.success) {
    const message = data?.message || 'HubSpot submission failed.';
    throw new Error(message);
  }

  return data.data;
}
