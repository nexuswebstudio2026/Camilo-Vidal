import { Link } from 'react-router-dom';
import type { AuthSessionState, SiteSettings } from '../../shared/types';
import { SocialLinksBar } from './SocialLinksBar.tsx';

interface SiteFooterProps {
  session: AuthSessionState;
  settings: SiteSettings | null;
  loading?: boolean;
  error?: string | null;
}

const FOOTER_LINKS = [
  { to: '/', label: 'Inicio' },
  { to: '/vida-academica', label: 'Vida académica' },
  { to: '/vida-laboral', label: 'Vida laboral' },
  { to: '/vida-politica', label: 'Vida política' },
  { to: '/proyectos', label: 'Proyectos' },
  { to: '/servicios', label: 'Servicios' },
  { to: '/historia', label: 'Biografía' },
];

export function SiteFooter({ session, settings, loading = false, error = null }: SiteFooterProps) {
  return (
    <footer className="mt-auto border-t hairline bg-[var(--bg-surface)]">
      <div className="page-container py-12">
        <div className="grid gap-10 md:grid-cols-3">
          <div className="space-y-4">
            <p className="eyebrow">Trayectoria y servicio público</p>
            <div aria-hidden="true" className="rule-gold" />
            <p className="font-editorial text-2xl font-semibold leading-tight text-[var(--text-ink)]">
              Andrés Camilo Vidal Canchón
            </p>
            <p className="body-copy text-sm">
              Archivo biográfico, trayectoria comunitaria y formación en lo público.
              Información verificada y administrada desde el panel oficial.
            </p>
          </div>

          <nav aria-label="Enlaces del sitio" className="space-y-3">
            <p className="field-label">Navegación</p>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2">
              {FOOTER_LINKS.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="text-link text-sm font-medium">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="space-y-4">
            <p className="field-label">Canales públicos</p>
            {settings ? (
              <SocialLinksBar links={settings.socialLinks} />
            ) : loading ? (
              <p className="notice" role="status">
                Cargando canales...
              </p>
            ) : (
              <p className="notice notice-error" role={error ? 'status' : undefined}>
                No se pudieron cargar los canales públicos.
              </p>
            )}
            <Link
              to={session.authenticated ? '/dashboard' : '/iniciar-sesion'}
              className="btn btn-secondary btn-sm"
            >
              {session.authenticated ? 'Panel privado' : 'Acceso administrativo'}
            </Link>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t hairline pt-6 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Andrés Camilo Vidal Canchón. Todos los derechos reservados.</p>
          <p className="font-mono-tabular">Trayectoria comunitaria · Pasto</p>
        </div>
      </div>
    </footer>
  );
}
