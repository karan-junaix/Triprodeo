// Shared API client for talking to the backend.
// VITE_API_URL can override this (e.g. for local dev pointing at a remote backend).
// Default: in the browser, use same-origin "/api" in production (any non-localhost host),
// and the local backend on :5000 during `vite dev`.

const defaultBase =
  typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1'
    ? '/api'
    : 'http://localhost:5000/api';

export const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) || defaultBase;

export const ADMIN_TOKEN_KEY = 'triprodeo_admin_token';
export const HOST_TOKEN_KEY = 'triprodeo_host_token';
export const STAFF_TOKEN_KEY = 'triprodeo_staff_token';
const HOST_AUTH_KEY = 'triprodeo_host_auth';
const STAFF_AUTH_KEY = 'triprodeo_staff_auth';

type StoredHostAuth = {
  id?: string;
  hostId?: string;
  email?: string;
  name?: string;
  role?: string;
  userType?: string;
  permissions?: string[];
  propertyId?: string;
  staffId?: string;
  token?: string;
  refreshToken?: string;
};

type StoredStaffAuth = {
  id?: string;
  email?: string;
  name?: string;
  token?: string;
  refreshToken?: string;
  permissions?: string[];
  propertyId?: string;
  role?: string;
};

function readStoredHostToken(): string | null {
  try {
    const raw = sessionStorage.getItem(HOST_AUTH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredHostAuth;
    return typeof parsed.token === 'string' && parsed.token.trim() ? parsed.token : null;
  } catch {
    return null;
  }
}

function readStoredHostRefreshToken(): string | null {
  try {
    const raw = sessionStorage.getItem(HOST_AUTH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredHostAuth;
    return typeof parsed.refreshToken === 'string' && parsed.refreshToken.trim() ? parsed.refreshToken : null;
  } catch {
    return null;
  }
}

function writeStoredHostAuth(patch: StoredHostAuth): void {
  try {
    const raw = sessionStorage.getItem(HOST_AUTH_KEY);
    const current = raw ? (JSON.parse(raw) as StoredHostAuth) : {};
    sessionStorage.setItem(HOST_AUTH_KEY, JSON.stringify({ ...current, ...patch }));
  } catch {
    // Ignore storage errors.
  }
}

function readStoredStaffToken(): string | null {
  try {
    const raw = sessionStorage.getItem(STAFF_AUTH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredStaffAuth;
    return typeof parsed.token === 'string' && parsed.token.trim() ? parsed.token : null;
  } catch {
    return null;
  }
}

function readStoredStaffRefreshToken(): string | null {
  try {
    const raw = sessionStorage.getItem(STAFF_AUTH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredStaffAuth;
    return typeof parsed.refreshToken === 'string' && parsed.refreshToken.trim() ? parsed.refreshToken : null;
  } catch {
    return null;
  }
}

function writeStoredStaffAuth(patch: StoredStaffAuth): void {
  try {
    const raw = sessionStorage.getItem(STAFF_AUTH_KEY);
    const current = raw ? (JSON.parse(raw) as StoredStaffAuth) : {};
    sessionStorage.setItem(STAFF_AUTH_KEY, JSON.stringify({ ...current, ...patch }));
  } catch {
    // Ignore storage errors.
  }
}

export function getAdminToken(): string | null {
  return sessionStorage.getItem(ADMIN_TOKEN_KEY);
}

export function getHostToken(): string | null {
  return sessionStorage.getItem(HOST_TOKEN_KEY) ?? readStoredHostToken();
}

export function getStaffToken(): string | null {
  return sessionStorage.getItem(STAFF_TOKEN_KEY) ?? readStoredStaffToken();
}

export function getHostRefreshToken(): string | null {
  return readStoredHostRefreshToken();
}

export function getStaffRefreshToken(): string | null {
  return readStoredStaffRefreshToken();
}

export function setAdminToken(token: string | null): void {
  if (token) sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
  else sessionStorage.removeItem(ADMIN_TOKEN_KEY);
}

export function setHostToken(token: string | null): void {
  if (token) sessionStorage.setItem(HOST_TOKEN_KEY, token);
  else sessionStorage.removeItem(HOST_TOKEN_KEY);
}

export function setStaffToken(token: string | null): void {
  if (token) sessionStorage.setItem(STAFF_TOKEN_KEY, token);
  else sessionStorage.removeItem(STAFF_TOKEN_KEY);
}

export function setHostSession(data: StoredHostAuth): void {
  writeStoredHostAuth(data);
  if (data.token) setHostToken(data.token);
}

export function setStaffSession(data: StoredStaffAuth): void {
  writeStoredStaffAuth(data);
  if (data.token) setStaffToken(data.token);
}

export function authHeader(): Record<string, string> {
  const t = getAdminToken() ?? getStaffToken() ?? getHostToken();
  return t ? { Authorization: `Bearer ${t}` } : {};
}

export function hostAuthHeader(): Record<string, string> {
  const t = getHostToken();
  if (t && !sessionStorage.getItem(HOST_TOKEN_KEY)) {
    sessionStorage.setItem(HOST_TOKEN_KEY, t);
  }
  return t ? { Authorization: `Bearer ${t}` } : {};
}

async function refreshHostAccessToken(): Promise<string | null> {
  const refreshToken = getHostRefreshToken();
  if (!refreshToken) return null;

  const res = await fetch(`${API_BASE}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });

  const raw = await res.json().catch(() => ({}));
  const data = (raw as { data?: { accessToken?: string; refreshToken?: string }; accessToken?: string; refreshToken?: string; message?: string });
  const accessToken = data.data?.accessToken ?? data.accessToken ?? null;
  const nextRefreshToken = data.data?.refreshToken ?? data.refreshToken ?? refreshToken;

  if (!res.ok || !accessToken) return null;

  setHostSession({ token: accessToken, refreshToken: nextRefreshToken });
  return accessToken;
}

async function refreshStaffAccessToken(): Promise<string | null> {
  const refreshToken = getStaffRefreshToken();
  if (!refreshToken) return null;

  const res = await fetch(`${API_BASE}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });

  const raw = await res.json().catch(() => ({}));
  const data = (raw as { data?: { accessToken?: string; refreshToken?: string }; accessToken?: string; refreshToken?: string; message?: string });
  const accessToken = data.data?.accessToken ?? data.accessToken ?? null;
  const nextRefreshToken = data.data?.refreshToken ?? data.refreshToken ?? refreshToken;

  if (!res.ok || !accessToken) return null;

  setStaffSession({ token: accessToken, refreshToken: nextRefreshToken });
  return accessToken;
}

export async function hostApiFetch<T = unknown>(path: string, opts: RequestInit = {}): Promise<T> {
  try {
    return await apiFetch<T>(path, {
      ...opts,
      headers: {
        ...((opts.headers as Record<string, string>) || {}),
        ...hostAuthHeader(),
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : '';
    const authFailed = /401|Unauthorized|Token expired or invalid/i.test(message);
    if (!authFailed) throw err;

    const staffRefreshed = getStaffToken() ? await refreshStaffAccessToken() : null;
    const refreshed = staffRefreshed ? null : await refreshHostAccessToken();
    if (!refreshed && !staffRefreshed) throw err;

    return apiFetch<T>(path, {
      ...opts,
      headers: {
        ...((opts.headers as Record<string, string>) || {}),
        ...(getStaffToken() ? { Authorization: `Bearer ${getStaffToken()}` } : hostAuthHeader()),
      },
    });
  }
}

type ApiEnvelope<T> = { success?: boolean; data?: T; message?: string } | T;

export async function apiFetch<T = unknown>(path: string, opts: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((opts.headers as Record<string, string>) || {}),
  };
  const res = await fetch(`${API_BASE}${path}`, { ...opts, headers });
  const raw = (await res.json().catch(() => ({}))) as ApiEnvelope<T>;
  const envelope = raw as { success?: boolean; data?: T; message?: string };
  if (!res.ok || envelope.success === false) {
    if (res.status === 401) {
      setAdminToken(null);
      setHostToken(null);
      setStaffToken(null);
    }
    throw new Error(envelope.message || `Request failed: ${res.status}`);
  }
  // If backend returned the sendSuccess envelope, unwrap; otherwise return raw.
  return (envelope.data !== undefined ? envelope.data : (raw as T));
}
