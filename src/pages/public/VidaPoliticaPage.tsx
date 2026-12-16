import { Link } from 'react-router-dom';
import { formatRecordChronology, formatStageYears, POLITICAL_STAGE_ROUTES } from '../../../shared/records';
import { PoliticalManagementPanel } from '../../components/PoliticalManagementPanel';
import { PublicPortrait } from '../../components/PublicPortrait';
import { usePoliticalManagements } from '../../hooks/usePoliticalManagements';
import { usePublicData } from '../../context/PublicDataContext';

export function VidaPoliticaPage() {
  const { records, settings, loading, error } = usePublicData();
  const {
    records: managements,
    loading: managementsLoading,
    error: managementsError,
  } = usePoliticalManagements();

  const stages = records.flatMap((record) => {
    const path = POLITICAL_STAGE_ROUTES[record.section];
    return path && record.visibility === 'publica' ? [{ record, path }] : [];
  }).sort((a, b) => a.record.sort_order - b.record.sort_order);

  return (
    <div className="page-container section-pad space-y-14">
      <header className="border-b hairline pb-10">
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_15rem] gap-8 items-center">
          <div className="space-y-4">
            <p className="eyebrow">Vida política · Trayectoria por etapas</p>
            <h1 className="display-title">Del liderazgo comunal a la participación local</h1>
            <p className="lead">
              Recorrido documentado de Andrés Camilo Vidal Canchón en las Juntas de Acción Comunal y en la participación ciudadana.
            </p>
          </div>
          <PublicPortrait src={settings?.authorizedPhotoUrl} />
        </div>
      </header>

      <section aria-labelledby="etapas-vida-politica" className="surface card-pad space-y-5">
        <div className="space-y-1">
          <h2 id="etapas-vida-politica" className="font-editorial text-2xl font-semibold text-[var(--text-ink)]">
            Etapas de vida política
          </h2>
          <a href="#gestiones-vida-politica" className="text-link inline-flex text-sm font-semibold">Consultar gestiones por ciudad</a>
        </div>

        {loading ? (
          <p role="status" className="text-sm text-[var(--text-muted)]">Cargando etapas…</p>
        ) : error ? (
          <p role="alert" className="text-sm text-[var(--status-error)]">{error}</p>
        ) : stages.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">Aún no hay etapas públicas registradas.</p>
        ) : (
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {stages.map(({ record, path }, index) => (
              <li key={record.id} className="surface-soft card-pad flex flex-col gap-4">
                <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-gold)]">
                  Etapa {index + 1} · {formatStageYears(record)}
                </p>
                <h3 className="card-title">{record.title}</h3>
                <p className="text-sm font-medium text-[var(--text-muted)]">
                  {formatRecordChronology(record)} · {record.status}
                </p>
                <p className="text-sm text-[var(--text-muted)]">{record.detail}</p>
                <Link to={path} aria-label={`Ver gestiones de ${record.title}`} className="btn btn-secondary mt-auto self-start">
                  Ver gestiones →
                </Link>
              </li>
            ))}
          </ol>
        )}
      </section>

      <PoliticalManagementPanel
        title="Todas las gestiones"
        records={managements}
        loading={managementsLoading}
        error={managementsError}
        emptyMessage="Aún no hay gestiones públicas disponibles."
      />
    </div>
  );
}
