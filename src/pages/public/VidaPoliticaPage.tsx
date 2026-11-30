import { useEffect, useState } from 'react';
import type { PoliticalManagementRecord, PoliticalRecord } from '../../../shared/types';
import { formatRecordChronology } from '../../../shared/records';
import { PublicPortrait } from '../../components/PublicPortrait';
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

function ManagementPanel({
  record,
  records,
  loading,
  error,
}: {
  record: PoliticalRecord;
  records: PoliticalManagementRecord[];
  loading: boolean;
  error: string;
}) {
  const linked = records.filter((item) => item.political_record_id === record.id);

  return (
    <section id="gestiones-vida-politica" aria-labelledby="gestiones-title" className="space-y-4">
      <div className="space-y-1">
        <p className="font-mono-tabular text-xs uppercase tracking-widest text-[var(--text-muted)]">
          Gestiones realizadas
        </p>
        <h2 id="gestiones-title" className="font-editorial text-2xl font-semibold text-[var(--text-ink)]">
          {record.title}
        </h2>
      </div>
      {loading ? (
        <p className="py-5 text-sm text-[var(--text-muted)]">Cargando gestiones desde Google Sheets…</p>
      ) : error ? (
        <p role="alert" className="py-5 text-sm text-[var(--status-error)]">{error}</p>
      ) : linked.length === 0 ? (
        <p className="py-5 text-sm text-[var(--text-muted)]">
          Este registro aún no tiene gestiones vinculadas en la hoja “Gestiones Vida Política”.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {linked.map((item) => (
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

export function VidaPoliticaPage() {
  const { records, settings, loading, error } = usePublicData();
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [managements, setManagements] = useState<PoliticalManagementRecord[]>([]);
  const [managementsLoading, setManagementsLoading] = useState(true);
  const [managementsError, setManagementsError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      setManagementsLoading(true);
      setManagementsError('');
      try {
        const response = await fetch('/api/public/political-managements', {
          headers: { Accept: 'application/json' },
        });
        if (!response.headers.get('content-type')?.toLowerCase().includes('application/json')) {
          throw new Error('El servidor no devolvió las gestiones de Google Sheets.');
        }
        const data = (await response.json()) as { records?: PoliticalManagementRecord[]; error?: string };
        if (!response.ok) throw new Error(data.error || 'No fue posible cargar las gestiones realizadas.');
        if (active) setManagements(Array.isArray(data.records) ? data.records : []);
      } catch (reason) {
        if (active) {
          setManagementsError(reason instanceof Error ? reason.message : 'No fue posible cargar las gestiones realizadas.');
        }
      } finally {
        if (active) setManagementsLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, []);

  const orderedRecords = [...records]
    .filter((r) => r.visibility === 'publica')
    .sort((a, b) => a.sort_order - b.sort_order);
  const secRecords = orderedRecords.filter((r) => r.section === 'secretario_jac');
  const presTimelineRecords = orderedRecords.filter(
    (r) => r.section === 'presidente_jac' && !/candidat|aspiraci|edil/i.test(`${r.title} ${r.detail}`)
  );
  const selectedRecord = orderedRecords.find((r) => r.id === selectedRecordId) || null;
  const sourceLinks = managements
    .filter((item) => item.source_url)
    .sort((a, b) => a.sort_order - b.sort_order);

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
            {sourceLinks.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
                <span className="text-[var(--text-muted)]">Fuentes y publicaciones:</span>
                {sourceLinks.map((item) => (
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
            <p className="lead">
              Recorrido documentado de Andrés Camilo Vidal Canchón en las Juntas de Acción Comunal y los hitos vecinales que conforman su trayectoria comunitaria.
            </p>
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

          {selectedRecord && (
            <ManagementPanel
              record={selectedRecord}
              records={managements}
              loading={managementsLoading}
              error={managementsError}
            />
          )}
        </>
      )}
    </div>
  );
}
