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
                  <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
                    <iframe
                      src={`https://www.facebook.com/plugins/post.php?href=${encodeURIComponent(item.source_url)}&show_text=true&width=500&app_id=2220391788200892`}
                      title={`Publicación de Facebook: ${item.title}`}
                      width="100%"
                      height="680"
                      loading="lazy"
                      scrolling="no"
                      frameBorder="0"
                      allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                      referrerPolicy="strict-origin-when-cross-origin"
                      className="block w-full border-0"
                    />
                  </div>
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
