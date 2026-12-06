import { ArrowRight, BookOpen, BriefcaseBusiness, Building2, Code2, GraduationCap, Landmark, ShieldCheck, Trees } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { PoliticalManagementRecord, ProjectRecord } from '../../../shared/types';
import { SocialLinksBar } from '../../components/SocialLinksBar';
import { usePublicData } from '../../context/PublicDataContext';

const PROJECT_IDS = ['2', '1'];
const PRESIDENCY_PATH = '/vida-politica/presidente-jac';
const MANAGEMENTS_PATH = `${PRESIDENCY_PATH}#gestiones-vida-politica`;
const MANAGEMENT_HIGHLIGHTS = [
  { title: 'Salón comunal', Icon: Building2, ids: ['7', '11'] },
  { title: 'Siembra de árboles', Icon: Trees, ids: ['1'] },
  { title: 'Seguridad vial', Icon: ShieldCheck, ids: ['16'] },
];

const PROFILE_LINKS = [
  { to: '/historia', title: 'Biografía', Icon: BookOpen },
  { to: '/vida-politica', title: 'Vida política', Icon: Landmark },
  { to: '/vida-academica', title: 'Vida académica', Icon: GraduationCap },
  { to: '/vida-laboral', title: 'Vida laboral', Icon: BriefcaseBusiness },
];

function usePublishedHighlights<T extends { id: string }>(endpoint: string) {
  const sectionRef = useRef<HTMLElement>(null);
  const [shouldLoad, setShouldLoad] = useState(false);
  const [records, setRecords] = useState<T[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver === 'undefined') {
      setShouldLoad(true);
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setShouldLoad(true);
        observer.disconnect();
      }
    }, { rootMargin: '250px' });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!shouldLoad) return;
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch(endpoint, {
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        });
        if (!response.ok) throw new Error('No fue posible cargar los destacados.');
        const result = await response.json() as { records?: T[] };
        if (!Array.isArray(result.records)) throw new Error('No se recibieron los destacados.');
        if (!controller.signal.aborted) {
          setRecords(result.records);
          setState('ready');
        }
      } catch {
        if (!controller.signal.aborted) setState('error');
      }
    }

    void load();
    return () => controller.abort();
  }, [endpoint, shouldLoad]);

  return { sectionRef, records, state };
}

function HighlightStatus({ state, emptyMessage, errorMessage }: {
  state: 'loading' | 'ready' | 'error';
  emptyMessage: string;
  errorMessage: string;
}) {
  if (state === 'loading') return <p role="status" className="body-copy text-sm">Cargando destacados…</p>;
  if (state === 'error') return <p className="body-copy text-sm">{errorMessage}</p>;
  return <p className="body-copy text-sm">{emptyMessage}</p>;
}

export function HomePage() {
  const { settings, loading, error } = usePublicData();
  const projects = usePublishedHighlights<ProjectRecord>('/api/public/project-records');
  const managements = usePublishedHighlights<PoliticalManagementRecord>('/api/public/political-managements');
  const featuredProjects = PROJECT_IDS.flatMap((id) => projects.records.filter((record) => record.id === id));
  const featuredManagements = MANAGEMENT_HIGHLIGHTS.flatMap((highlight) => {
    const records = highlight.ids.flatMap((id) => managements.records.filter((record) => record.id === id));
    return records.length > 0 ? [{ ...highlight, records }] : [];
  });

  return (
    <div>
      <section aria-labelledby="inicio-titulo" className="border-b hairline">
        <div className="page-container section-pad grid gap-10 lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-center lg:gap-16">
          <div>
            <p className="eyebrow">Desarrollo web y trabajo comunal</p>
            <h1 id="inicio-titulo" className="display-title mt-6">
              Andrés Camilo Vidal Canchón
            </h1>
            <p className="lead mt-6">
              Desarrollo sitios y herramientas digitales con Nexus Web Studio. Fui secretario y presidente
              de la Junta de Acción Comunal de Rosa Blanca, en Girardot. Aquí puedes conocer mis proyectos,
              consultar mis gestiones y solicitar acompañamiento.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/servicios#contacto" className="btn btn-primary">
                Solicitar un servicio <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link to="/proyectos" className="btn btn-secondary">Ver proyectos web</Link>
              <Link to={MANAGEMENTS_PATH} className="btn btn-secondary">Ver gestiones de la JAC</Link>
            </div>
          </div>
          <aside aria-label="Canales oficiales" className="surface card-pad flex flex-col gap-4">
            <p className="font-editorial text-5xl font-semibold leading-none text-[var(--accent-gold)]" aria-hidden="true">ACV</p>
            <div className="rule-gold" aria-hidden="true" />
            <h2 className="card-title">Canales oficiales</h2>
            {settings ? (
              <SocialLinksBar links={settings.socialLinks} />
            ) : loading ? (
              <p className="notice text-sm" role="status">Cargando canales…</p>
            ) : (
              <p className="notice notice-error text-sm" role={error ? 'status' : undefined}>
                No se pudieron cargar los canales públicos.
              </p>
            )}
          </aside>
        </div>
      </section>

      <section ref={projects.sectionRef} aria-labelledby="proyectos-destacados" className="border-b hairline bg-[var(--bg-elevated)]">
        <div className="page-container section-pad">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="eyebrow">Nexus Web Studio</p>
              <h2 id="proyectos-destacados" className="section-title mt-4">Proyectos web destacados</h2>
            </div>
            <Link to="/proyectos" className="text-link inline-flex min-h-11 items-center gap-2 text-sm font-semibold">
              Ver todos los proyectos <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          {featuredProjects.length > 0 ? (
            <ul className="mt-8 grid gap-5 md:grid-cols-2">
              {featuredProjects.map((project) => (
                <li key={project.id} className="surface card-pad flex flex-col items-start gap-4">
                  <Code2 aria-hidden="true" className="size-6 text-[var(--accent-gold)]" />
                  <div className="min-w-0 space-y-2">
                    <h3 className="card-title">{project.title}</h3>
                    {project.status && <p className="text-sm font-semibold text-[var(--accent-gold)]">{project.status}</p>}
                    {project.detail && <p className="body-copy line-clamp-3 text-sm">{project.detail}</p>}
                  </div>
                  <Link to={`/proyectos#proyecto-${encodeURIComponent(project.id)}`} className="text-link mt-auto inline-flex min-h-11 items-center gap-2 text-sm font-semibold">
                    Ver proyecto <span className="sr-only">{project.title}</span>
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-6">
              <HighlightStatus state={projects.state} emptyMessage="Aún no hay proyectos destacados." errorMessage="Los proyectos destacados no están disponibles en este momento." />
            </div>
          )}
        </div>
      </section>

      <section ref={managements.sectionRef} aria-labelledby="gestiones-destacadas" className="border-b hairline">
        <div className="page-container section-pad">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="eyebrow">Junta de Acción Comunal de Rosa Blanca</p>
              <h2 id="gestiones-destacadas" className="section-title mt-4">Gestiones destacadas</h2>
            </div>
            <Link to={MANAGEMENTS_PATH} className="text-link inline-flex min-h-11 items-center gap-2 text-sm font-semibold">
              Ver todas las gestiones <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          {featuredManagements.length > 0 ? (
            <ul className="mt-8 grid gap-5 md:grid-cols-3">
              {featuredManagements.map(({ title, Icon, records }) => (
                <li key={title} className="surface card-pad space-y-4">
                  <Icon aria-hidden="true" className="size-6 text-[var(--accent-gold)]" />
                  <h3 className="card-title">{title}</h3>
                  <ul className="divide-y divide-[var(--border-hairline)]">
                    {records.map((record) => (
                      <li key={record.id} className="py-2 first:pt-0 last:pb-0">
                        <Link to={`${PRESIDENCY_PATH}/gestiones/${encodeURIComponent(record.id)}`} className="text-link inline-flex min-h-11 items-center gap-2 text-sm font-semibold">
                          {record.title} <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                        </Link>
                        <p className="text-xs text-[var(--text-muted)]">{record.status}</p>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-6">
              <HighlightStatus state={managements.state} emptyMessage="Aún no hay gestiones destacadas." errorMessage="Las gestiones destacadas no están disponibles en este momento." />
            </div>
          )}
        </div>
      </section>

      <section aria-labelledby="trayectoria-titulo" className="page-container section-pad">
        <h2 id="trayectoria-titulo" className="section-title">Trayectoria y formación</h2>
        <ul className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PROFILE_LINKS.map(({ to, Icon, title }) => (
            <li key={to}>
              <Link to={to} className="surface card-pad flex h-full items-center gap-3 text-sm font-semibold hover:border-[var(--accent-gold)]">
                <Icon aria-hidden="true" className="size-5 shrink-0 text-[var(--accent-gold)]" />
                {title}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
