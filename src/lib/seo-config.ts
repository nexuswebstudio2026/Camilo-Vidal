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
  '/vida-politica/candidato-politico': {
    title: 'Candidato político | Andrés Camilo Vidal Canchón',
    description: 'Gestiones y acciones de participación ciudadana documentadas por Andrés Camilo Vidal Canchón en Pasto, incluido el caso Gualcaloma.',
    image: `${SITE_URL}/seo/vida-politica.jpg`,
    type: 'website',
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
  'vida-politica/candidato-politico': 'Candidato político',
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
  if (['/proyectos', '/vida-academica', '/vida-laboral', '/vida-politica'].includes(config.path)) {
    return 'CollectionPage';
  }
  return config.type === 'article' ? 'Article' : 'WebPage';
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

const EXCLUDED_PROJECT_PATHS = new Set(['/proyectos/ganapro', '/proyectos/1']);

export function normalizeSeoPath(pathname: string): string {
  const path = pathname.toLowerCase().replace(/\/+$/, '') || '/';
  if (path === '/index.html') return '/';
  if (path === '/vida-personal') return '/vida-academica';
  return path;
}

export function isExcludedProjectPath(pathname: string): boolean {
  return EXCLUDED_PROJECT_PATHS.has(normalizeSeoPath(pathname));
}

export function unindexedSeo(path: string): SeoConfig {
  return { path, title: SITE_BRAND, description: '', noindex: true };
}

export function seoForPath(pathname: string): SeoConfig | null {
  const path = normalizeSeoPath(pathname);
  if (isExcludedProjectPath(path) || path === '/panel' || path === '/dashboard' || path.startsWith('/dashboard/')) {
    return unindexedSeo(path);
  }
  return Object.hasOwn(ROUTES, path) ? { ...ROUTES[path], path } : null;
}

export const staticSeoPaths = [...Object.keys(ROUTES), '/proyectos/ganapro'];

export function seoHtmlFile(config: SeoConfig | null): string {
  if (!config) return '_pages/default.html';
  if (config.noindex) return '_pages/noindex.html';
  return config.path === '/' ? 'index.html' : `_pages${config.path}.html`;
}

interface SeoMeta {
  attribute: 'name' | 'property';
  key: string;
  content: string;
}

interface SeoDocument {
  title: string;
  canonical?: string;
  meta: SeoMeta[];
  schema?: Record<string, unknown>;
}

export function getSeoDocument(config: SeoConfig | null): SeoDocument {
  const named = (key: string, content: string): SeoMeta => ({ attribute: 'name', key, content });
  const property = (key: string, content: string): SeoMeta => ({ attribute: 'property', key, content });

  if (config?.noindex) {
    return { title: config.title, meta: [named('robots', 'noindex, follow')] };
  }

  const { title, description, image = SITE_IMAGE, type = 'website' } = config ?? ROUTES['/'];
  const canonical = config ? absoluteUrl(config.path) : undefined;
  const meta = [
    named('description', description),
    named('robots', 'index, follow, max-image-preview:large'),
    named('author', SITE_NAME),
    property('og:site_name', SITE_BRAND),
    property('og:locale', 'es_CO'),
    property('og:type', type),
    property('og:title', title),
    property('og:description', description),
    property('og:image', image),
    property('og:image:alt', title),
    named('twitter:card', 'summary_large_image'),
    named('twitter:title', title),
    named('twitter:description', description),
    named('twitter:image', image),
    named('twitter:image:alt', title),
  ];
  if (canonical) meta.push(property('og:url', canonical));
  if (image.startsWith(`${SITE_URL}/seo/`)) {
    meta.push(property('og:image:width', '1200'), property('og:image:height', '630'));
  }
  return { title, canonical, meta, schema: config && canonical ? pageSchema(config, canonical) : undefined };
}
