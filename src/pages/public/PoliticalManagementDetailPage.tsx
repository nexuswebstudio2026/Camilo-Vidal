import { useMemo } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CANDIDATE_STAGE_PATH, politicalManagementPath } from '../../../shared/records';
import type { ManagementScope } from '../../../shared/types';
import { FacebookPostEmbed, getFacebookPostPermalink } from '../../components/FacebookPostEmbed';
import { FacebookPostPreview } from '../../components/FacebookPostPreview';
import { ManagementDocumentation } from '../../components/ManagementDocumentation';
import { ShareButtons } from '../../components/ShareButtons';
import { useManagementParts } from '../../hooks/useManagementParts';
import { usePoliticalManagements } from '../../hooks/usePoliticalManagements';
import { SITE_NAME, SITE_URL, useSeo, type SeoConfig } from '../../lib/seo';

function summarize(text: string, limit = 158): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= limit) return clean;
  const cut = clean.slice(0, limit);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(cut.slice(0, lastSpace > 80 ? lastSpace : limit)).trim()}…`;
}
const PARK_INTEGRATION_POSTS = new Set([
  'https://www.facebook.com/camilovidalof/posts/pfbid02WXKE8cBNQxoJ2Qgkow3W6sdoQSJwvCfa4nDBSSTqF73JQCZ2C3RtEBTpuMj3f5kvl',
  'https://www.facebook.com/camilovidalof/posts/2849903011815979',
]);

export function PoliticalManagementDetailPage({ scope }: { scope: ManagementScope }) {
  const { id = '' } = useParams<{ id: string }>();
  const { pathname } = useLocation();
  const { records, loading, error } = usePoliticalManagements(scope);
  const management = records.find((item) => item.id === id && item.scope === scope);
  const backPath = scope === 'political' ? CANDIDATE_STAGE_PATH : '/vida-politica/presidente-jac';
  const pageLabel = scope === 'political' ? 'Candidato político' : 'Gestiones del Presidente JAC';
  const postPermalink = management?.source_url ? getFacebookPostPermalink(management.source_url) : null;
  const isParkIntegration = postPermalink !== null && PARK_INTEGRATION_POSTS.has(postPermalink);
  const showParts = Boolean(management);
  const { records: parts, loading: partsLoading, error: partsError } = useManagementParts(showParts ? id : '', scope);
  const canonicalPath = management ? politicalManagementPath(management) : pathname;
  const managementUrl = `${SITE_URL}${canonicalPath}`;

  const seoConfig = useMemo<SeoConfig | null>(() => {
    if (!management) {
      if (loading) return null;
      return {
        path: canonicalPath,
        title: `Gestión no encontrada | ${pageLabel}`,
        description: 'Esta gestión no está publicada o fue retirada del sitio de Andrés Camilo Vidal Canchón.',
        image: `${SITE_URL}/seo/vida-politica.jpg`,
        noindex: true,
      };
    }
    const description =
      summarize(management.detail || '') ||
      `Gestión "${management.title}" registrada por ${SITE_NAME}${management.city ? ` en ${management.city}` : ''}.`;
    return {
      path: canonicalPath,
      title: `${management.title} | ${pageLabel}`,
      description,
      image: `${SITE_URL}/seo/vida-politica.jpg`,
      type: 'article',
    };
  }, [management, loading, canonicalPath, pageLabel]);

  useSeo(seoConfig);

  return (
    <div className="page-container section-pad space-y-12">
      <nav aria-label="Ruta de navegación" className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
        <Link to={backPath} className="text-link inline-flex">← {pageLabel}</Link>
        <Link to="/vida-politica" className="text-link inline-flex">Vida política</Link>
      </nav>

      {loading && (
        <div className="surface card-pad text-sm text-[var(--text-muted)]">
          Cargando la gestión…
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

      {!loading && !error && !management && (
        <section className="surface card-pad space-y-3">
          <h1 className="card-title">Gestión no encontrada</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Esta gestión no está publicada o fue retirada. Vuelve al listado para ver las gestiones disponibles.
          </p>
          <Link to={backPath} className="text-link inline-flex">← Volver a las gestiones</Link>
        </section>
      )}

      {!loading && !error && management && (
        <>
          <header className="border-b hairline pb-8 space-y-4">
            <p className="eyebrow">Gestión realizada</p>
            <h1 className="display-title">{management.title}</h1>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-muted)]">
              {management.category && <span className="text-[var(--accent-gold)]">{management.category}</span>}
              {management.category && (management.chronology || management.status) && <span aria-hidden="true">·</span>}
              {(management.chronology || management.status) && <span>{management.chronology || management.status}</span>}
              {management.city && <span>{management.city}</span>}
            </div>
            {management.source_url && !postPermalink && (
              <FacebookPostPreview url={management.source_url} fallbackText={management.detail} />
            )}
            {management.detail && <p className="lead whitespace-pre-line">{management.detail}</p>}
          </header>

          {postPermalink && <FacebookPostEmbed permalink={postPermalink} title={management.title} />}

          <ManagementDocumentation urls={management.documentation_urls} />

          <section aria-labelledby="qr-title" className="surface card-pad space-y-3">
            <p className="font-mono-tabular text-xs uppercase tracking-widest text-[var(--text-muted)]">Código QR</p>
            <h2 id="qr-title" className="font-editorial text-xl font-semibold text-[var(--text-ink)]">Comparte esta gestión</h2>
            <p className="text-sm text-[var(--text-muted)]">Escanea el código o usa los botones para enviar el enlace.</p>
            <div className="flex flex-wrap items-center gap-4">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=${encodeURIComponent(managementUrl)}`}
                alt={`Código QR de la gestión ${management.title}`}
                width={280}
                height={280}
                loading="lazy"
                className="rounded-lg border border-[var(--border-hairline)] bg-white p-2"
              />
              <div className="space-y-2 text-sm">
                <p className="font-semibold text-[var(--text-ink)]">URL de la gestión</p>
                <a
                  href={managementUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-link break-all"
                >
                  {managementUrl}
                </a>
              </div>
            </div>
            <ShareButtons title={management.title} url={managementUrl} />
          </section>

          {(scope === 'communal' || parts.length > 0 || partsError) && <section aria-labelledby="partes-title" className="space-y-4">
            <p className="font-mono-tabular text-xs uppercase tracking-widest text-[var(--text-muted)]">
              Partes y documentación
            </p>
            <h2 id="partes-title" className="font-editorial text-2xl font-semibold text-[var(--text-ink)]">
              Partes de esta gestión
            </h2>

            {partsLoading ? (
              <p className="py-5 text-sm text-[var(--text-muted)]">Cargando las partes desde Google Sheets…</p>
            ) : partsError ? (
              <p role="alert" className="py-5 text-sm text-[var(--status-error)]">{partsError}</p>
            ) : parts.length === 0 ? (
              <p className="surface card-pad text-sm text-[var(--text-muted)]">
                Esta gestión aún no tiene partes registradas.
              </p>
            ) : (
              <ol className="space-y-5">
                {parts.map((part, index) => (
                  <li key={part.id} className="surface card-pad space-y-3">
                    <div className="flex items-baseline gap-3">
                      <span className="font-mono-tabular text-sm text-[var(--accent-gold)]">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <h3 className="font-editorial text-xl font-semibold text-[var(--text-ink)]">
                        {part.title}
                      </h3>
                    </div>
                    {part.detail && <p className="text-sm sm:lead whitespace-pre-line">{part.detail}</p>}
                    {part.documentation_urls.length > 0 && (
                      <ul className="flex flex-wrap gap-2 pt-1">
                        {part.documentation_urls.map((url, urlIndex) => (
                          <li key={`${part.id}-doc-${urlIndex}`}>
                            <a
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-ink)] transition-colors hover:border-[var(--accent-gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)]"
                            >
                              Documento {urlIndex + 1} <span aria-hidden="true">↗</span>
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </section>}
        </>
      )}
    </div>
  );
}
