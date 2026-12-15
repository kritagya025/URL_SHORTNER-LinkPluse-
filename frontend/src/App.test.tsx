import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';

describe('LinkPulse Redesign Dashboard', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders links, analytics overview, recent links strip, and FAQ from backend API', async () => {
    const sampleUrls = [
      {
        id: 1,
        originalUrl: 'https://spring.io/projects/spring-boot',
        shortCode: 'spr123',
        shortUrl: 'http://localhost/spr123',
        clickCount: 42,
        createdAt: '2026-12-10T10:00:00',
        expiresAt: null,
      },
    ];

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/api/urls')) {
        return new Response(JSON.stringify(sampleUrls), { status: 200 });
      }
      if (url.endsWith('/api/urls/analytics/summary')) {
        return new Response(
          JSON.stringify({
            totalUrls: 1,
            totalClicks: 42,
            activeUrls: 1,
            expiredUrls: 0,
            averageClicksPerUrl: 42,
            mostVisitedUrl: sampleUrls[0],
          }),
          { status: 200 },
        );
      }
      if (url.endsWith('/api/health')) {
        return new Response(
          JSON.stringify({ status: 'UP', database: 'CONNECTED', service: 'LinkPulse URL Shortener' }),
          { status: 200 },
        );
      }
      return new Response('{}', { status: 404 });
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getAllByText(/spr123/).length).toBeGreaterThan(0);
    });
    expect(screen.getByText('Connected')).toBeInTheDocument();
    expect(screen.getByText('Your Recent Links:')).toBeInTheDocument();
    expect(screen.getAllByText('spring.io').length).toBeGreaterThan(0);
    expect(screen.getByText('How does LinkPulse generate short codes?')).toBeInTheDocument();
  });

  it('validates destination URL and custom alias before calling POST /api/urls', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => {
      return new Response('[]', { status: 200 });
    });

    render(<App />);
    await waitFor(() => expect(fetchSpy).toHaveBeenCalled());

    const submitBtn = screen.getByRole('button', { name: /Shorten Link/i });
    fireEvent.click(submitBtn);
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a URL to shorten.');

    fireEvent.change(screen.getByLabelText(/Destination URL/i), {
      target: { value: 'https://example.com' },
    });
    fireEvent.change(screen.getByLabelText(/Alias \(optional\)/i), {
      target: { value: 'ab' },
    });
    fireEvent.click(submitBtn);
    expect(screen.getByRole('alert')).toHaveTextContent('Custom alias must be between 3 and 10 characters.');
  });

  it('creates a short URL and switches to the Generate QR Code hero tab', async () => {
    const createdItem = {
      id: 10,
      originalUrl: 'https://react.dev/reference',
      shortCode: 'react19',
      shortUrl: 'http://localhost/react19',
      clickCount: 0,
      createdAt: '2026-12-15T10:00:00',
      expiresAt: null,
    };

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (init?.method === 'POST' && url.endsWith('/api/urls')) {
        return new Response(JSON.stringify(createdItem), {
          status: 201,
          headers: {
            'X-RateLimit-Limit': '30',
            'X-RateLimit-Remaining': '29',
            'X-RateLimit-Reset': '1799999999',
          },
        });
      }
      if (url.endsWith('/api/urls')) {
        return new Response(JSON.stringify([createdItem]), { status: 200 });
      }
      if (url.endsWith('/api/urls/analytics/summary')) {
        return new Response(
          JSON.stringify({
            totalUrls: 1,
            totalClicks: 0,
            activeUrls: 1,
            expiredUrls: 0,
            averageClicksPerUrl: 0,
            mostVisitedUrl: null,
          }),
          { status: 200 },
        );
      }
      if (url.endsWith('/api/health')) {
        return new Response(
          JSON.stringify({ status: 'UP', database: 'CONNECTED', service: 'LinkPulse URL Shortener' }),
          { status: 200 },
        );
      }
      return new Response('{}', { status: 404 });
    });

    render(<App />);
    await waitFor(() => expect(screen.getByText('Connected')).toBeInTheDocument());

    fireEvent.change(screen.getByLabelText(/Destination URL/i), {
      target: { value: 'react.dev/reference' },
    });
    fireEvent.change(screen.getByLabelText(/Alias \(optional\)/i), {
      target: { value: 'react19' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Shorten Link/i }));

    await waitFor(() => {
      expect(screen.getByText('Short Link Ready')).toBeInTheDocument();
    });
    expect(screen.getByText('http://localhost/react19')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Generate QR Code/i }));
    expect(screen.getByAltText(/QR preview for http:\/\/localhost\/react19/i)).toBeInTheDocument();
  });

  it('supports interactive Demo Mode when exploring without backend', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Backend unreachable')).toBeInTheDocument();
    });

    fireEvent.click(screen.getAllByRole('button', { name: /Try Demo Links/i })[0]);

    expect(screen.getByText('Demo Mode')).toBeInTheDocument();
    expect(screen.getAllByText(/gh-repo/).length).toBeGreaterThan(0);
  });
});
