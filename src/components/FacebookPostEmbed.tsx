import { ExternalLink } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

export function getFacebookPostPermalink(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || !['www.facebook.com', 'facebook.com'].includes(url.host)) return null;
    if (!/^\/[\w.-]+\/posts\/(?:pfbid[\da-z]+|\d+)\/?$/i.test(url.pathname)) return null;
    return `https://www.facebook.com${url.pathname.replace(/\/$/, '')}`;
  } catch {
    return null;
  }
}

export function FacebookPostEmbed({ permalink, title }: { permalink: string; title: string }) {
  const frameContainer = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const container = frameContainer.current;
    if (!container) return;

    const measure = () => setWidth(Math.floor(container.clientWidth));
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(measure);
      observer.observe(container);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  const embed = new URL('https://www.facebook.com/plugins/post.php');
  embed.searchParams.set('href', permalink);
  embed.searchParams.set('show_text', 'true');
  embed.searchParams.set('width', String(width));

  return (
    <section aria-label="Publicación original de Facebook" className="surface-soft card-pad space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="card-title">Publicación original</h2>
        <a href={permalink} target="_blank" rel="noopener noreferrer" className="text-link inline-flex min-h-11 items-center gap-2 text-sm font-semibold">
          Abrir en Facebook <ExternalLink className="size-4" aria-hidden="true" />
        </a>
      </div>
      <div ref={frameContainer} className="w-full max-w-[560px]">
        {width >= 220 && (
          <iframe
            src={embed.href}
            title={`Publicación de Facebook: ${title}`}
            width={width}
            height={Math.max(650, Math.round(width * 1.4))}
            loading="lazy"
            className="block max-w-full rounded-lg bg-[var(--bg-surface)]"
          />
        )}
      </div>
    </section>
  );
}
