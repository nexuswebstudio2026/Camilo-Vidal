export interface FacebookPreview {
  author: string;
  description: string;
  image: string;
}

const CACHE_TTL_MS = 30 * 60 * 1000;
const cache = new Map<string, { value: FacebookPreview; expiresAt: number }>();

function decodeEntities(value: string): string {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(Number(dec)));
}

function readMeta(html: string, property: string): string {
  const patterns = [
    new RegExp(`<meta[^>]+property=["']${property}["'][^>]+content=["']([^"']*)["']`, 'i'),
    new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+property=["']${property}["']`, 'i'),
  ];
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match?.[1]) return decodeEntities(match[1]).trim();
  }
  return '';
}

export function isAllowedFacebookPostUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:') return false;
    if (!['facebook.com', 'www.facebook.com'].includes(url.hostname.toLowerCase())) return false;
    return /^\/[\w.-]+\/posts\/[^/]+\/\d+\/?$/.test(url.pathname) ||
      /^\/share\/p\/[\w-]+\/?$/.test(url.pathname);
  } catch {
    return false;
  }
}

async function fetchAsText(url: string): Promise<string> {
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; CamiloVidalWeb/1.0; +https://camilovidal.vercel.app)',
      Accept: 'text/html,image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
    },
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error(`Facebook respondió ${response.status}`);
  return response.text();
}

export async function getFacebookPreview(rawUrl: string): Promise<FacebookPreview> {
  const url = rawUrl.trim();
  if (!isAllowedFacebookPostUrl(url)) throw new Error('La URL no corresponde a una publicación pública de Facebook.');

  const cached = cache.get(url);
  if (cached && cached.expiresAt > Date.now()) return cached.value;

  const html = await fetchAsText(url);
  const author = readMeta(html, 'og:title') || 'Camilo Vidal';
  const description = readMeta(html, 'og:description');
  const imageUrl = readMeta(html, 'og:image');
  if (!description || !imageUrl) throw new Error('Facebook no entregó los datos de la publicación.');

  const imageResponse = await fetch(imageUrl, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; CamiloVidalWeb/1.0)' },
    signal: AbortSignal.timeout(12000),
  });
  if (!imageResponse.ok) throw new Error(`No fue posible cargar la imagen de la publicación (${imageResponse.status}).`);
  const contentType = imageResponse.headers.get('content-type')?.split(';')[0] || 'image/jpeg';
  if (!contentType.startsWith('image/')) throw new Error('Facebook no devolvió una imagen válida.');
  const bytes = Buffer.from(await imageResponse.arrayBuffer());
  const value: FacebookPreview = {
    author,
    description,
    image: `data:${contentType};base64,${bytes.toString('base64')}`,
  };
  cache.set(url, { value, expiresAt: Date.now() + CACHE_TTL_MS });
  return value;
}
