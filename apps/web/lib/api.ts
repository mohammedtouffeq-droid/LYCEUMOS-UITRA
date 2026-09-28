function getDynamicApiBase(): string {
  if (process.env.NEXT_PUBLIC_API_URL) return process.env.NEXT_PUBLIC_API_URL;
  if (typeof window !== 'undefined') {
    const host = window.location.hostname || '127.0.0.1';
    const isDirectLocal = host === 'localhost' || host === '127.0.0.1' || /^192\.168\./.test(host) || /^10\./.test(host);
    if (!isDirectLocal || window.location.protocol === 'https:') {
      // Use relative path so Next.js rewrites proxy to backend with zero CORS/mixed-content issues
      return '';
    }
    return `http://${host}:8000`;
  }
  return 'http://127.0.0.1:8000';
}

export function apiBase(): string {
  return getDynamicApiBase();
}

// Support template string interpolation ${apiBase}
(apiBase as any).toString = () => getDynamicApiBase();
(apiBase as any).valueOf = () => getDynamicApiBase();

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  headers.set('X-Lyceum-Client', 'web');

  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('lyceum_token');
    if (token && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  const currentBase = getDynamicApiBase();
  const res = await fetch(`${currentBase}${path}`, { ...init, headers, credentials: 'include', cache: 'no-store' });
  const text = await res.text();
  let data: any = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) {
    if (res.status === 401 && typeof window !== 'undefined' && !path.startsWith('/api/auth/')) {
      localStorage.removeItem('lyceum_token');
    }
    const detail = data?.detail;
    const message = typeof detail === 'string' ? detail : detail?.message || data?.message || `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

