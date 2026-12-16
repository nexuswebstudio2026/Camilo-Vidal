import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { PoliticalRecord } from '../../../shared/types';
import { CANDIDATE_STAGE_PATH, formatRecordChronology } from '../../../shared/records';
import { PoliticalManagementPanel } from '../../components/PoliticalManagementPanel';
import { PublicPortrait } from '../../components/PublicPortrait';
import { usePoliticalManagements } from '../../hooks/usePoliticalManagements';
import { usePublicData } from '../../context/PublicDataContext';

function RecordRow({
  item,
  selected,
  onSelect,
}: {
  item: PoliticalRecord;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <li className="py-5 border-b hairline last:border-b-0">
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        aria-controls="gestiones-vida-politica"
        className="w-full text-left space-y-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)]"
      >
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-muted)]">
          <span className="font-mono-tabular font-medium text-[var(--accent-gold)]">
            {formatRecordChronology(item)}
          </span>
          <span aria-hidden="true">·</span>
          <span>{item.status}</span>
          <span className="ml-auto font-medium uppercase tracking-wider">
            {selected ? 'Gestiones visibles' : 'Ver gestiones'}
          </span>
        </div>
        <h3 className="card-title">
          {item.title}
        </h3>
        <p className="text-sm sm:lead">
          {item.detail}
        </p>
      </button>
    </li>
  );
}

export function VidaPoliticaPage() {
  const { records, settings, loading, error } = usePublicData();
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const {
    records: managements,
    loading: managementsLoading,
    error: managementsError,
  } = usePoliticalManagements();

  const orderedRecords = [...records]
    .filter((r) => r.visibility === 'publica')
    .sort((a, b) => a.sort_order - b.sort_order);
  const secRecords = orderedRecords.filter((r) => r.section === 'secretario_jac');
  const presTimelineRecords = orderedRecords.filter(
    (r) => r.section === 'presidente_jac' && !/candidat|aspiraci|edil/i.test(`${r.title} ${r.detail}`)
  );
  const selectedRecord = orderedRecords.find((r) => r.id === selectedRecordId) || null;
  return (
    <div className="page-container section-pad space-y-14">
      <header className="border-b hairline pb-10">
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_15rem] gap-8 items-center">
          <div className="space-y-4">
            <p className="eyebrow">
              Vida política · Trayectoria comunitaria por etapas
            </p>
            <h1 className="display-title">
              Del liderazgo comunal a la participación local
            </h1>
            <p className="lead">
              Recorrido documentado de Andrés Camilo Vidal Canchón en las Juntas de Acción Comunal y los hitos vecinales que conforman su trayectoria comunitaria.
            </p>
          </div>
          <PublicPortrait src={settings?.authorizedPhotoUrl} />
        </div>
      </header>

      <section aria-labelledby="etapas-vida-politica" className="surface card-pad space-y-5">
        <div className="space-y-1">
          <p className="font-mono-tabular text-xs uppercase tracking-widest text-[var(--text-muted)]">
            Explora por etapa
          </p>
          <h2 id="etapas-vida-politica" className="font-editorial text-2xl font-semibold text-[var(--text-ink)]">
            Accede al detalle de cada etapa
          </h2>
          <a href="#gestiones-vida-politica" className="text-link inline-flex text-sm font-semibold">Consultar gestiones por ciudad</a>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="surface-soft card-pad flex flex-col items-start space-y-4">
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-gold)]">
              Etapa 02 · 2022 – 2026
            </p>
            <h3 className="font-editorial text-xl font-semibold text-[var(--text-ink)]">
              Presidente de la Junta de Acción Comunal
            </h3>
            <p className="text-sm text-[var(--text-muted)]">
              Cronología y gestiones realizadas durante la presidencia de la JAC.
            </p>
            <Link to="/vida-politica/presidente-jac" className="btn btn-primary">
              Ver gestiones realizadas →
            </Link>
          </div>
          <div className="surface-soft card-pad flex flex-col items-start space-y-4">
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-gold)]">
              Etapa 01 · 2017 – 2022
            </p>
            <h3 className="font-editorial text-xl font-semibold text-[var(--text-ink)]">
              Secretario de la Junta de Acción Comunal
            </h3>
            <p className="text-sm text-[var(--text-muted)]">
              Cronología y gestiones vinculadas a la etapa de la secretaría.
            </p>
            <Link to="/vida-politica/secretario-jac" className="btn btn-secondary">
              Ver etapa Secretario →
            </Link>
          </div>
          <div className="surface-soft card-pad flex flex-col items-start space-y-4">
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-gold)]">Etapa 03 · Pasto</p>
            <h3 className="font-editorial text-xl font-semibold text-[var(--text-ink)]">Candidato político</h3>
            <p className="text-sm text-[var(--text-muted)]">Gestiones de participación ciudadana, incluido el caso Gualcaloma.</p>
            <Link to={CANDIDATE_STAGE_PATH} className="btn btn-secondary">Ver gestiones como candidato →</Link>
          </div>
        </div>
      </section>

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
          <div className="space-y-14">
            {/* Etapa 1 */}
            <section aria-labelledby="etapa-secretario" className="space-y-4">
              <div className="space-y-1">
                <p className="font-mono-tabular text-xs uppercase tracking-widest text-[var(--text-muted)]">
                  Etapa 01 · 2017 – 2022
                </p>
                <h2 id="etapa-secretario" className="font-editorial text-3xl font-semibold text-[var(--text-ink)]">
                  Secretario de Junta de Acción Comunal
                </h2>
              </div>
              {secRecords.length === 0 ? (
                <p className="text-sm text-[var(--text-muted)]">
                  No hay registros públicos disponibles en esta etapa.
                </p>
              ) : (
                <ul className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-6 divide-y divide-[var(--border-hairline)]">
                  {secRecords.map((item) => (
                    <RecordRow
                      key={item.id}
                      item={item}
                      selected={selectedRecordId === item.id}
                      onSelect={() => setSelectedRecordId(item.id)}
                    />
                  ))}
                </ul>
              )}
            </section>

            {/* Etapa 2 */}
            <section aria-labelledby="etapa-presidente" className="space-y-4">
              <div className="space-y-1">
                <p className="font-mono-tabular text-xs uppercase tracking-widest text-[var(--text-muted)]">
                  Etapa 02 · 2022 – 13 de marzo de 2026
                </p>
                <h2 id="etapa-presidente" className="font-editorial text-3xl font-semibold text-[var(--text-ink)]">
                  Presidente de Junta de Acción Comunal
                </h2>
                <p className="text-sm text-[var(--text-muted)] max-w-prose">
                  Cronología editable con elección (abril de 2022), inicio del periodo (1 de julio de 2022), hitos comunitarios desarrollados y conclusión anticipada el 13 de marzo de 2026 por renuncia motivada por amenazas personales.
                </p>
              </div>
              {presTimelineRecords.length === 0 ? (
                <p className="text-sm text-[var(--text-muted)]">
                  No hay actividades públicas registradas en esta etapa.
                </p>
              ) : (
                <ul className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-6">
                  {presTimelineRecords.map((item) => (
                    <RecordRow
                      key={item.id}
                      item={item}
                      selected={selectedRecordId === item.id}
                      onSelect={() => setSelectedRecordId(item.id)}
                    />
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}

      <div className="space-y-4">
        {selectedRecord && (
          <button type="button" className="btn btn-secondary" onClick={() => setSelectedRecordId(null)}>
            Ver todas las gestiones
          </button>
        )}
        <PoliticalManagementPanel
          key={selectedRecord?.id ?? 'all'}
          title={selectedRecord?.title ?? 'Gestiones comunitarias'}
          records={selectedRecord ? managements.filter((item) => item.scope === 'communal' && item.political_record_id === selectedRecord.id) : managements}
          loading={managementsLoading}
          error={managementsError}
          emptyMessage={selectedRecord ? undefined : 'Aún no hay gestiones públicas disponibles.'}
        />
      </div>
    </div>
  );
}
