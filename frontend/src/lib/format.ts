import type { SortDir, SortField, StatusFilter, UrlItem } from '../types/url';

export function isExpired(url: Pick<UrlItem, 'expiresAt'>): boolean {
  return Boolean(url.expiresAt) && new Date(url.expiresAt as string).getTime() < Date.now();
}

export function normalizeAndValidateUrl(raw: string): { valid: boolean; normalized: string; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, normalized: '', error: 'Enter a URL to shorten.' };
  }

  const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed);
  const normalized = hasScheme ? trimmed : `https://${trimmed}`;

  if (normalized.length > 2048) {
    return { valid: false, normalized, error: 'Original URL must not exceed 2,048 characters.' };
  }

  try {
    const parsed = new URL(normalized);
    if (!parsed.hostname || !['http:', 'https:'].includes(parsed.protocol)) {
      return { valid: false, normalized, error: "That doesn't look like a valid HTTP or HTTPS URL." };
    }
    return { valid: true, normalized };
  } catch {
    return { valid: false, normalized, error: "That doesn't look like a valid URL. Check it and try again." };
  }
}

export function validateCustomAlias(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.length < 3 || trimmed.length > 10) {
    return 'Custom alias must be between 3 and 10 characters.';
  }
  if (!/^[a-zA-Z0-9]+$/.test(trimmed)) {
    return 'Custom alias can only contain letters and numbers.';
  }
  return null;
}

export function extractShortCode(value: string): string {
  const trimmed = String(value || '').trim();
  if (!trimmed.includes('/')) return trimmed;
  const segments = trimmed.split(/[?#]/)[0].split('/').filter(Boolean);
  return segments.length ? segments[segments.length - 1] : '';
}

export function splitUrl(rawUrl: string): { host: string; path: string } {
  try {
    const parsed = new URL(rawUrl);
    const path = parsed.pathname === '/' ? '' : parsed.pathname;
    return { host: parsed.hostname.replace(/^www\./, ''), path: path + parsed.search };
  } catch {
    return { host: rawUrl, path: '' };
  }
}

export function splitShortUrl(shortUrl: string, shortCode: string): { prefix: string } {
  const bare = String(shortUrl || '').replace(/^https?:\/\//i, '');
  const prefix = bare.endsWith(shortCode) ? bare.slice(0, bare.length - shortCode.length) : `${bare}/`;
  return { prefix };
}

export function formatNumber(value: number | null | undefined): string {
  return Number(value || 0).toLocaleString();
}

export function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return '-';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateShort(dateString: string | null | undefined): string {
  if (!dateString) return '-';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatTime(date: Date): string {
  return date.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatRelative(dateString: string | null | undefined): string {
  if (!dateString) return '';
  const target = new Date(dateString).getTime();
  if (Number.isNaN(target)) return '';

  const diffMs = target - Date.now();
  const future = diffMs > 0;
  const abs = Math.abs(diffMs);

  const minutes = Math.round(abs / 60000);
  const hours = Math.round(abs / 3600000);
  const days = Math.round(abs / 86400000);

  let label: string;
  if (minutes < 1) label = 'just now';
  else if (minutes < 60) label = `${minutes}m`;
  else if (hours < 24) label = `${hours}h`;
  else if (days < 30) label = `${days}d`;
  else label = `${Math.round(days / 30)}mo`;

  if (label === 'just now') return label;
  return future ? `in ${label}` : `${label} ago`;
}

export function toLocalInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function sortAndFilterUrls(
  urls: UrlItem[],
  query: string,
  statusFilter: StatusFilter,
  sortKey: SortField,
  sortDir: SortDir,
): UrlItem[] {
  const q = query.trim().toLowerCase();
  const filtered = urls.filter((url) => {
    const matchesQuery =
      !q ||
      (url.originalUrl || '').toLowerCase().includes(q) ||
      (url.shortCode || '').toLowerCase().includes(q) ||
      (url.shortUrl || '').toLowerCase().includes(q);
    if (!matchesQuery) return false;

    if (statusFilter === 'all') return true;
    const expired = isExpired(url);
    return statusFilter === 'expired' ? expired : !expired;
  });

  const dir = sortDir === 'asc' ? 1 : -1;
  return [...filtered].sort((a, b) => {
    const av = a[sortKey];
    const bv = b[sortKey];

    if (sortKey === 'expiresAt') {
      if (!av && !bv) return 0;
      if (!av) return 1;
      if (!bv) return -1;
    }

    if (sortKey === 'clickCount') {
      return ((Number(av) || 0) - (Number(bv) || 0)) * dir;
    }

    if (sortKey === 'createdAt' || sortKey === 'expiresAt') {
      return (new Date(String(av)).getTime() - new Date(String(bv)).getTime()) * dir;
    }

    return String(av || '').localeCompare(String(bv || ''), undefined, { sensitivity: 'base' }) * dir;
  });
}

export function computeSummaryFromUrls(urls: UrlItem[]) {
  const totalUrls = urls.length;
  const totalClicks = urls.reduce((acc, u) => acc + (u.clickCount || 0), 0);
  const expiredUrls = urls.filter(isExpired).length;
  const activeUrls = totalUrls - expiredUrls;
  const averageClicksPerUrl = totalUrls > 0 ? Math.round((totalClicks / totalUrls) * 100) / 100 : 0;
  const mostVisitedUrl =
    urls
      .filter((u) => (u.clickCount || 0) > 0)
      .sort((a, b) => (b.clickCount || 0) - (a.clickCount || 0))[0] ?? null;

  return {
    totalUrls,
    totalClicks,
    activeUrls,
    expiredUrls,
    averageClicksPerUrl,
    mostVisitedUrl,
  };
}

export function buildExportCsv(urls: UrlItem[]): string {
  const header = ['shortCode', 'shortUrl', 'originalUrl', 'clickCount', 'status', 'createdAt', 'expiresAt'];
  const escapeCsv = (val: unknown) => {
    const str = String(val ?? '');
    return `"${str.replace(/"/g, '""')}"`;
  };
  const rows = urls.map((u) => [
    u.shortCode,
    u.shortUrl,
    u.originalUrl,
    u.clickCount,
    isExpired(u) ? 'EXPIRED' : 'ACTIVE',
    u.createdAt,
    u.expiresAt ?? '',
  ]);
  return [header.join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\n');
}
