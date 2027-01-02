import React, { useEffect, useState } from 'react';
import { resolveChristmasWindow } from '../../../shared/christmas';
import type { PoliticalRecord, SheetsStatusInfo, SiteSettings } from '../../../shared/types';
import { useAuth } from '../../context/AuthContext';
import { socialHandleSummary } from '../../lib/social-handles';

interface Props {
  records: PoliticalRecord[];
  sheetsStatus: SheetsStatusInfo | null;
  settings: SiteSettings;
  onSettingsSaved: (next: SiteSettings) => Promise<void>;
}

const DEFAULT_SOCIAL_LINKS = [
  'Facebook',
  'Instagram',
  'X',
  'TikTok',
  'Threads',
  'YouTube',
  'WhatsApp',
].map((network) => ({
  id: `social-${network.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
  network,
  label: 'Perfil oficial',
  url: '',
  enabled: false,
}));

function withDefaultSocialLinks(links: SiteSettings['socialLinks']): SiteSettings['socialLinks'] {
  const defaults = DEFAULT_SOCIAL_LINKS.map((item) => {
    const saved = links.find((link) => link.network.toLowerCase() === item.network.toLowerCase());
    return saved ? { ...item, ...saved, enabled: Boolean(saved.url.trim()) } : item;
  });
  const custom = links.filter(
    (link) => !link.network.toLowerCase().includes('messenger') &&
      !DEFAULT_SOCIAL_LINKS.some((item) => item.network.toLowerCase() === link.network.toLowerCase())
  ).map((link) => ({ ...link, enabled: Boolean(link.url.trim()) }));
  return [...defaults, ...custom];
}

export function AdminOverviewTab({ records, sheetsStatus, settings, onSettingsSaved }: Props) {
  const { authFetch } = useAuth();
  const [form, setForm] = useState<SiteSettings>(() => ({
    ...settings,
    socialLinks: withDefaultSocialLinks(settings.socialLinks),
    christmas: resolveChristmasWindow(settings.christmas),
  }));
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setForm({
      ...settings,
      socialLinks: withDefaultSocialLinks(settings.socialLinks),
      christmas: resolveChristmasWindow(settings.christmas),
    });
  }, [settings]);

  const publicCount = records.filter((r) => r.visibility === 'publica').length;
  const socialSummary = socialHandleSummary(form.socialLinks);
  const privateCount = records.filter((r) => r.visibility === 'privada').length;
  const pendingCount = records.filter((r) =>
    r.status.toLowerCase().includes('pendiente')
  ).length;

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await authFetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        const firstErr = data.fields ? Object.values(data.fields)[0] : data.error;
        setFeedback({ type: 'error', text: String(firstErr || 'No se pudo guardar.') });
        return;
      }
      await onSettingsSaved(data.settings as SiteSettings);
      setFeedback({
        type: data.sheetsWarning ? 'error' : 'success',
        text: data.sheetsWarning
          ? `La configuración quedó guardada localmente, pero Google Sheets no se actualizó: ${String(data.sheetsWarning)}`
          : 'Configuración guardada: redes sincronizadas con Google Sheets y fechas navideñas actualizadas.',
      });
    } catch {
      setFeedback({ type: 'error', text: 'Error de red al guardar la configuración.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[var(--text-ink)]">
          Inicio / Panel administrativo
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          Resumen real de registros publicados y configuración editable del sitio público.
        </p>
      </header>

      {/* Metrics grid (real counts only, tabular numerals) */}
      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
          <dt className="text-xs text-[var(--text-muted)]">Registros públicos</dt>
          <dd className="font-mono-tabular text-2xl font-semibold text-[var(--text-ink)] mt-1">
            {publicCount}
          </dd>
        </div>
        <div className="p-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
          <dt className="text-xs text-[var(--text-muted)]">Registros privados</dt>
          <dd className="font-mono-tabular text-2xl font-semibold text-[var(--text-ink)] mt-1">
            {privateCount}
          </dd>
        </div>
        <div className="p-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
          <dt className="text-xs text-[var(--text-muted)]">Pendientes de confirmar</dt>
          <dd className="font-mono-tabular text-2xl font-semibold text-[var(--accent-gold)] mt-1">
            {pendingCount}
          </dd>
        </div>
        <div className="p-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
          <dt className="text-xs text-[var(--text-muted)]">Origen de datos</dt>
          <dd className="text-sm font-semibold text-[var(--text-ink)] mt-2">
            {sheetsStatus?.source === 'google-sheets' ? 'Google Sheets activo' : 'Almacenamiento local'}
          </dd>
        </div>
      </dl>

      {/* Editable settings form */}
      <form
        onSubmit={handleSaveSettings}
        className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 space-y-6"
      >
        <div className="border-b border-[var(--border-hairline)] pb-4">
          <h2 className="font-editorial text-2xl font-semibold text-[var(--text-ink)]">
            Configuración de proyectos, redes sociales y medios autorizados
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Los cambios se reflejan en Inicio, Vida académica, Proyectos y el pie de página.
          </p>
        </div>

        {feedback && (
          <div
            role="status"
            className={`p-3.5 rounded-lg border text-xs ${
              feedback.type === 'success'
                ? 'border-[var(--status-success)] text-[var(--status-success)]'
                : 'border-[var(--status-error)] text-[var(--status-error)]'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="space-y-3 border-t border-[var(--border-hairline)] pt-5">
          <h3 className="text-sm font-semibold text-[var(--text-ink)]">
            Enlaces editables a redes sociales
          </h3>
          {socialSummary.differ && (
            <p role="status" className="text-sm text-[var(--text-muted)]">
              Los enlaces contienen distintos nombres de usuario. Revisa cada perfil antes de guardar.
            </p>
          )}
          <p className="text-xs text-[var(--text-muted)]">
            La comparación usa los nombres visibles en las URL y no comprueba la titularidad de las cuentas.
          </p>
          <div className="space-y-3">
            {form.socialLinks.map((link, idx) => (
              <div
                key={link.id}
                className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center p-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
              >
                <div className="md:col-span-3 flex items-center">
                  <span className="text-xs font-semibold text-[var(--text-ink)]">
                    {link.network}
                  </span>
                </div>
                <div className="md:col-span-9">
                  <label htmlFor={`social-url-${link.id}`} className="sr-only">
                    URL de {link.network}
                  </label>
                  <input
                    id={`social-url-${link.id}`}
                    type="url"
                    value={link.url}
                    onChange={(e) => {
                      const next = form.socialLinks.slice();
                      next[idx] = { ...link, url: e.target.value, enabled: Boolean(e.target.value.trim()) };
                      setForm({ ...form, socialLinks: next });
                    }}
                    placeholder={link.network === 'WhatsApp' ? 'https://wa.me/573...' : 'https://...'}
                    className="w-full px-3 py-1.5 text-xs font-mono-tabular rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-ink)]"
                  />
                  {link.enabled && link.network !== 'WhatsApp' && (
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      {socialSummary.profiles.find((profile) => profile.network === link.network)?.handle
                        ? `Usuario en el enlace: @${socialSummary.profiles.find((profile) => profile.network === link.network)?.handle}`
                        : 'No se puede identificar el usuario desde este enlace.'}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3 border-t border-[var(--border-hairline)] pt-5">
          <h3 className="text-sm font-semibold text-[var(--text-ink)]">
            Fotografía autorizada
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="auth-photo-url" className="block text-xs font-medium text-[var(--text-ink)]">
                URL de fotografía autorizada (opcional)
              </label>
              <input
                id="auth-photo-url"
                type="text"
                value={form.authorizedPhotoUrl}
                onChange={(e) => setForm({ ...form, authorizedPhotoUrl: e.target.value })}
                placeholder="https://… o /profile-photo.png"
                className="w-full px-3 py-2 text-xs rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-ink)]"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="auth-photo-caption" className="block text-xs font-medium text-[var(--text-ink)]">
                Pie de imagen o leyenda
              </label>
              <input
                id="auth-photo-caption"
                type="text"
                value={form.authorizedPhotoCaption}
                onChange={(e) => setForm({ ...form, authorizedPhotoCaption: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-ink)]"
              />
            </div>
          </div>

        </div>

        <div className="space-y-3 border-t border-[var(--border-hairline)] pt-5">
          <h3 className="text-sm font-semibold text-[var(--text-ink)]">
            Animación navideña
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            Activa la nieve y la guirnalda del sitio dentro de este periodo. Las fechas se guardan en la configuración del sitio.
          </p>
          <label className="flex items-center gap-2 text-xs text-[var(--text-ink)]">
            <input
              id="christmas-enabled"
              type="checkbox"
              checked={form.christmas.enabled}
              onChange={(e) =>
                setForm({
                  ...form,
                  christmas: { ...form.christmas, enabled: e.target.checked },
                })
              }
              className="size-4 accent-[var(--brand-primary)]"
            />
            Mostrar animación navideña
          </label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="christmas-start" className="block text-xs font-medium text-[var(--text-ink)]">
                Fecha de inicio
              </label>
              <input
                id="christmas-start"
                type="date"
                value={form.christmas.start}
                onChange={(e) =>
                  setForm({
                    ...form,
                    christmas: { ...form.christmas, start: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-xs font-mono-tabular rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-ink)]"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="christmas-end" className="block text-xs font-medium text-[var(--text-ink)]">
                Fecha final (incluida)
              </label>
              <input
                id="christmas-end"
                type="date"
                value={form.christmas.end}
                onChange={(e) =>
                  setForm({
                    ...form,
                    christmas: { ...form.christmas, end: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-xs font-mono-tabular rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-ink)]"
              />
            </div>
          </div>
          <p className="text-[0.7rem] text-[var(--text-muted)]">
            Si la fecha final es anterior a la inicial, el periodo se repite cada año (por ejemplo, 25 de noviembre a 6 de enero).
          </p>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-md text-sm font-semibold bg-[var(--brand-green)] text-[var(--brand-primary-ink)] hover:bg-[var(--brand-green-hover)] disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Guardando...' : 'Guardar configuración'}
          </button>
        </div>
      </form>
    </div>
  );
}
