import type { SocialLinkItem } from '../../shared/types';

/** Lee identificadores visibles en enlaces de perfil. No verifica la titularidad de la cuenta. */
export function socialHandle(link: Pick<SocialLinkItem, 'network' | 'url'>): string | null {
  let url: URL;
  try { url = new URL(link.url); } catch { return null; }
  if (url.protocol !== 'https:' || url.username || url.password) return null;
  const host = url.hostname.toLowerCase().replace(/^(www\.|m\.)/, '');
  const paths = url.pathname.split('/').filter(Boolean);
  const domains: Record<string, string[]> = {
    Facebook: ['facebook.com'], Instagram: ['instagram.com'], X: ['x.com', 'twitter.com'],
    TikTok: ['tiktok.com'], Threads: ['threads.com', 'threads.net'], YouTube: ['youtube.com'],
  };
  if (!domains[link.network]?.includes(host) || paths.length !== 1) return null;
  const raw = paths[0];
  if (['profile.php', 'watch', 'share', 'reel', 'reels', 'p', 'stories', 'channel', 'c', 'user'].includes(raw.toLowerCase())) return null;
  if (['TikTok', 'Threads', 'YouTube'].includes(link.network) && !raw.startsWith('@')) return null;
  const handle = raw.replace(/^@/, '');
  return /^[a-zA-Z0-9._-]+$/.test(handle) ? handle.toLowerCase() : null;
}

export function socialHandleSummary(links: SocialLinkItem[]) {
  const profiles = links.filter((link) => link.enabled && link.network !== 'WhatsApp')
    .map((link) => ({ network: link.network, handle: socialHandle(link) }));
  return { profiles, differ: new Set(profiles.flatMap((p) => p.handle ? [p.handle] : [])).size > 1 };
}
