import type {
  AnalyticsSummary,
  CreateUrlPayload,
  HealthStatus,
  RateLimitInfo,
  UrlItem,
  UrlStats,
} from '../types/url';

const RENDER_FALLBACK_URL = 'https://linkpulse-backend-thkr.onrender.com';

export function getApiBaseUrl(): string {
  const envUrl = import.meta.env.VITE_API_BASE_URL;
  if (typeof envUrl === 'string' && envUrl.trim()) {
    return envUrl.trim().replace(/\/+$/, '');
  }
  if (typeof window === 'undefined') return '';
  if (window.location.port === '5500') {
    return 'http://localhost:8080';
  }
  if (window.location.hostname.endsWith('.onrender.com') && !window.location.hostname.includes('backend')) {
    return RENDER_FALLBACK_URL;
  }
  return '';
}

export class ApiError extends Error {
  status: number;
  retryAfterSeconds?: number;

  constructor(message: string, status: number, retryAfterSeconds?: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

async function readJsonSafe<T>(response: Response): Promise<T | null> {
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export function humanizeError(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 409) {
      return 'This custom alias is already in use. Please choose another.';
    }
    if (err.status === 429) {
      return err.retryAfterSeconds
        ? `Rate limit reached. Try again in ${err.retryAfterSeconds}s.`
        : 'Rate limit exceeded. Please try again shortly.';
    }
    return err.message;
  }
  if (err instanceof TypeError) {
    return "Can't reach the backend server. Check that it's running and try again.";
  }
  if (err instanceof Error) {
    return err.message;
  }
  return 'Something went wrong. Please try again.';
}

export async function fetchAllUrls(): Promise<{ urls: UrlItem[]; latencyMs: number }> {
  const started = performance.now();
  const res = await fetch(`${getApiBaseUrl()}/api/urls`);
  const latencyMs = Math.round(performance.now() - started);
  if (!res.ok) {
    const body = await readJsonSafe<{ message?: string }>(res);
    throw new ApiError(body?.message || `Failed to load links (${res.status})`, res.status);
  }
  const urls = (await res.json()) as UrlItem[];
  return { urls, latencyMs };
}

export async function fetchAnalyticsSummary(): Promise<AnalyticsSummary | null> {
  const res = await fetch(`${getApiBaseUrl()}/api/urls/analytics/summary`);
  if (!res.ok) return null;
  return readJsonSafe<AnalyticsSummary>(res);
}

export async function fetchHealth(): Promise<HealthStatus> {
  const res = await fetch(`${getApiBaseUrl()}/api/health`);
  const data = await readJsonSafe<{
    service?: string;
    timestamp?: string;
    status?: string;
    database?: string;
    message?: string;
  }>(res);

  if (res.ok && data) {
    return {
      service: data.service || 'LinkPulse URL Shortener',
      timestamp: data.timestamp || new Date().toISOString(),
      status: data.status === 'UP' ? 'UP' : 'DEGRADED',
      database: data.database || 'CONNECTED',
      httpStatus: res.status,
    };
  }

  return {
    service: data?.service || 'LinkPulse URL Shortener',
    timestamp: data?.timestamp || new Date().toISOString(),
    status: res.status === 503 ? 'DEGRADED' : 'ERROR',
    database: data?.database || 'UNKNOWN',
    httpStatus: res.status,
    detail: data?.message,
  };
}

export async function createShortUrl(
  payload: CreateUrlPayload,
): Promise<{ data: UrlItem; rateLimit: RateLimitInfo | null }> {
  const res = await fetch(`${getApiBaseUrl()}/api/urls`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const limitHeader = res.headers.get('X-RateLimit-Limit');
  const remainingHeader = res.headers.get('X-RateLimit-Remaining');
  const resetHeader = res.headers.get('X-RateLimit-Reset');
  const rateLimit =
    limitHeader && remainingHeader && resetHeader
      ? {
          limit: Number(limitHeader),
          remaining: Number(remainingHeader),
          resetEpochSeconds: Number(resetHeader),
        }
      : null;

  const body = await readJsonSafe<UrlItem & { message?: string }>(res);
  if (!res.ok) {
    const retryAfter = res.headers.get('Retry-After');
    throw new ApiError(
      body?.message || `Failed to create short link (${res.status})`,
      res.status,
      retryAfter ? Number(retryAfter) : undefined,
    );
  }

  return { data: body as UrlItem, rateLimit };
}

export async function fetchUrlStats(shortCode: string): Promise<UrlStats> {
  const res = await fetch(`${getApiBaseUrl()}/api/urls/${encodeURIComponent(shortCode)}/stats`);
  const body = await readJsonSafe<UrlStats & { message?: string }>(res);
  if (!res.ok) {
    throw new ApiError(body?.message || `Failed to load stats (${res.status})`, res.status);
  }
  return body as UrlStats;
}

export async function deleteShortUrl(shortCode: string): Promise<void> {
  const res = await fetch(`${getApiBaseUrl()}/api/urls/${encodeURIComponent(shortCode)}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    const body = await readJsonSafe<{ message?: string }>(res);
    throw new ApiError(body?.message || `Failed to delete link (${res.status})`, res.status);
  }
}

export async function purgeExpiredUrls(): Promise<{ deletedCount: number; message: string }> {
  const res = await fetch(`${getApiBaseUrl()}/api/urls/expired`, {
    method: 'DELETE',
  });
  const body = await readJsonSafe<{ deletedCount?: number; message?: string }>(res);
  if (!res.ok) {
    throw new ApiError(body?.message || `Failed to purge expired links (${res.status})`, res.status);
  }
  return {
    deletedCount: body?.deletedCount ?? 0,
    message: body?.message ?? 'Expired links purged',
  };
}

export function getQrCodeEndpoint(shortCode: string, size = 300): string {
  return `${getApiBaseUrl()}/api/urls/${encodeURIComponent(shortCode)}/qr?size=${size}`;
}

export const FALLBACK_QR_SVG_DATA_URI =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'><rect width='120' height='120' rx='8' fill='%23ffffff'/><rect x='14' y='14' width='30' height='30' fill='none' stroke='%230f172a' stroke-width='6'/><rect x='24' y='24' width='10' height='10' fill='%230f172a'/><rect x='76' y='14' width='30' height='30' fill='none' stroke='%230f172a' stroke-width='6'/><rect x='86' y='24' width='10' height='10' fill='%230f172a'/><rect x='14' y='76' width='30' height='30' fill='none' stroke='%230f172a' stroke-width='6'/><rect x='24' y='86' width='10' height='10' fill='%230f172a'/><rect x='54' y='54' width='12' height='12' fill='%234f46e5'/><rect x='76' y='76' width='14' height='14' fill='%230f172a'/><rect x='96' y='54' width='10' height='10' fill='%230f172a'/><rect x='54' y='92' width='16' height='12' fill='%230f172a'/></svg>";
