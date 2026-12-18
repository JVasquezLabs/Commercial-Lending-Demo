const AUTH_TOKEN_KEY = 'demoBorrowerToken';

export function getStoredToken() {
  return localStorage.getItem(AUTH_TOKEN_KEY);
}

export function storeToken(token) {
  if (token) {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
  }
}

export function clearToken() {
  localStorage.removeItem(AUTH_TOKEN_KEY);
}

export async function login({ email }) {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email })
  });

  const data = await response.json();
  if (!response.ok || !data?.success) {
    throw new Error(data?.message || 'Unable to login');
  }

  storeToken(data.token);
  return data;
}

export async function logout() {
  const token = getStoredToken();

  await fetch('/api/auth/logout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token })
  });

  clearToken();
}

export async function fetchSession() {
  const token = getStoredToken();
  if (!token) return null;

  const response = await fetch('/api/auth/session', {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  if (!response.ok) {
    clearToken();
    return null;
  }

  const data = await response.json();
  if (!data?.success) {
    clearToken();
    return null;
  }

  return { user: data.user, token };
}
