import { Check, Copy, MessageCircle, Share2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface ShareButtonsProps {
  /** Título del contenido que se comparte. */
  title: string;
  /** URL absoluta; si se omite se usa la de la página actual. */
  url?: string;
  /** Texto corto opcional que acompaña al enlace. */
  text?: string;
  className?: string;
}

const ACTION_CLASS =
  'inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-ink)] transition-colors hover:border-[var(--accent-gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)]';

/**
 * Comparte el contenido actual por WhatsApp o Facebook, o copia el enlace.
 * No depende de librerías externas ni de scripts de terceros.
 */
export function ShareButtons({ title, url, text, className = '' }: ShareButtonsProps) {
  const [shareUrl, setShareUrl] = useState(url ?? '');
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    setShareUrl(url ?? window.location.href);
  }, [url]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  if (!shareUrl) return null;

  const message = text ? `${text} ${shareUrl}` : `${title} ${shareUrl}`;
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(message)}`;
  const facebook = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // Navegadores sin permiso de portapapeles: selección temporal del texto.
      const field = document.createElement('textarea');
      field.value = shareUrl;
      field.setAttribute('readonly', '');
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.appendChild(field);
      field.select();
      document.execCommand('copy');
      document.body.removeChild(field);
    }
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2200);
  }

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`.trim()}>
      <span className="text-xs font-semibold uppercase tracking-widest text-[var(--text-muted)]">
        Compartir
      </span>
      <a
        href={whatsapp}
        target="_blank"
        rel="noopener noreferrer"
        className={ACTION_CLASS}
        aria-label={`Compartir “${title}” por WhatsApp`}
      >
        <MessageCircle className="size-4" aria-hidden="true" />
        WhatsApp
      </a>
      <a
        href={facebook}
        target="_blank"
        rel="noopener noreferrer"
        className={ACTION_CLASS}
        aria-label={`Compartir “${title}” en Facebook`}
      >
        <Share2 className="size-4" aria-hidden="true" />
        Facebook
      </a>
      <button type="button" onClick={copyLink} className={ACTION_CLASS} aria-label={`Copiar el enlace de “${title}”`}>
        {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
        {copied ? 'Copiado' : 'Copiar enlace'}
      </button>
      <span aria-live="polite" className="sr-only">
        {copied ? 'Enlace copiado al portapapeles.' : ''}
      </span>
    </div>
  );
}
