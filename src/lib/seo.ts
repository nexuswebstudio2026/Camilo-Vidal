import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export const SITE_URL = 'https://camilovidal.vercel.app';
export const SITE_NAME = 'Andrés Camilo Vidal Canchón';
export const SITE_IMAGE = `${SITE_URL}/seo/inicio.jpg`;

export interface SeoConfig {
  /** Ruta pública canónica, siempre empezando con "/". */
  path: string;
  title: string;
  description: string;
  image?: string;
  /** true para páginas que no deben aparecer en buscadores. */
  noindex?: boolean;
  type?: 'website' | 'article' | 'profile';
}

type SeoEntry = Omit<SeoConfig, 'path'>;

/**
 * Metadatos de las páginas públicas indexables.
 * Cada entrada usa contenido verificable del propio sitio (sin datos inventados).
 */
const ROUTES: Record<string, SeoEntry> = {
  '/': {
    title: 'Andrés Camilo Vidal Canchón | Desarrollo web y trayectoria comunitaria',
    description:
      'Sitio oficial de Andrés Camilo Vidal Canchón. Desarrollo web con Nexus Web Studio, trayectoria comunitaria en Juntas de Acción Comunal y proyectos en Girardot, Cundinamarca.',
    image: `${SITE_URL}/seo/inicio.jpg`,
    type: 'website',
  },
  '/vida-academica': {
    title: 'Vida académica | Andrés Camilo Vidal Canchón',
    description:
      'Estudios, programas en curso, cursos, diplomados y áreas de conocimiento registrados por Andrés Camilo Vidal Canchón.',
    image: `${SITE_URL}/seo/vida-academica.jpg`,
    type: 'article',
  },
  '/vida-laboral': {
    title: 'Vida laboral | Andrés Camilo Vidal Canchón',
    description:
      'Experiencia, responsabilidades y actividades profesionales registradas por Andrés Camilo Vidal Canchón.',
    image: `${SITE_URL}/seo/vida-laboral.jpg`,
    type: 'article',
  },
  '/vida-politica': {
    title: 'Vida política y gestiones comunitarias | Andrés Camilo Vidal Canchón',
    description:
      'Trayectoria de Andrés Camilo Vidal Canchón en la Junta de Acción Comunal del barrio Rosablanca, Girardot: cargos, gestiones y proyectos comunitarios documentados.',
    image: `${SITE_URL}/seo/vida-politica.jpg`,
    type: 'article',
  },
  '/proyectos': {
    title: 'Proyectos | Andrés Camilo Vidal Canchón',
    description:
      'Proyectos web y de gestión registrados por Andrés Camilo Vidal Canchón. Cada proyecto tiene su propia URL para compartir avances y detalles.',
    image: `${SITE_URL}/seo/proyectos.jpg`,
    type: 'article',
  },
  '/servicios': {
    title: 'Servicios de desarrollo web y trabajo comunitario | Camilo Vidal',
    description:
      'Servicios de desarrollo web con Nexus Web Studio y acompañamiento en trabajo comunitario, con experiencia real en Juntas de Acción Comunal en Girardot.',
    image: `${SITE_URL}/seo/servicios.jpg`,
    type: 'article',
  },
  '/historia': {
    title: 'Biografía | Andrés Camilo Vidal Canchón',
    description:
      'Relato cronológico de los hitos educativos y comunitarios confirmados de Andrés Camilo Vidal Canchón, nacido en Girardot, Cundinamarca.',
    image: `${SITE_URL}/seo/biografia.jpg`,
    type: 'profile',
  },
  '/iniciar-sesion': {
    title: 'Ingresar | Andrés Camilo Vidal Canchón',
    description:
      'Acceso al panel de administración del sitio de Andrés Camilo Vidal Canchón para gestionar la información publicada.',
    image: `${SITE_URL}/seo/ingresar.jpg`,
    type: 'website',
  },
};

export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path === '/' ? '/' : path}`;
}

export function seoForPath(pathname: string): SeoConfig | null {
  const path = pathname.replace(/\/+$/, '') || '/';
  const entry = ROUTES[path];
  return entry ? { ...entry, path } : null;
}

function upsertMeta(attribute: 'name' | 'property', key: string, content: string): void {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  let element = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!element) {
    element = document.createElement('link');
    element.setAttribute('rel', 'canonical');
    document.head.appendChild(element);
  }
  element.setAttribute('href', href);
}

function upsertStructuredData(schema: Record<string, unknown> | null): void {
  const existing = document.getElementById('seo-structured-data');
  if (!schema) {
    existing?.remove();
    return;
  }
  const script = (existing as HTMLScriptElement | null) ?? document.createElement('script');
  script.id = 'seo-structured-data';
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify(schema);
  if (!existing) document.head.appendChild(script);
}

function personSchema(description: string): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: SITE_NAME,
    alternateName: 'Camilo Vidal',
    url: `${SITE_URL}/`,
    image: `${SITE_URL}/profile-photo.png`,
    description,
    jobTitle: 'Desarrollador web y líder comunitario',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Girardot',
      addressRegion: 'Cundinamarca',
      addressCountry: 'CO',
    },
    knowsAbout: ['Desarrollo web', 'Administración pública', 'Trabajo comunitario'],
  };
}

export function applySeo(config: SeoConfig): void {
  const url = absoluteUrl(config.path);
  const image = config.image || SITE_IMAGE;
  const robots = config.noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large';

  document.title = config.title;
  upsertMeta('name', 'description', config.description);
  upsertMeta('name', 'robots', robots);
  upsertMeta('name', 'author', SITE_NAME);
  upsertCanonical(url);

  upsertMeta('property', 'og:site_name', SITE_NAME);
  upsertMeta('property', 'og:locale', 'es_CO');
  upsertMeta('property', 'og:type', config.type || 'website');
  upsertMeta('property', 'og:title', config.title);
  upsertMeta('property', 'og:description', config.description);
  upsertMeta('property', 'og:url', url);
  upsertMeta('property', 'og:image', image);
  upsertMeta('property', 'og:image:alt', config.title);

  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', config.title);
  upsertMeta('name', 'twitter:description', config.description);
  upsertMeta('name', 'twitter:image', image);

  upsertStructuredData(config.path === '/' ? personSchema(config.description) : null);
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
    if (pathname.startsWith('/proyectos/')) return;
    const config = seoForPath(pathname);
    applySeo(
      config ?? {
        path: pathname.replace(/\/+$/, '') || '/',
        title: `Página no disponible | ${SITE_NAME}`,
        description: 'La página solicitada no está disponible en el sitio de Andrés Camilo Vidal Canchón.',
        noindex: true,
      }
    );
  }, [pathname]);

  return null;
}
