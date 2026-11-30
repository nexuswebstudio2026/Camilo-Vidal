import { useFacebookPreview } from '../hooks/useFacebookPreview';

export function FacebookPostPreview({ url, fallbackText }: { url: string; fallbackText: string }) {
  const { preview, loading } = useFacebookPreview(url);
  const description = preview?.description || fallbackText;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Ver la publicación en Facebook"
      className="block overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] transition-colors hover:border-[var(--accent-gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)]"
    >
      {preview?.image && (
        <img
          src={preview.image}
          alt={`Imagen de la publicación de ${preview.author || 'Camilo Vidal'} en Facebook`}
          loading="lazy"
          className="h-44 w-full object-cover"
        />
      )}
      <div className="space-y-2 p-4">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent-gold-soft)] font-editorial text-sm font-bold text-[var(--accent-gold)]"
          >
            f
          </span>
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-gold)]">
            Publicación en Facebook
          </span>
        </div>
        {preview?.author && (
          <p className="font-editorial text-base font-semibold text-[var(--text-ink)]">{preview.author}</p>
        )}
        <p className="text-sm text-[var(--text-muted)]">
          {loading ? 'Cargando la publicación de Facebook…' : description}
        </p>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-ink)]">
          Ver publicación <span aria-hidden="true">↗</span>
        </span>
      </div>
    </a>
  );
}
