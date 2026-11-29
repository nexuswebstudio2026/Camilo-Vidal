import { ArrowRight, BookOpen, BriefcaseBusiness, Compass, FolderKanban, Landmark } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SocialLinksBar } from '../../components/SocialLinksBar';
import { usePublicData } from '../../context/PublicDataContext';

const MILESTONES = [
  {
    label: 'Origen',
    value: 'Girardot, 1994',
    description: 'Nacido en Girardot, Cundinamarca, el 17 de abril de 1994.',
  },
  {
    label: 'Formación',
    value: 'ESAP',
    description: 'Estudiante de cuarto semestre de Administración Pública.',
  },
  {
    label: 'Trayectoria',
    value: 'JAC 2018–2026',
    description: 'Secretario de la Junta de Acción Comunal y presidente electo.',
  },
];

const SECTIONS = [
  {
    to: '/vida-academica',
    Icon: Compass,
    title: 'Vida académica',
    description: 'Formación académica, programas, cursos, diplomados y conocimientos registrados.',
    action: 'Explorar sección',
  },
  {
    to: '/vida-laboral',
    Icon: BriefcaseBusiness,
    title: 'Vida laboral',
    description: 'Experiencia, cargos y actividades profesionales registrados.',
    action: 'Ver experiencia',
  },
  {
    to: '/vida-politica',
    Icon: Landmark,
    title: 'Vida política',
    description: 'Etapas documentadas en la Junta de Acción Comunal y hitos vecinales.',
    action: 'Ver etapas',
  },
  {
    to: '/proyectos',
    Icon: FolderKanban,
    title: 'Proyectos',
    description: 'Junta de Acción Comunal y Nexus Web Studio.',
    action: 'Consultar áreas',
  },
  {
    to: '/historia',
    Icon: BookOpen,
    title: 'Biografía',
    description: 'Recorrido cronológico completo con hechos confirmados y sin especulaciones.',
    action: 'Leer historia',
  },
] as const;

export function HomePage() {
  const { settings, loading, error } = usePublicData();

  return (
    <div>
      <section aria-labelledby="inicio-titulo" className="border-b hairline">
        <div className="page-container section-pad grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <p className="eyebrow">Andrés Camilo Vidal · Trayectoria comunitaria y servicio público</p>
            <h1 id="inicio-titulo" className="display-title mt-7">
              Andrés Camilo Vidal Canchón
            </h1>
            <p className="lead mt-7">
              Estudiante de cuarto semestre de Administración Pública en la ESAP, exsecretario y expresidente
              de Junta de Acción Comunal, y ciudadano comprometido con la participación local.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link to="/vida-politica" className="btn btn-primary">
                Conocer trayectoria
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link to="/historia" className="btn btn-secondary">
                Leer biografía
              </Link>
            </div>
            <p className="font-mono-tabular mt-8 text-xs uppercase tracking-[0.16em] text-[var(--text-muted)]">
              Girardot, 1994 · Pasto · Servicio comunitario
            </p>
          </div>

          <div className="flex justify-center lg:col-span-5 lg:justify-end">
            <div className="surface card-pad flex aspect-[4/5] w-full max-w-[20rem] flex-col items-center justify-center gap-5 text-center">
              <span className="font-editorial text-6xl font-semibold tracking-[0.08em] text-[var(--accent-gold)]" aria-hidden="true">
                ACV
              </span>
              <div className="rule-gold" aria-hidden="true" />
              <p className="body-copy text-sm">Canales oficiales · Redes sociales</p>
              {settings ? (
                <SocialLinksBar links={settings.socialLinks} />
              ) : loading ? (
                <p className="notice text-sm" role="status">
                  Cargando canales...
                </p>
              ) : (
                <p className="notice notice-error text-sm" role={error ? 'status' : undefined}>
                  No se pudieron cargar los canales públicos.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="hitos-titulo" className="border-b hairline bg-[var(--bg-elevated)]">
        <div className="page-container section-pad">
          <div className="max-w-2xl">
            <p className="eyebrow">Hitos</p>
            <h2 id="hitos-titulo" className="section-title mt-5">
              Trabajo barrial y formación en lo público.
            </h2>
          </div>
          <dl className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {MILESTONES.map((milestone) => (
              <div key={milestone.value} className="surface card-pad flex flex-col gap-3">
                <dt className="stat-label">{milestone.label}</dt>
                <dd>
                  <span className="stat-value">{milestone.value}</span>
                  <span className="body-copy mt-3 block text-sm">{milestone.description}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section aria-labelledby="secciones-titulo" className="section-pad">
        <div className="page-container">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <p className="eyebrow">Secciones</p>
              <h2 id="secciones-titulo" className="section-title mt-5">
                Explora la trayectoria documentada.
              </h2>
            </div>
            <Link to="/historia" className="text-link inline-flex text-sm font-semibold">
              Ver biografía completa
            </Link>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {SECTIONS.map(({ to, Icon, title, description, action }) => (
              <Link key={to} to={to} className="surface card-pad group flex flex-col gap-6 hover:border-[var(--accent-gold)]">
                <span className="flex size-11 items-center justify-center rounded-full bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="card-title">{title}</h3>
                  <p className="body-copy mt-3 text-sm">{description}</p>
                </div>
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--accent-gold)] transition-transform group-hover:translate-x-1">
                  {action} <ArrowRight className="size-3.5" aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="biografia-titulo" className="border-y hairline bg-[var(--bg-elevated)]">
        <div className="page-container section-pad">
          <div className="max-w-2xl">
            <p className="eyebrow">Presentación</p>
            <h2 id="biografia-titulo" className="section-title mt-5">
              Una mirada completa a su recorrido.
            </h2>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            <article className="surface-soft card-pad">
              <p className="font-mono-tabular text-xs text-[var(--accent-gold)]">01</p>
              <h3 className="card-title mt-4">Girardot y INEM de Pasto</h3>
              <p className="body-copy mt-3 text-sm">
                Primaria en la Escuela Rafael Pombo de Girardot y bachillerato en 2012 en el colegio INEM de Pasto.
              </p>
            </article>
            <article className="surface-soft card-pad">
              <p className="font-mono-tabular text-xs text-[var(--accent-gold)]">02</p>
              <h3 className="card-title mt-4">Regreso a Girardot</h3>
              <p className="body-copy mt-3 text-sm">
                Tras su regreso en octubre de 2017, ejerció como secretario de la Junta de Acción Comunal entre 2018 y 2022.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section className="border-t hairline">
        <div className="page-container section-pad flex flex-col items-start justify-between gap-8 sm:flex-row sm:items-center">
          <div>
            <p className="eyebrow">Siguiente paso</p>
            <h2 className="section-title mt-4">Conoce su trayectoria.</h2>
            <p className="lead mt-4">
              Explora la documentación de su trabajo comunitario y su formación en lo público.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/vida-politica" className="btn btn-primary">
              Ir a vida política
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link to="/historia" className="btn btn-secondary">
              Ver biografía
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
