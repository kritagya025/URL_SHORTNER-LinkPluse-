import { describe, expect, it } from 'vitest';
import {
  buildExportCsv,
  computeSummaryFromUrls,
  extractShortCode,
  normalizeAndValidateUrl,
  sortAndFilterUrls,
  validateCustomAlias,
} from './format';
import type { UrlItem } from '../types/url';

describe('format and validation utilities', () => {
  it('normalizes URLs missing scheme and rejects invalid URLs', () => {
    expect(normalizeAndValidateUrl('example.com/docs')).toEqual({
      valid: true,
      normalized: 'https://example.com/docs',
    });
    expect(normalizeAndValidateUrl('').valid).toBe(false);
    expect(normalizeAndValidateUrl('ftp://files.example.com').valid).toBe(false);
    expect(normalizeAndValidateUrl(`https://example.com/${'a'.repeat(2050)}`).valid).toBe(false);
  });

  it('validates custom aliases strictly', () => {
    expect(validateCustomAlias('')).toBeNull();
    expect(validateCustomAlias('mybrand1')).toBeNull();
    expect(validateCustomAlias('ab')).toContain('between 3 and 10');
    expect(validateCustomAlias('bad-alias!')).toContain('letters and numbers');
  });

  it('extracts short codes from bare codes or full URLs', () => {
    expect(extractShortCode('aB72xQ')).toBe('aB72xQ');
    expect(extractShortCode('https://sho.rt/aB72xQ?foo=1')).toBe('aB72xQ');
  });

  it('filters, sorts, summarizes, and exports URLs cleanly', () => {
    const items: UrlItem[] = [
      {
        id: 1,
        shortCode: 'alpha',
        shortUrl: 'http://localhost/alpha',
        originalUrl: 'https://alpha.example.com',
        clickCount: 10,
        createdAt: '2026-12-01T10:00:00',
        expiresAt: null,
      },
      {
        id: 2,
        shortCode: 'beta1',
        shortUrl: 'http://localhost/beta1',
        originalUrl: 'https://beta.example.com',
        clickCount: 50,
        createdAt: '2026-12-02T10:00:00',
        expiresAt: '2020-01-01T00:00:00',
      },
    ];

    expect(sortAndFilterUrls(items, '', 'active', 'clickCount', 'desc')).toHaveLength(1);
    expect(sortAndFilterUrls(items, 'beta', 'all', 'clickCount', 'desc')[0].shortCode).toBe('beta1');

    const summary = computeSummaryFromUrls(items);
    expect(summary.totalUrls).toBe(2);
    expect(summary.totalClicks).toBe(60);
    expect(summary.activeUrls).toBe(1);
    expect(summary.expiredUrls).toBe(1);
    expect(summary.mostVisitedUrl?.shortCode).toBe('beta1');

    const csv = buildExportCsv(items);
    expect(csv).toContain('"alpha"');
    expect(csv).toContain('"EXPIRED"');
  });
});
