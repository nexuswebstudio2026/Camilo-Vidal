import { Link } from 'react-router-dom';
import type { PoliticalRecord } from '../../../shared/types';
import { formatRecordChronology } from '../../../shared/records';
import { PoliticalManagementPanel } from '../../components/PoliticalManagementPanel';
import { PublicPortrait } from '../../components/PublicPortrait';
import { usePoliticalManagements } from '../../hooks/usePoliticalManagements';
import { usePublicData } from '../../context/PublicDataContext';

export type PoliticalStage = 'presidente-jac' | 'secretario-jac';

const STAGES: Record<PoliticalStage, {
  section: 'presidente_jac' | 'secretario_jac';
  eyebrow: string;
  title: string;
  lead: string;
  other: PoliticalStage;
  otherLabel: string;
}> = {
  'presidente-jac': {
    section: 'presidente_jac',
    eyebrow: 'Vida política · Etapa 02 · 2022 – 13 de marzo de 2026',
    title: 'Presidente de la Junta de Acción Comunal',
    lead: 'Cronología documentada de la presidencia de la Junta de Acción Comunal del barrio Rosablanca y gestiones realizadas durante esta etapa.',
    other: 'secretario-jac',
    otherLabel: 'Etapa Secretario JAC',
  },
  'secretario-jac': {
    section: 'secretario_jac',
    eyebrow: 'Vida política · Etapa 01 · 2017 – 2022',
    title: 'Secretario de la Junta de Acción Comunal',
    lead: 'Cronología documentada del periodo como secretario de la Junta de Acción Comunal del barrio Rosablanca y gestiones vinculadas a esta etapa.',
    other: 'presidente-jac',
    otherLabel: 'Etapa Presidente JAC',
  },
};

function StageRecord({ item }: { item: PoliticalRecord }) {
  return (
    <li className="py-5 border-b hairline last:border-b-0 space-y-2">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-muted)]">
        <span className="font-mono-tabular font-medium text-[var(--accent-gold)]">
          {formatRecordChronology(item)}
        </span>
        <span aria-hidden="true">·</span>
        <span>{item.status}</span>
      </div>
      <h2 className="card-title">{item.title}</h2>
      <p className="text-sm sm:lead">{item.detail}</p>
    </li>
  );
}

export function PoliticalStagePage({ stage }: { stage: PoliticalStage }) {
  const config = STAGES[stage];
  const { records, settings, loading, error } = usePublicData();
  const {
    records: managements,
    loading: managementsLoading,
    error: managementsError,
  } = usePoliticalManagements();

  const orderedRecords = [...records]
    .filter((r) => r.visibility === 'publica' && r.section === config.section)
    .sort((a, b) => a.sort_order - b.sort_order);
  const stageIds = new Set(orderedRecords.map((record) => record.id));
  const linkedManagements = managements
    .filter((item) => stageIds.has(item.political_record_id))
    .sort((a, b) => a.sort_order - b.sort_order);

  return (
    <div className="page-container section-pad space-y-14">
      <header className="border-b hairline pb-10">
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_15rem] gap-8 items-center">
          <div className="space-y-4">
            <nav aria-label="Ruta de navegación" className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
              <Link to="/vida-politica" className="text-link inline-flex">← Vida política</Link>
              <Link to={`/vida-politica/${config.other}`} className="text-link inline-flex">
                {config.otherLabel} →
              </Link>
            </nav>
            <p className="eyebrow">{config.eyebrow}</p>
            <h1 className="display-title">{config.title}</h1>
            {linkedManagements.filter((item) => item.source_url).length > 0 && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
                <span className="text-[var(--text-muted)]">Fuentes y publicaciones:</span>
                {linkedManagements
                  .filter((item) => item.source_url)
                  .map((item) => (
                    <a
                      key={item.id}
                      href={item.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Ver publicación: ${item.title}`}
                      className="text-link inline-flex font-semibold"
                    >
                      {item.source_url.replace(/^https?:\/\/(www\.)?/, '')}
                    </a>
                  ))}
              </div>
            )}
            <p className="lead">{config.lead}</p>
          </div>
          <PublicPortrait src={settings?.authorizedPhotoUrl} />
        </div>
      </header>

      {loading && (
        <div className="surface card-pad text-sm text-[var(--text-muted)]">
          Cargando trayectoria comunitaria...
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="p-6 rounded-xl border border-[var(--status-error)] bg-[var(--bg-elevated)] text-sm text-[var(--status-error)]"
        >
          {error}
        </div>
      )}

      {!loading && !error && (
        <>
          <section aria-labelledby="cronologia-etapa" className="space-y-4">
            <p className="font-mono-tabular text-xs uppercase tracking-widest text-[var(--text-muted)]">
              Cronología de la etapa
            </p>
            <h2 id="cronologia-etapa" className="font-editorial text-2xl font-semibold text-[var(--text-ink)]">
              {config.title}
            </h2>
            {orderedRecords.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">
                No hay registros públicos disponibles en esta etapa.
              </p>
            ) : (
              <ul className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-6 divide-y divide-[var(--border-hairline)]">
                {orderedRecords.map((item) => <StageRecord key={item.id} item={item} />)}
              </ul>
            )}
          </section>

          <PoliticalManagementPanel
            title={config.title}
            records={linkedManagements}
            loading={managementsLoading}
            error={managementsError}
            emptyMessage="Esta etapa aún no tiene gestiones vinculadas en la hoja “Gestiones Vida Política”."
          />
        </>
      )}
    </div>
  );
}
