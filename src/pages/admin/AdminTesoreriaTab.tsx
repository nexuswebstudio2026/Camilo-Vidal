import { ShieldCheck, Users, Wallet } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';

interface TesoreriaMember {
  role: string;
  title: string;
  responsibilities: string[];
}

interface TesoreriaTeam {
  team: string;
  leaderRole: string;
  leaderTitle: string;
  rules: string[];
  members: TesoreriaMember[];
}

export function AdminTesoreriaTab() {
  const { authFetch } = useAuth();
  const [team, setTeam] = useState<TesoreriaTeam | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedRole, setSelectedRole] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const res = await authFetch('/api/admin/tesoreria/members');
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'No se pudo cargar el equipo de tesorería.');
        if (!active) return;
        const nextTeam = data as TesoreriaTeam;
        setTeam(nextTeam);
        setSelectedRole((prev) => prev || nextTeam.members[0]?.role || '');
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Error cargando el equipo de tesorería.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [authFetch]);

  const selected = useMemo(
    () => team?.members.find((member) => member.role === selectedRole) || null,
    [team, selectedRole],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-editorial text-2xl font-semibold text-[var(--text-ink)]">Tesorería</h2>
          <p className="text-sm text-[var(--text-muted)]">
            Equipo financiero, contable y de inversiones. Selecciona un miembro para ver su rol y responsabilidades.
          </p>
        </div>
        {team && (
          <div className="text-xs text-[var(--text-muted)] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2">
            <span className="font-medium text-[var(--text-ink)]">{team.members.length}</span> miembros
          </div>
        )}
      </div>

      {loading && <p className="text-sm text-[var(--text-muted)]">Cargando equipo de tesorería...</p>}
      {error && <p className="text-sm text-[var(--status-error)]">{error}</p>}

      {!loading && !error && team && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 rounded-md bg-[var(--brand-green-soft)] p-2 text-[var(--brand-green)]">
                <Wallet className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-semibold tracking-wide uppercase text-[var(--text-muted)]">Liderazgo</p>
                <p className="text-sm font-semibold text-[var(--text-ink)]">{team.leaderTitle || 'Tesorera'}</p>
                <p className="text-xs text-[var(--text-muted)]">
                  Rol: <span className="font-mono">{team.leaderRole || 'tesorero'}</span>. Todo el equipo reporta a la Tesorería.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <aside className="lg:col-span-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] overflow-hidden">
              <div className="px-4 py-3 border-b border-[var(--border-hairline)] flex items-center gap-2">
                <Users className="w-4 h-4 text-[var(--brand-green)]" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-[var(--text-ink)]">Miembros ({team.members.length})</h3>
              </div>
              <ul className="max-h-[520px] overflow-auto p-2 space-y-1">
                {team.members.map((member) => {
                  const active = member.role === selectedRole;
                  return (
                    <li key={member.role}>
                      <button
                        type="button"
                        onClick={() => setSelectedRole(member.role)}
                        className={`w-full text-left px-3 py-2.5 rounded-md border transition-colors ${
                          active
                            ? 'bg-[var(--brand-green-soft)] border-[var(--brand-green)]/20 text-[var(--text-ink)]'
                            : 'bg-transparent border-transparent hover:bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                        }`}
                      >
                        <div className="text-sm font-medium leading-snug">{member.title}</div>
                        <div className="text-[11px] mt-0.5 opacity-80 font-mono">{member.role}</div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </aside>

            <section className="lg:col-span-8 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] min-h-[320px]">
              <div className="px-4 py-3 border-b border-[var(--border-hairline)]">
                {selected ? (
                  <div className="space-y-1">
                    <p className="text-xs font-semibold tracking-wide uppercase text-[var(--text-muted)]">Miembro seleccionado</p>
                    <h3 className="text-base font-semibold text-[var(--text-ink)]">{selected.title}</h3>
                    <p className="text-xs text-[var(--text-muted)] font-mono">{selected.role}</p>
                  </div>
                ) : (
                  <p className="text-sm text-[var(--text-muted)]">Selecciona un miembro para ver el detalle.</p>
                )}
              </div>

              <div className="p-4 sm:p-5 space-y-5">
                {selected ? (
                  <div>
                    <h4 className="text-sm font-semibold text-[var(--text-ink)] mb-3">Responsabilidades</h4>
                    {selected.responsibilities.length > 0 ? (
                      <ul className="space-y-2">
                        {selected.responsibilities.map((item, index) => (
                          <li key={`${selected.role}-${index}`} className="flex gap-2 text-sm text-[var(--text-muted)]">
                            <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[var(--brand-green)] shrink-0" aria-hidden="true" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-[var(--text-muted)]">No hay responsabilidades registradas para este miembro.</p>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-[var(--text-muted)]">No hay un miembro seleccionado.</p>
                )}

                {team.rules.length > 0 && (
                  <div className="border-t border-[var(--border-hairline)] pt-4">
                    <div className="flex items-center gap-2 mb-3">
                      <ShieldCheck className="w-4 h-4 text-[var(--brand-green)]" aria-hidden="true" />
                      <h4 className="text-sm font-semibold text-[var(--text-ink)]">Reglas del equipo</h4>
                    </div>
                    <ul className="space-y-2">
                      {team.rules.map((rule, index) => (
                        <li key={`rule-${index}`} className="text-sm text-[var(--text-muted)] flex gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[var(--accent-gold)] shrink-0" aria-hidden="true" />
                          <span>{rule}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
