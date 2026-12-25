import { Landmark, Shield, User } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { AdminJuntaDirectivaTab } from './AdminJuntaDirectivaTab';

type AdminSection = 'general' | 'junta';

export function AdminAdministrationTab() {
  const { session } = useAuth();
  const [section, setSection] = useState<AdminSection>('general');

  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <div className="space-y-1">
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[var(--text-ink)]">
            Administración
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Gestión administrativa del proyecto y acceso a la Junta Directiva.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSection('general')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-sm font-medium border transition-colors ${
              section === 'general'
                ? 'bg-[var(--brand-green-soft)] border-[var(--brand-green)]/20 text-[var(--text-ink)]'
                : 'bg-[var(--bg-elevated)] border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-ink)]'
            }`}
          >
            <Shield className="w-4 h-4" aria-hidden="true" />
            General
          </button>
          <button
            type="button"
            onClick={() => setSection('junta')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-sm font-medium border transition-colors ${
              section === 'junta'
                ? 'bg-[var(--brand-green-soft)] border-[var(--brand-green)]/20 text-[var(--text-ink)]'
                : 'bg-[var(--bg-elevated)] border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-ink)]'
            }`}
          >
            <Landmark className="w-4 h-4" aria-hidden="true" />
            Junta Directiva
          </button>
        </div>
      </header>

      {section === 'general' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <section className="p-6 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] space-y-3">
              <div className="flex items-center gap-2 text-[var(--text-ink)]">
                <User className="w-4 h-4 text-[var(--brand-green)]" aria-hidden="true" />
                <h2 className="font-semibold">Cuenta activa</h2>
              </div>
              <dl className="space-y-2 text-sm">
                <div>
                  <dt className="text-[var(--text-muted)]">Usuario</dt>
                  <dd className="font-medium text-[var(--text-ink)]">{session.username || '—'}</dd>
                </div>
                <div>
                  <dt className="text-[var(--text-muted)]">Estado</dt>
                  <dd className="font-medium text-[var(--status-success)]">Sesión autenticada</dd>
                </div>
              </dl>
            </section>

            <section className="p-6 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] space-y-3">
              <div className="flex items-center gap-2 text-[var(--text-ink)]">
                <Shield className="w-4 h-4 text-[var(--brand-green)]" aria-hidden="true" />
                <h2 className="font-semibold">Seguridad</h2>
              </div>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                El acceso al panel está protegido por cookie HttpOnly y verificación de origen. Para cambiar credenciales, usa el flujo de recuperación local o la configuración del servidor según el entorno.
              </p>
            </section>
          </div>

          <section className="p-6 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] space-y-3">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div>
                <h2 className="font-semibold text-[var(--text-ink)]">Junta Directiva</h2>
                <p className="text-sm text-[var(--text-muted)] mt-1">
                  Consulta y conversa con los miembros vinculados de la Junta Directiva de Camilo Vidal.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSection('junta')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[var(--brand-green)] text-white text-sm font-medium hover:bg-[var(--brand-green-hover)]"
              >
                <Landmark className="w-4 h-4" aria-hidden="true" />
                Abrir Junta Directiva
              </button>
            </div>
          </section>
        </div>
      )}

      {section === 'junta' && <AdminJuntaDirectivaTab />}
    </div>
  );
}
