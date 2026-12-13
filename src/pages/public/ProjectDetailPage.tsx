import { ArrowLeft, Building2, Code2, ExternalLink, FolderKanban, GraduationCap, Landmark } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { ProjectRecord } from '../../../shared/types';
import { matchesProjectSlug, projectSlug, sortProjectRecords } from '../../../shared/projects';
import { withoutEdilProjectRecords } from '../../../shared/visible-content';
import { PublicPortrait } from '../../components/PublicPortrait';
import { ShareButtons } from '../../components/ShareButtons';
import { usePublicData } from '../../context/PublicDataContext';
import { SITE_NAME, SITE_URL, useSeo, type SeoConfig } from '../../lib/seo';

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

function summarize(text: string, limit = 158): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= limit) return clean;
  const cut = clean.slice(0, limit);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 80 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

/** Proyectos que no deben posicionarse en buscadores. */
const NOINDEX_PROJECT_TITLES = new Set(['gana pro']);

export function ProjectDetailPage() {
  const { slug = '' } = useParams();
  const { settings } = usePublicData();
  const [record, setRecord] = useState<ProjectRecord | null>(null);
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
        if (!response.ok) throw new Error(data.error || 'No fue posible cargar el proyecto.');
        const records = sortProjectRecords(withoutEdilProjectRecords(data.records || []));
        const found = records.find((item) => matchesProjectSlug(item, slug)) ?? null;
        if (active) setRecord(found);
      })
      .catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : 'Error de conexión.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [slug]);

  const seoConfig = useMemo<SeoConfig>(() => {
    const path = `/proyectos/${slug}`;
    if (!record) {
      return {
        path,
        title: `Esta página no existe | Proyectos de ${SITE_NAME}`,
        description: 'No existe un proyecto público con esta URL. Consulta los proyectos publicados por Andrés Camilo Vidal Canchón.',
        image: `${SITE_URL}/seo/proyectos.jpg`,
        noindex: true,
      };
    }
    const hidden = record.id === '1' || NOINDEX_PROJECT_TITLES.has(record.title.trim().toLowerCase());
    return {
      path: `/proyectos/${projectSlug(record)}`,
      title: `${record.title} | Proyectos de ${SITE_NAME}`,
      description: summarize(record.detail || `Proyecto ${record.title} registrado por ${SITE_NAME}.`),
      image: `${SITE_URL}/seo/proyectos.jpg`,
      noindex: hidden,
      type: 'article',
    };
  }, [record, slug]);

  useSeo(seoConfig);

  if (loading) return <div className="page-container section-pad"><p className="surface-soft card-pad text-sm text-[var(--text-muted)]">Cargando proyecto...</p></div>;
  if (error) return <div className="page-container section-pad"><p role="alert" className="p-6 rounded-xl border border-[var(--status-error)] text-sm text-[var(--status-error)]">{error}</p></div>;
  if (!record) {
    return (
      <div className="page-container section-pad space-y-6">
        <p className="eyebrow">Proyectos</p>
        <h1 className="display-title">Esta página no existe</h1>
        <p className="body-copy">No existe un proyecto público con esta URL.</p>
        <Link to="/proyectos" className="text-link inline-flex items-center gap-2 font-semibold"><ArrowLeft className="size-4" aria-hidden="true" />Volver a proyectos</Link>
      </div>
    );
  }

  const Icon = TYPE_ICONS[record.type] || FolderKanban;

  return (
    <article className="page-container section-pad space-y-10">
      <header className="border-b hairline pb-10">
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_15rem] gap-8 items-center">
          <div className="space-y-4">
            <Link to="/proyectos" className="text-link inline-flex items-center gap-2 text-sm font-semibold">
              <ArrowLeft className="size-4" aria-hidden="true" /> Volver a proyectos
            </Link>
            <p className="eyebrow">Proyecto · {record.type}</p>
            <h1 className="display-title">{record.title}</h1>
            <div className="flex flex-wrap gap-2 items-center text-xs text-[var(--text-muted)]">
              <Icon className="w-4 h-4 text-[var(--brand-green)]" aria-hidden="true" />
              <span className="text-[var(--accent-gold)] uppercase tracking-wider font-semibold">{record.type}</span>
              <span aria-hidden="true">·</span><span>{chronology(record)}</span>
              <span aria-hidden="true">·</span><span>{record.status}</span>
            </div>
            {record.organization && <p className="text-sm font-medium text-[var(--text-ink)]">{record.organization}</p>}
          </div>
          <PublicPortrait src={settings?.authorizedPhotoUrl} />
        </div>
      </header>

      <section className="surface card-pad space-y-4 max-w-3xl">
        <h2 className="card-title">Descripción</h2>
        <p className="text-sm sm:lead">{record.detail || 'Este proyecto aún no tiene una descripción pública detallada.'}</p>
        {projectSlug(record) === 'nexuswebstudio' && (
          <Link to="/nexuswebstudio" className="btn btn-secondary w-fit">Conocer Nexus Web Studio</Link>
        )}
        {record.project_url && (
          <a href={record.project_url} target="_blank" rel="noopener noreferrer" className="btn btn-primary w-fit">
            Abrir proyecto <ExternalLink className="size-4" aria-hidden="true" />
          </a>
        )}
      </section>

      <aside className="surface-soft card-pad space-y-3 max-w-3xl">
        <div className="space-y-2">
          <p className="field-label">URL del proyecto</p>
          <p className="font-mono-tabular text-sm text-[var(--text-muted)]">/proyectos/{projectSlug(record)}</p>
        </div>
        <ShareButtons title={record.title} url={`${SITE_URL}/proyectos/${projectSlug(record)}`} />
      </aside>
    </article>
  );
}
