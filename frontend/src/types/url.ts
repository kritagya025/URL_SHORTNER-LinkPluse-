export interface UrlItem {
  id?: number;
  originalUrl: string;
  shortCode: string;
  shortUrl: string;
  clickCount: number;
  createdAt: string;
  expiresAt: string | null;
}

export interface UrlStats {
  originalUrl: string;
  shortCode: string;
  shortUrl: string;
  clickCount: number;
  createdAt: string;
  expiresAt: string | null;
  status: 'ACTIVE' | 'EXPIRED';
}

export interface AnalyticsSummary {
  totalUrls: number;
  totalClicks: number;
  activeUrls: number;
  expiredUrls: number;
  averageClicksPerUrl: number;
  mostVisitedUrl: UrlItem | null;
}

export interface HealthStatus {
  service: string;
  timestamp: string;
  status: 'UP' | 'DEGRADED' | 'ERROR';
  database: string;
  httpStatus: number;
  detail?: string;
}

export interface CreateUrlPayload {
  originalUrl: string;
  expiresAt?: string | null;
  customAlias?: string;
}

export interface RateLimitInfo {
  limit: number;
  remaining: number;
  resetEpochSeconds: number;
}

export type ApiConnectionState = 'connecting' | 'online' | 'degraded' | 'offline';
export type SortField = 'createdAt' | 'clickCount' | 'expiresAt' | 'shortCode' | 'originalUrl';
export type SortDir = 'asc' | 'desc';
export type StatusFilter = 'all' | 'active' | 'expired';

export interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}
