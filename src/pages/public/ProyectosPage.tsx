import { ArrowRight, Building2, Code2, FolderKanban, GraduationCap, Landmark } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { ProjectRecord, ProjectRecordType } from '../../../shared/types';
import { projectSlug, sortProjectRecords } from '../../../shared/projects';
import { withoutEdilProjectRecords } from '../../../shared/visible-content';
import { PublicPortrait } from '../../components/PublicPortrait';
import { usePublicData } from '../../context/PublicDataContext';

const TYPE_ICONS: Record<string, typeof FolderKanban> = {
  'Junta de Acción Comunal': Building2,
  'Nexus Web Studio': Code2,
  'Proyectos Web': Code2,
  Politica: Landmark,
  Estudios: GraduationCap,
  Otro: FolderKanban,
};

function chronology(record: ProjectRecord) {
  return [record.chronology_start, record.chronology_end].filter(Boolean).join(' – ') || 'Fecha no especificada';
}

export function ProyectosPage() {
  const { settings } = usePublicData();
  const [records, setRecords] = useState<ProjectRecord[]>([]);
  const [selectedType, setSelectedType] = useState<ProjectRecordType | 'Todos'>('Todos');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/public/project-records', { headers: { Accept: 'application/json' } })
      .then(async (response) => {
        if (!response.headers.get('content-type')?.toLowerCase().includes('application/json')) {
          throw new Error('El servidor respondió con una página web en lugar de los proyectos.');
        }
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'No fue posible cargar los proyectos.');
        if (active) setRecords(sortProjectRecords(withoutEdilProjectRecords(data.records || [])));
      })
      .catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : 'Error de conexión.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const typeOrder: ProjectRecordType[] = ['Proyectos Web', 'Politica', 'Estudios', 'Junta de Acción Comunal', 'Nexus Web Studio', 'Otro'];
  const availableTypes = typeOrder.filter((type) => records.some((record) => record.type === type));
  const filteredRecords = selectedType === 'Todos'
    ? records
    : records.filter((record) => record.type === selectedType);
  const countForType = (type: ProjectRecordType | 'Todos') => type === 'Todos'
    ? records.length
    : records.filter((record) => record.type === type).length;

  return (
    <article className="page-container section-pad space-y-10">
      <header className="border-b hairline pb-10">
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_15rem] gap-8 items-center">
          <div className="space-y-4">
            <p className="eyebrow">Iniciativas · Gestión y desarrollo</p>
            <h1 className="display-title">Proyectos</h1>
            <p className="lead">
              Proyectos web y de gestión registrados por Andrés Camilo Vidal Canchón. Cada proyecto tiene su propia URL para compartir avances y detalles.
            </p>
          </div>
          <PublicPortrait src={settings?.authorizedPhotoUrl} />
        </div>
      </header>

      {loading && <p className="surface-soft card-pad text-sm text-[var(--text-muted)]">Cargando proyectos desde Google Sheets...</p>}
      {error && <p role="alert" className="p-6 rounded-xl border border-[var(--status-error)] text-sm text-[var(--status-error)]">{error}</p>}
      {!loading && !error && (records.length ? (
        <>
        <section className="space-y-3" aria-label="Filtrar proyectos por tipo">
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--text-muted)]">Filtrar por tipo</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Tipo de proyecto">
            {(['Todos', ...availableTypes] as Array<ProjectRecordType | 'Todos'>).map((type) => {
              const selected = selectedType === type;
              return <button
                key={type}
                type="button"
                aria-pressed={selected}
                onClick={() => setSelectedType(type)}
                className="chip"
              >
                <span>{type}</span><span className={selected ? 'text-[var(--brand-primary-ink)] opacity-75' : 'text-[var(--text-muted)]'}>{countForType(type)}</span>
              </button>;
            })}
          </div>
        </section>
        {filteredRecords.length ? <ol className="space-y-4">
          {filteredRecords.map((record) => {
            const Icon = TYPE_ICONS[record.type] || FolderKanban;
            return (
              <li key={record.id} id={`proyecto-${record.id}`} className="surface card-pad space-y-3">
                <div className="flex flex-wrap gap-2 items-center text-xs text-[var(--text-muted)]">
                  <Icon className="w-4 h-4 text-[var(--brand-green)]" aria-hidden="true" />
                  <span className="text-[var(--accent-gold)] uppercase tracking-wider font-semibold">{record.type}</span>
                  <span aria-hidden="true">·</span><span>{chronology(record)}</span>
                  <span aria-hidden="true">·</span><span>{record.status}</span>
                </div>
                <h2 className="card-title">
                  <Link to={`/proyectos/${projectSlug(record)}`} className="hover:text-[var(--accent-gold)] transition-colors">
                    {record.title}
                  </Link>
                </h2>
                {record.organization && <p className="text-sm font-medium text-[var(--text-ink)]">{record.organization}</p>}
                <p className="text-sm sm:lead">{record.detail}</p>
                <Link to={`/proyectos/${projectSlug(record)}`} className="text-link inline-flex items-center gap-2 text-sm font-semibold">
                  Ver proyecto <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ol> : <p className="surface-soft card-pad text-sm text-[var(--text-muted)]">No hay proyectos públicos para el tipo {selectedType}.</p>}
        </>
      ) : <p className="surface-soft card-pad text-sm text-[var(--text-muted)]">Aún no hay proyectos públicos registrados.</p>)}
    </article>
  );
}
