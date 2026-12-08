import { ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';

const NEXUS_SITE = 'https://nexuswebstudio.vercel.app/';

export function NexusWebStudioPage() {
  return (
    <article className="page-container section-pad space-y-6">
      <h1 className="display-title">Nexus Web Studio</h1>
      <div className="flex flex-wrap gap-3">
        <Link to="/servicios#contacto" className="btn btn-primary">Consultar un servicio web</Link>
        <a href={NEXUS_SITE} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
          Abrir sitio de Nexus <ExternalLink className="size-4" aria-hidden="true" />
        </a>
      </div>
      <iframe
        src={NEXUS_SITE}
        title="Nexus Web Studio"
        className="block h-[70vh] w-full rounded-xl border hairline bg-[var(--bg-surface)]"
        loading="lazy"
      />
    </article>
  );
}
