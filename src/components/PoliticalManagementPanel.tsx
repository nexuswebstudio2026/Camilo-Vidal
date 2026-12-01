import { Link } from 'react-router-dom';
import type { PoliticalManagementRecord } from '../../shared/types';
import { FacebookPostPreview } from './FacebookPostPreview';

const DETAIL_PATH = '/vida-politica/presidente-jac/gestiones';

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
            <li key={item.id} className="surface relative overflow-hidden">
              <Link
                to={`${DETAIL_PATH}/${item.id}`}
                aria-label={`Ver partes y documentación de ${item.title}`}
                className="absolute inset-0 z-10 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)]"
              />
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
                  <div className="relative z-20">
                    <FacebookPostPreview url={item.source_url} fallbackText={item.detail} />
                  </div>
                )}
                <p className="text-sm sm:lead">{item.detail}</p>
                <Link
                  to={`${DETAIL_PATH}/${item.id}`}
                  className="relative z-20 inline-flex items-center gap-1 pt-1 text-xs font-semibold text-[var(--accent-gold)] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)]"
                >
                  Ver partes y documentación <span aria-hidden="true">→</span>
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
