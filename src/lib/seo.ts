import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { getSeoDocument, normalizeSeoPath, seoForPath, SITE_NAME, type SeoConfig } from './seo-config';

export * from './seo-config';

export function applySeo(config: SeoConfig | null): void {
  const seo = getSeoDocument(config);
  document.head.querySelectorAll('[data-page-seo]').forEach((element) => element.remove());

  const title = document.createElement('title');
  title.textContent = seo.title;
  title.setAttribute('data-page-seo', '');
  document.head.append(title);

  if (seo.canonical) {
    const canonical = document.createElement('link');
    canonical.rel = 'canonical';
    canonical.href = seo.canonical;
    canonical.setAttribute('data-page-seo', '');
    document.head.append(canonical);
  }

  for (const { attribute, key, content } of seo.meta) {
    const element = document.createElement('meta');
    element.setAttribute(attribute, key);
    element.content = content;
    element.setAttribute('data-page-seo', '');
    document.head.append(element);
  }

  if (seo.schema) {
    const script = document.createElement('script');
    script.id = 'seo-structured-data';
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(seo.schema);
    script.setAttribute('data-page-seo', '');
    document.head.append(script);
  }
}

/** Aplica los metadatos de una página concreta (por ejemplo, una ficha de proyecto). */
export function useSeo(config: SeoConfig | null): void {
  useEffect(() => {
    if (config) applySeo(config);
    // Se compara por campos para no reescribir el <head> en cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config?.path, config?.title, config?.description, config?.image, config?.noindex, config?.type]);
}

/**
 * Aplica los metadatos según la ruta actual.
 * Las fichas de proyecto (/proyectos/:slug) aplican su propio SEO desde ProjectDetailPage.
 */
export function SeoManager() {
  const { pathname } = useLocation();

  useEffect(() => {
    // Las fichas de proyecto y de gestión aplican sus propios metadatos.
    const path = normalizeSeoPath(pathname);
    if (path.startsWith('/proyectos/')) return;
    if (/^\/vida-politica\/(?:(?:presidente-jac|candidato-politico)\/)?gestiones\//.test(path)) return;
    const config = seoForPath(path);
    applySeo(
      config ?? {
        path,
        title: `Página no disponible | ${SITE_NAME}`,
        description: 'La página solicitada no está disponible en el sitio de Andrés Camilo Vidal Canchón.',
        noindex: true,
      }
    );
  }, [pathname]);

  return null;
}
