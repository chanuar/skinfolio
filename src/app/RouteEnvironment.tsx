import { useEffect, useRef } from 'react';
import { Outlet, useLocation, useMatches } from 'react-router';

const META = {
  skinfolio: {
    title: 'Skinfolio | Skins y chromas de League of Legends',
    description:
      'Explora la colección de skins y chromas de Carlos Chanuar por campeón. Cuando el Emporium está activo, consulta los precios en esencia azul.',
    image: '/og.jpg',
  },
  notFound: {
    title: 'Página no encontrada | Skinfolio',
    description: 'La página que buscas no existe.',
    image: '/favicon.svg',
  },
} as const;

const SITE_URL = 'https://skinfolio.chanuar.com';

type Page = keyof typeof META;

function setMeta(key: string, content: string | null) {
  const attribute = key.startsWith('og:') ? 'property' : 'name';
  const existing = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (content === null) {
    existing?.remove();
    return;
  }
  const tag = existing ?? document.createElement('meta');
  tag.setAttribute(attribute, key);
  tag.content = content;
  if (!existing) document.head.append(tag);
}

export function RouteEnvironment() {
  const matches = useMatches();
  const location = useLocation();
  const page = [...matches]
    .reverse()
    .find((match) => (match.handle as { page?: Page } | undefined)?.page);
  const name = (page?.handle as { page: Page } | undefined)?.page ?? 'notFound';
  const meta = META[name];
  const pageUrl = new URL(name === 'skinfolio' ? '/' : location.pathname, SITE_URL).href;
  const image = new URL(meta.image, SITE_URL).href;
  const previousPath = useRef(location.pathname);

  useEffect(() => {
    document.documentElement.lang = 'es';
    document.body.className = 'skinfolio-page';
  }, []);

  useEffect(() => {
    const routeChanged = previousPath.current !== location.pathname;
    previousPath.current = location.pathname;
    if (routeChanged) document.getElementById('main-content')?.focus();
  }, [location.pathname]);

  useEffect(() => {
    const home = name === 'skinfolio';
    document.title = meta.title;
    setMeta('description', meta.description);
    setMeta('robots', home ? null : 'noindex, nofollow');
    setMeta('og:title', meta.title);
    setMeta('og:description', meta.description);
    setMeta('og:type', 'website');
    setMeta('og:locale', 'es_ES');
    setMeta('og:site_name', 'Skinfolio');
    setMeta('og:url', pageUrl);
    setMeta('og:image', image);
    setMeta('og:image:width', home ? '1200' : '64');
    setMeta('og:image:height', home ? '630' : '64');
    setMeta('twitter:card', home ? 'summary_large_image' : 'summary');
    setMeta('twitter:title', meta.title);
    setMeta('twitter:description', meta.description);
    setMeta('twitter:image', image);

    const canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    const website = document.getElementById('skinfolio-website');
    if (home) {
      const link = canonical ?? document.createElement('link');
      link.rel = 'canonical';
      link.href = pageUrl;
      if (!canonical) document.head.append(link);
      if (!website) {
        const script = document.createElement('script');
        script.id = 'skinfolio-website';
        script.type = 'application/ld+json';
        script.textContent = JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: 'Skinfolio',
          url: pageUrl,
          inLanguage: 'es',
          creator: {
            '@type': 'Person',
            '@id': 'https://chanuar.com/#person',
            name: 'Carlos Chanuar',
            url: 'https://chanuar.com/',
          },
        });
        document.head.append(script);
      }
    } else {
      canonical?.remove();
      website?.remove();
    }
  }, [name, meta, pageUrl, image]);

  return <Outlet />;
}
