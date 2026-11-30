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
                    className="text-link inline-block max-w-full break-all text-xs sm:text-sm"
                  >
                    {item.source_url.replace(/^https?:\/\/(www\.)?/, '')}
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
