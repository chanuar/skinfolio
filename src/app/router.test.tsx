import { readFileSync } from 'node:fs';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { createMemoryRouter, matchRoutes, RouterProvider } from 'react-router';
import { NotFound } from './NotFound';
import { RouteEnvironment } from './RouteEnvironment';
import { routes } from './router';

afterEach(() => {
  cleanup();
  document.head.replaceChildren();
});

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
    expect(screen.getByRole('heading', { name: 'Skinfolio' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content');
    expect(screen.getByRole('status')).toHaveTextContent('Cargando catálogo y colección');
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
          ? 'Skinfolio | Colección de skins de League of Legends'
          : 'Página no encontrada | Skinfolio',
      );
      expect(document.head.querySelectorAll('meta[name="robots"]')).toHaveLength(home ? 0 : 1);
      expect(document.head.querySelectorAll('link[rel="canonical"]')).toHaveLength(home ? 1 : 0);
      if (home) {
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
