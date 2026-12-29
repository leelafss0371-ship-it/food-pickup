function isLocalHost(hostname: string): boolean {
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname.startsWith('192.168.') ||
    hostname.startsWith('10.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(hostname) ||
    hostname.endsWith('.local')
  );
}

export function getApiUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL;
  if (typeof window !== 'undefined') {
    const { hostname, protocol } = window.location;
    if (configured && !configured.includes('localhost')) {
      return configured;
    }
    if (isLocalHost(hostname)) {
      return hostname === 'localhost' || hostname === '127.0.0.1'
        ? configured || 'http://localhost:5000'
        : `${protocol}//${hostname}:5000`;
    }
    // Public hosted frontend (e.g. Vercel) without a configured backend URL -> demo mode
    return '';
  }
  return configured || 'http://localhost:5000';
}

export const API_URL = getApiUrl();

export function resolveMediaUrl(url?: string | null): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('/images/')) {
    return url;
  }
  if (url.startsWith('/uploads/')) {
    return `${getApiUrl()}${url}`;
  }
  return url;
}

export function formatUsd(cents: number): string {
  return `$${((cents || 0) / 100).toFixed(2)}`;
}

export function formatUsTime(iso?: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatUsDateTime(iso?: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

const USER_ACCESS_KEY = 'im_user_access_token';
const USER_REFRESH_KEY = 'im_user_refresh_token';
const ADMIN_TOKEN_KEY = 'im_admin_token';

export const tokenStorage = {
  getUserAccess: () => (typeof window !== 'undefined' ? localStorage.getItem(USER_ACCESS_KEY) : null),
  getUserRefresh: () => (typeof window !== 'undefined' ? localStorage.getItem(USER_REFRESH_KEY) : null),
  setUserTokens: (access: string, refresh: string) => {
    if (typeof window === 'undefined') return;
    localStorage.setItem(USER_ACCESS_KEY, access);
    localStorage.setItem(USER_REFRESH_KEY, refresh);
  },
  clearUserTokens: () => {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(USER_ACCESS_KEY);
    localStorage.removeItem(USER_REFRESH_KEY);
  },
  getAdminToken: () => (typeof window !== 'undefined' ? localStorage.getItem(ADMIN_TOKEN_KEY) : null),
  setAdminToken: (token: string) => {
    if (typeof window === 'undefined') return;
    localStorage.setItem(ADMIN_TOKEN_KEY, token);
  },
  clearAdminToken: () => {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(ADMIN_TOKEN_KEY);
  },
};

let refreshPromise: Promise<string | null> | null = null;

export async function refreshUserSession(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    try {
      const refreshToken = tokenStorage.getUserRefresh();
      const res = await fetch(`${getApiUrl()}/api/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ refreshToken }),
      });
      if (!res.ok) {
        tokenStorage.clearUserTokens();
        return null;
      }
      const data = await res.json();
      if (data.accessToken && data.refreshToken) {
        tokenStorage.setUserTokens(data.accessToken, data.refreshToken);
        return data.accessToken;
      }
      return null;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

export async function apiFetch<T = any>(
  path: string,
  options: RequestInit & { auth?: 'user' | 'admin' | 'none' } = {}
): Promise<T> {
  const { auth = 'none', headers, ...rest } = options;
  const reqHeaders = new Headers(headers || {});
  if (!reqHeaders.has('Content-Type') && !(rest.body instanceof FormData)) {
    reqHeaders.set('Content-Type', 'application/json');
  }

  if (auth === 'user') {
    const token = tokenStorage.getUserAccess();
    if (token) reqHeaders.set('Authorization', `Bearer ${token}`);
  } else if (auth === 'admin') {
    const token = tokenStorage.getAdminToken();
    if (token) reqHeaders.set('Authorization', `Bearer ${token}`);
  }

  let res = await fetch(`${getApiUrl()}${path}`, {
    ...rest,
    headers: reqHeaders,
    credentials: 'include',
  });

  // Automatic 30-day refresh token rotation on 401 for user requests
  if (res.status === 401 && auth === 'user') {
    const newAccess = await refreshUserSession();
    if (newAccess) {
      reqHeaders.set('Authorization', `Bearer ${newAccess}`);
      res = await fetch(`${getApiUrl()}${path}`, {
        ...rest,
        headers: reqHeaders,
        credentials: 'include',
      });
    }
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}
