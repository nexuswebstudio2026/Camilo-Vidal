import type { PoliticalManagementRecord } from '../../shared/types';

export function PoliticalManagementPanel({
  title,
  records,
  loading,
  error,
  emptyMessage = 'Este registro aún no tiene gestiones vinculadas en la hoja “Gestiones Vida Política”.',
}: {
  title: string;
  records: PoliticalManagementRecord[];
  loading: boolean;
  error: string;
  emptyMessage?: string;
}) {
  return (
    <section id="gestiones-vida-politica" aria-labelledby="gestiones-title" className="space-y-4">
      <div className="space-y-1">
        <p className="font-mono-tabular text-xs uppercase tracking-widest text-[var(--text-muted)]">
          Gestiones realizadas
        </p>
        <h2 id="gestiones-title" className="font-editorial text-2xl font-semibold text-[var(--text-ink)]">
          {title}
        </h2>
      </div>
      {loading ? (
        <p className="py-5 text-sm text-[var(--text-muted)]">Cargando gestiones desde Google Sheets…</p>
      ) : error ? (
        <p role="alert" className="py-5 text-sm text-[var(--status-error)]">{error}</p>
      ) : records.length === 0 ? (
        <p className="py-5 text-sm text-[var(--text-muted)]">{emptyMessage}</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {records.map((item) => (
            <li key={item.id} className="surface overflow-hidden">
              {item.image_url && (
                <img
                  src={item.image_url}
                  alt={item.title}
                  loading="lazy"
                  className="h-44 w-full object-cover"
                />
              )}
              <div className="space-y-2 p-5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-muted)]">
                  {item.category && <span className="text-[var(--accent-gold)]">{item.category}</span>}
                  {item.category && (item.chronology || item.status) && <span aria-hidden="true">·</span>}
                  {(item.chronology || item.status) && <span>{item.chronology || item.status}</span>}
                </div>
                <h3 className="font-editorial text-xl font-semibold text-[var(--text-ink)]">{item.title}</h3>
                {item.source_url && (
                  <a
                    href={item.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={item.source_url}
                    aria-label={`Abrir publicación en Facebook: ${item.title}`}
                    className="block rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 transition-colors hover:border-[var(--accent-gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)]"
                  >
                    <span className="flex items-start gap-3">
                      <span
                        aria-hidden="true"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-gold-soft)] font-editorial text-xl font-bold text-[var(--accent-gold)]"
                      >
                        f
                      </span>
                      <span className="min-w-0 flex-1 space-y-1">
                        <span className="block text-xs font-semibold uppercase tracking-wider text-[var(--accent-gold)]">
                          Facebook · Vista previa del enlace
                        </span>
                        <span className="block break-all font-mono-tabular text-xs text-[var(--text-muted)]">
                          {item.source_url}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-ink)]">
                          Abrir publicación <span aria-hidden="true">↗</span>
                        </span>
                      </span>
                    </span>
                  </a>
                )}
                <p className="text-sm sm:lead">{item.detail}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
