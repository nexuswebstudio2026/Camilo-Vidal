import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export const SITE_URL = 'https://camilovidal.vercel.app';
export const SITE_NAME = 'Andrés Camilo Vidal Canchón';
export const SITE_BRAND = 'Camilo Vidal';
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
    title: 'Camilo Vidal | Desarrollo web y trabajo comunitario',
    description:
      'Camilo Vidal (Andrés Camilo Vidal Canchón): desarrollo web con Nexus Web Studio y trabajo comunitario en Girardot, Cundinamarca. Proyectos, gestiones y servicios.',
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

/** Nombre visible de cada sección para las migas de pan. */
const SECTION_NAMES: Record<string, string> = {
  'vida-academica': 'Vida académica',
  'vida-laboral': 'Vida laboral',
  'vida-politica': 'Vida política',
  proyectos: 'Proyectos',
  servicios: 'Servicios',
  historia: 'Biografía',
  'iniciar-sesion': 'Ingresar',
  nexuswebstudio: 'Nexus Web Studio',
};

const SUBSECTION_NAMES: Record<string, string> = {
  'vida-politica/presidente-jac': 'Gestiones del Presidente JAC',
  'vida-politica/secretario-jac': 'Gestiones del Secretario JAC',
};

/**
 * Migas de pan de la ruta actual. Se derivan de la URL para no duplicar
 * datos: Inicio > sección > (subsección) > página.
 */
export function breadcrumbSchema(path: string, pageName: string): Record<string, unknown> | null {
  const segments = path.split('/').filter(Boolean);
  if (segments.length === 0) return null;

  const items: Array<{ name: string; item: string }> = [{ name: 'Inicio', item: `${SITE_URL}/` }];
  const first = segments[0];
  if (SECTION_NAMES[first]) {
    items.push({ name: SECTION_NAMES[first], item: `${SITE_URL}/${first}` });
  }
  if (segments.length >= 2) {
    const subsection = `${segments[0]}/${segments[1]}`;
    if (SUBSECTION_NAMES[subsection]) {
      items.push({ name: SUBSECTION_NAMES[subsection], item: `${SITE_URL}/${subsection}` });
    }
  }

  const currentUrl = absoluteUrl(path);
  if (items[items.length - 1]?.item !== currentUrl) {
    items.push({ name: pageName, item: currentUrl });
  }
  if (items.length < 2) return null;

  return {
    '@type': 'BreadcrumbList',
    '@id': `${currentUrl}#breadcrumb`,
    itemListElement: items.map((entry, position) => ({
      '@type': 'ListItem',
      position: position + 1,
      name: entry.name,
      item: entry.item,
    })),
  };
}

function schemaTypeFor(config: SeoConfig): string {
  if (config.type === 'profile') return 'ProfilePage';
  if (config.type === 'article') return 'Article';
  if (['/proyectos', '/vida-academica', '/vida-laboral', '/vida-politica'].includes(config.path)) {
    return 'CollectionPage';
  }
  return 'WebPage';
}

/**
 * Datos estructurados de la página. Se enlazan con el WebSite y el Person
 * declarados de forma estática en index.html mediante @id.
 */
function pageSchema(config: SeoConfig, url: string): Record<string, unknown> {
  const type = schemaTypeFor(config);
  const pageId = `${url}#${type === 'Article' ? 'article' : 'webpage'}`;
  const page: Record<string, unknown> = {
    '@type': type,
    '@id': pageId,
    url,
    name: config.title,
    description: config.description,
    inLanguage: 'es-CO',
    isPartOf: { '@id': `${SITE_URL}/#website` },
    about: { '@id': `${SITE_URL}/#person` },
    primaryImageOfPage: { '@type': 'ImageObject', url: config.image || SITE_IMAGE },
  };
  if (type === 'Article') {
    page.headline = config.title.split(' | ')[0];
    page.author = { '@id': `${SITE_URL}/#person` };
    page.publisher = { '@id': `${SITE_URL}/#person` };
  }

  const graph: Record<string, unknown>[] = [page];
  const breadcrumb = breadcrumbSchema(config.path, config.title.split(' | ')[0]);
  if (breadcrumb) graph.push(breadcrumb);
  return { '@context': 'https://schema.org', '@graph': graph };
}

function upsertStructuredData(schema: Record<string, unknown> | null): void {
  const existing = document.getElementById('seo-structured-data');
  if (!schema || Object.keys(schema).length === 0) {
    existing?.remove();
    return;
  }
  const script = (existing as HTMLScriptElement | null) ?? document.createElement('script');
  script.id = 'seo-structured-data';
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify(schema);
  if (!existing) document.head.appendChild(script);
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

export function applySeo(config: SeoConfig): void {
  const url = absoluteUrl(config.path);
  const image = config.image || SITE_IMAGE;
  const robots = config.noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large';

  document.title = config.title;
  upsertMeta('name', 'description', config.description);
  upsertMeta('name', 'robots', robots);
  upsertMeta('name', 'author', SITE_NAME);
  upsertCanonical(url);

  upsertMeta('property', 'og:site_name', SITE_BRAND);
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

  upsertStructuredData(config.noindex ? null : pageSchema(config, url));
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
    if (pathname.startsWith('/proyectos/')) return;
    if (pathname.startsWith('/vida-politica/presidente-jac/gestiones/')) return;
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
