import { readFileSync } from 'node:fs';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMemoryRouter, matchRoutes, RouterProvider } from 'react-router';
import { NotFound } from './NotFound';
import { RouteEnvironment } from './RouteEnvironment';
import { routes } from './router';

vi.mock('../shared/config/supabase', () => ({
  supabaseEnvironment: { configured: true, url: 'https://example.invalid', publishableKey: 'mock' },
}));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  document.head.replaceChildren();
});

const heading = 'Skinfolio · Skins y chromas de League of Legends';

function checkCollectionIntro() {
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(heading);
  expect(screen.getByRole('link', { name: 'Saltar al contenido' })).toHaveAttribute(
    'href',
    '#main-content',
  );
  expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content');
  expect(screen.getByRole('main')).toHaveAttribute('tabindex', '-1');
  expect(screen.getByRole('link', { name: 'Carlos Chanuar' })).toHaveAttribute(
    'href',
    'https://chanuar.com',
  );
}

describe('Skinfolio router', () => {
  it('shows an accessible initial surface while data is pending', () => {
    const router = createMemoryRouter([
      {
        path: '/',
        HydrateFallback: routes[0]?.HydrateFallback,
        loader: () => new Promise(() => {}),
        element: <p>Loaded</p>,
      },
    ]);
    render(<RouterProvider router={router} />);
    checkCollectionIntro();
    const html = new DOMParser().parseFromString(readFileSync('index.html', 'utf8'), 'text/html');
    expect(html.querySelector('h1')?.textContent?.trim().replace(/\s+/g, ' ')).toBe(heading);
    const intro = html
      .querySelector('.collection-intro p')!
      .textContent!.trim()
      .replace(/\s+/g, ' ');
    expect(document.querySelector('.collection-intro p')).toHaveTextContent(intro);
    expect(screen.getByRole('status')).toHaveTextContent('Cargando catálogo y colección');
    router.dispose();
  });
  it('keeps the introduction available when the catalog fails and recovers on retry', async () => {
    let online = false;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (!online) return new Response(null, { status: 503 });
        if (url.endsWith('champion-summary.json')) return Response.json([{ id: 1, name: 'Annie' }]);
        if (url.endsWith('skins.json') || url === '/api/skins')
          return Response.json({ 1001: { id: 1001, name: 'Goth Annie' } });
        if (url.includes('/profiles?')) return Response.json([{ game_name: 'Player', level: 10 }]);
        return Response.json([]);
      }),
    );
    const router = createMemoryRouter(routes);
    render(<RouterProvider router={router} />);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se ha podido cargar el catálogo',
    );
    checkCollectionIntro();
    online = true;
    fireEvent.click(screen.getByRole('button', { name: 'Volver a cargar el catálogo' }));
    expect(await screen.findByRole('button', { name: /Goth Annie/ })).toBeInTheDocument();
    expect(screen.getByText('Player')).toBeInTheDocument();
    checkCollectionIntro();
    router.dispose();
  });

  it('shows the Emporium only during a synced sale and returns to Skins on expiry', async () => {
    const now = Date.now();
    vi.useFakeTimers();
    vi.setSystemTime(now);
    const refreshInterval = 5 * 60_000;
    const sale = {
      starts_at: new Date(now + refreshInterval + 1000).toISOString(),
      ends_at: new Date(now + refreshInterval + 2000).toISOString(),
      price_ea: 2000,
      chroma_ids: [1002],
    };
    const offers = vi
      .fn()
      .mockResolvedValueOnce(Response.json([]))
      .mockResolvedValueOnce(Response.json([sale]))
      .mockResolvedValueOnce(new Response(null, { status: 503 }));
    vi.stubGlobal('fetch', async (url: string) => {
      if (url.includes('/emporium_prices?')) return offers();
      if (url.endsWith('champion-summary.json')) return Response.json([{ id: 1, name: 'Annie' }]);
      if (url.endsWith('skins.json') || url === '/api/skins')
        return Response.json({
          1001: { id: 1001, name: 'Goth Annie', chromas: [{ id: 1002, name: 'Blue' }] },
        });
      if (url.includes('/owned_skins?')) return Response.json([{ skin_id: 1001 }]);
      return Response.json([]);
    });
    const { Component, loader } = await import('../products/skinfolio/routes/SkinfolioRoute');
    const router = createMemoryRouter([
      { path: '/', Component, loader, HydrateFallback: routes[0]?.HydrateFallback },
    ]);
    await act(async () => {
      render(<RouterProvider router={router} />);
    });
    const tab = () => screen.queryByRole('button', { name: 'Emporium' });
    expect(offers).toHaveBeenCalledOnce();
    expect(tab()).toBeNull();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(refreshInterval);
    });
    expect(offers).toHaveBeenCalledTimes(2);
    expect(tab()).toBeNull();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    fireEvent.click(screen.getByRole('button', { name: 'Emporium' }));
    expect(screen.getByText('2.000 EA')).toBeInTheDocument();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Blue' } });
    await act(async () => {
      fireEvent(document, new Event('visibilitychange'));
    });
    expect(offers).toHaveBeenCalledTimes(3);
    expect(tab()).toHaveAttribute('aria-pressed', 'true');
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(tab()).toBeNull();
    expect(screen.getByRole('button', { name: 'Skins' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('searchbox')).toHaveValue('');
    router.dispose();
  });

  it('owns the hostname root and catches unknown routes', () => {
    expect(matchRoutes(routes, '/')?.at(-1)?.route.index).toBe(true);
    expect(matchRoutes(routes, '/missing')?.at(-1)?.route.path).toBe('*');
  });

  it.each([
    ['index.html', '/'],
    ['404.html', '/missing'],
  ])('keeps metadata unique when booting %s and navigating', async (file, path) => {
    const html = new DOMParser().parseFromString(readFileSync(file, 'utf8'), 'text/html');
    document.head.innerHTML = html.head.innerHTML;
    const router = createMemoryRouter(
      [
        {
          Component: RouteEnvironment,
          children: [
            { index: true, handle: { page: 'skinfolio' }, element: <main>Collection</main> },
            { path: '*', handle: { page: 'notFound' }, element: <main>Missing</main> },
          ],
        },
      ],
      { initialEntries: [path] },
    );

    function checkMetadata(home: boolean) {
      expect(document.head.querySelectorAll('title')).toHaveLength(1);
      expect(document.title).toBe(
        home
          ? 'Skinfolio | Skins y chromas de League of Legends'
          : 'Página no encontrada | Skinfolio',
      );
      expect(document.head.querySelectorAll('meta[name="robots"]')).toHaveLength(home ? 0 : 1);
      expect(document.head.querySelectorAll('link[rel="canonical"]')).toHaveLength(home ? 1 : 0);
      const schemas = document.head.querySelectorAll('script[type="application/ld+json"]');
      expect(schemas).toHaveLength(home ? 1 : 0);
      if (home) {
        const descriptions = document.head.querySelectorAll<HTMLMetaElement>(
          'meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]',
        );
        expect(descriptions).toHaveLength(3);
        for (const tag of descriptions) {
          expect(tag.content).toBe(
            'Explora la colección de skins y chromas de Carlos Chanuar por campeón. Cuando el Emporium está activo, consulta los precios en esencia azul.',
          );
        }
        expect(JSON.parse(schemas[0]!.textContent!)).toEqual({
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: 'Skinfolio',
          url: 'https://skinfolio.chanuar.com/',
          inLanguage: 'es',
          creator: {
            '@type': 'Person',
            '@id': 'https://chanuar.com/#person',
            name: 'Carlos Chanuar',
            url: 'https://chanuar.com/',
          },
        });
        expect(document.querySelector('link[rel="canonical"]')).toHaveAttribute(
          'href',
          'https://skinfolio.chanuar.com/',
        );
      } else {
        expect(document.querySelector('meta[name="robots"]')).toHaveAttribute(
          'content',
          'noindex, nofollow',
        );
      }
    }

    checkMetadata(path === '/');
    if (path === '/')
      expect(document.querySelectorAll('link[rel="preload"][as="font"]')).toHaveLength(2);
    render(<RouterProvider router={router} />);
    for (const url of [path, path === '/' ? '/missing' : '/', path]) {
      if (url !== router.state.location.pathname) await router.navigate(url);
      await waitFor(() => {
        checkMetadata(url === '/');
        expect(document.body).toHaveClass('skinfolio-page');
        for (const selector of [
          'meta[name="description"]',
          'meta[property="og:title"]',
          'meta[name="twitter:title"]',
          'link[rel="icon"]',
        ]) {
          expect(document.head.querySelectorAll(selector)).toHaveLength(1);
        }
        expect(document.querySelector('meta[property="og:image"]')).toHaveAttribute(
          'content',
          url === '/'
            ? 'https://skinfolio.chanuar.com/og.jpg'
            : 'https://skinfolio.chanuar.com/favicon.svg',
        );
      });
    }
    router.dispose();
  });

  it('offers a way back to the collection from unknown routes', () => {
    const router = createMemoryRouter([{ path: '*', element: <NotFound /> }], {
      initialEntries: ['/missing'],
    });
    render(<RouterProvider router={router} />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('no está en la colección');
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content');
    expect(screen.getByRole('link', { name: 'Volver a la colección' })).toHaveAttribute(
      'href',
      '/',
    );
    router.dispose();
  });
});
