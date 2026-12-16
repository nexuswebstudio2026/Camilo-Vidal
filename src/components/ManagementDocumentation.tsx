import { ExternalLink } from 'lucide-react';

function linkLabel(value: string): string {
  const url = new URL(value);
  if (url.hostname === 'drive.google.com' && url.pathname.includes('/folders/')) return 'Abrir carpeta en Google Drive';
  if (url.hostname === 'drive.google.com' || url.hostname === 'docs.google.com') return 'Abrir archivo en Google Drive';
  return 'Abrir documento';
}

export function ManagementDocumentation({ urls = [], heading: Heading = 'h2' }: {
  urls?: readonly string[];
  heading?: 'h2' | 'h4';
}) {
  if (urls.length === 0) return null;

  return (
    <section className="relative z-20 space-y-2 rounded-lg border hairline bg-[var(--bg-elevated)] p-4">
      <Heading className="font-semibold text-[var(--text-ink)]">Documentación</Heading>
      <ul className="space-y-2">
        {urls.map((url) => (
          <li key={url}>
            <a href={url} target="_blank" rel="noopener noreferrer" className="text-link block rounded-sm text-sm font-medium">
              <span className="inline-flex items-center gap-2">{linkLabel(url)} <ExternalLink className="size-3.5" aria-hidden="true" /></span>
              <span className="block break-all text-xs text-[var(--text-muted)]">{url}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
