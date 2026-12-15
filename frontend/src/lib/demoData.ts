import type { UrlItem } from '../types/url';

export function buildDemoUrls(): UrlItem[] {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost';
  const now = Date.now();
  return [
    {
      id: 1,
      shortCode: 'gh-repo',
      originalUrl: 'https://github.com/kritagya025/URL_SHORTNER-LinkPluse-',
      shortUrl: `${origin}/gh-repo`,
      clickCount: 142,
      createdAt: new Date(now - 86400000 * 3).toISOString(),
      expiresAt: null,
    },
    {
      id: 2,
      shortCode: 'api-docs',
      originalUrl: 'https://github.com/kritagya025/URL_SHORTNER-LinkPluse-/blob/main/docs/API.md',
      shortUrl: `${origin}/api-docs`,
      clickCount: 89,
      createdAt: new Date(now - 86400000 * 2).toISOString(),
      expiresAt: new Date(now + 86400000 * 7).toISOString(),
    },
    {
      id: 3,
      shortCode: 'spring',
      originalUrl: 'https://spring.io/projects/spring-boot',
      shortUrl: `${origin}/spring`,
      clickCount: 45,
      createdAt: new Date(now - 86400000).toISOString(),
      expiresAt: new Date(now + 86400000 * 30).toISOString(),
    },
    {
      id: 4,
      shortCode: 'expired-1',
      originalUrl: 'https://example.com/temporary-promotional-campaign-2025',
      shortUrl: `${origin}/expired-1`,
      clickCount: 19,
      createdAt: new Date(now - 86400000 * 10).toISOString(),
      expiresAt: new Date(now - 86400000 * 2).toISOString(),
    },
  ];
}
