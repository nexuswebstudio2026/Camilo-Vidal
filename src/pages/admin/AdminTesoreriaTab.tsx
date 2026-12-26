import { ShieldCheck, Users, Wallet, Save } from 'lucide-react';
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

type CrudPerms = { canCreate: boolean; canRead: boolean; canUpdate: boolean; canDelete: boolean };
type PermsMap = Record<string, CrudPerms>;
type UserAccess = { role: string; displayName: string; enabled: boolean; hasPassword: boolean };

const DEFAULT_PERMS: CrudPerms = { canCreate: true, canRead: true, canUpdate: true, canDelete: true };

function normalizePerms(perms: Partial<CrudPerms> | undefined): CrudPerms {
  return {
    canCreate: perms?.canCreate ?? true,
    canRead: perms?.canRead ?? true,
    canUpdate: perms?.canUpdate ?? true,
    canDelete: perms?.canDelete ?? true,
  };
}

export function AdminTesoreriaTab() {
  const { authFetch } = useAuth();
  const [team, setTeam] = useState<TesoreriaTeam | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedRole, setSelectedRole] = useState('');
  const [perms, setPerms] = useState<PermsMap>({});
  const [permsSaving, setPermsSaving] = useState(false);
  const [permsMsg, setPermsMsg] = useState('');
  const [users, setUsers] = useState<Record<string, UserAccess>>({});
  const [accessPassword, setAccessPassword] = useState('');
  const [accessSaving, setAccessSaving] = useState(false);
  const [accessMsg, setAccessMsg] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const [teamRes, permsRes, usersRes] = await Promise.all([
          authFetch('/api/admin/tesoreria/members'),
          authFetch('/api/admin/tesoreria/permissions'),
          authFetch('/api/admin/tesoreria/users'),
        ]);
        const teamData = await teamRes.json();
        if (!teamRes.ok) throw new Error(teamData.error || 'No se pudo cargar el equipo de tesorería.');
        const permsData = permsRes.ok ? await permsRes.json() : { members: {} };
        const usersData = usersRes.ok ? await usersRes.json() : { members: [] };
        if (!active) return;
        const nextTeam = teamData as TesoreriaTeam;
        const rawPerms = ((permsData || {}).members || {}) as Record<string, Partial<CrudPerms>>;
        const merged: PermsMap = {};
        for (const m of nextTeam.members) {
          merged[m.role] = normalizePerms(rawPerms[m.role] ?? DEFAULT_PERMS);
        }
        const userMap: Record<string, UserAccess> = {};
        for (const u of ((usersData.members || []) as UserAccess[])) userMap[u.role] = u;
        setTeam(nextTeam);
        setPerms(merged);
        setUsers(userMap);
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
    () => team?.members.find((member) => member.role === selectedRole) ?? null,
    [team, selectedRole],
  );

  function setPerm(role: string, key: keyof CrudPerms, value: boolean) {
    setPerms((prev) => ({ ...prev, [role]: { ...(prev[role] || DEFAULT_PERMS), [key]: value } }));
    setPermsMsg('');
  }

  async function savePerms() {
    setPermsSaving(true);
    setPermsMsg('');
    try {
      const res = await authFetch('/api/admin/tesoreria/permissions', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ members: perms }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudieron guardar los permisos.');
      setPermsMsg('Permisos guardados.');
    } catch (err) {
      setPermsMsg(err instanceof Error ? err.message : 'Error al guardar permisos.');
    } finally {
      setPermsSaving(false);
    }
  }

  async function saveAccess(role: string, enabled: boolean, password?: string) {
    setAccessSaving(true);
    setAccessMsg('');
    try {
      const res = await authFetch('/api/admin/tesoreria/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role, enabled, password: password || undefined, displayName: team?.members.find((m) => m.role === role)?.title || role }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo guardar el acceso.');
      const userMap: Record<string, UserAccess> = {};
      for (const u of ((data.members || []) as UserAccess[])) userMap[u.role] = u;
      setUsers(userMap);
      setAccessPassword('');
      setAccessMsg('Acceso actualizado.');
    } catch (err) {
      setAccessMsg(err instanceof Error ? err.message : 'Error al guardar acceso.');
    } finally {
      setAccessSaving(false);
    }
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-md bg-[var(--brand-green-soft)] flex items-center justify-center text-[var(--brand-green)] border border-[var(--brand-green)]/20">
          <Wallet className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-xl font-semibold text-[var(--text-ink)] tracking-tight">Tesorería</h2>
          <p className="text-sm text-[var(--text-muted)]">Equipo financiero, contable y de inversión.</p>
        </div>
      </div>

      {loading && <p className="text-sm text-[var(--text-muted)]">Cargando equipo...</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}

      {!loading && !error && team && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 sm:p-5">
            <p className="text-xs font-semibold tracking-wide uppercase text-[var(--text-muted)] mb-1">Equipo</p>
            <h3 className="text-base font-semibold text-[var(--text-ink)]">{team.team}</h3>
            {team.leaderTitle && (
              <p className="text-sm text-[var(--text-muted)] mt-2">
                <span className="font-medium text-[var(--text-ink)]">Liderazgo:</span> {team.leaderTitle}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-[var(--text-ink)]">Permisos por miembro (CRUD)</h3>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">El gerente especifica qué puede hacer cada miembro del equipo de Tesorería/Contable/Financiero e Inversión.</p>
              </div>
              <button type="button" onClick={savePerms} disabled={permsSaving} className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[var(--brand-green)] text-white text-sm font-medium hover:opacity-90 disabled:opacity-60">
                <Save className="w-4 h-4" /> {permsSaving ? 'Guardando...' : 'Guardar permisos'}
              </button>
            </div>
            {permsMsg && <p className={`px-4 pt-3 text-sm ${permsMsg.includes('guardados') ? 'text-[var(--brand-green)]' : 'text-red-600'}`}>{permsMsg}</p>}
            <div className="overflow-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-[var(--bg-canvas)] text-[var(--text-muted)]">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium">Miembro</th>
                    <th className="text-center px-3 py-3 font-medium">Crear</th>
                    <th className="text-center px-3 py-3 font-medium">Leer</th>
                    <th className="text-center px-3 py-3 font-medium">Actualizar</th>
                    <th className="text-center px-3 py-3 font-medium">Eliminar</th>
                  </tr>
                </thead>
                <tbody>
                  {team.members.map((m) => {
                    const p = perms[m.role] || DEFAULT_PERMS;
                    return (
                      <tr key={m.role} className="border-t border-[var(--border-hairline)]">
                        <td className="px-4 py-3">
                          <div className="font-medium text-[var(--text-ink)]">{m.title}</div>
                          <div className="text-[11px] text-[var(--text-muted)] font-mono">{m.role}</div>
                        </td>
                        {(['canCreate', 'canRead', 'canUpdate', 'canDelete'] as const).map((k) => (
                          <td key={k} className="px-3 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={p[k]}
                              onChange={(e) => setPerm(m.role, k, e.target.checked)}
                              className="h-4 w-4 rounded border-[var(--border-hairline)] accent-[var(--brand-green)]"
                              aria-label={`${k} ${m.title}`}
                            />
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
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

                {selected && (
                  <div className="border-t border-[var(--border-hairline)] pt-4 space-y-3">
                    <h4 className="text-sm font-semibold text-[var(--text-ink)]">Acceso al panel</h4>
                    <p className="text-xs text-[var(--text-muted)]">Habilita el acceso de este miembro a <span className="font-mono">/tesoreria</span> y asigna una contraseña.</p>
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="inline-flex items-center gap-2 text-sm text-[var(--text-ink)]">
                        <input
                          type="checkbox"
                          checked={users[selected.role]?.enabled ?? false}
                          onChange={(e) => void saveAccess(selected.role, e.target.checked)}
                          className="h-4 w-4 rounded border-[var(--border-hairline)] accent-[var(--brand-green)]"
                        />
                        Acceso habilitado
                      </label>
                      <span className="text-xs text-[var(--text-muted)]">{users[selected.role]?.hasPassword ? 'Contraseña configurada' : 'Sin contraseña'}</span>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="password"
                        value={accessPassword}
                        onChange={(e) => setAccessPassword(e.target.value)}
                        placeholder="Nueva contraseña del miembro"
                        className="flex-1 px-3 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--text-ink)]"
                      />
                      <button
                        type="button"
                        disabled={accessSaving || !accessPassword}
                        onClick={() => void saveAccess(selected.role, users[selected.role]?.enabled ?? true, accessPassword)}
                        className="px-3 py-2 rounded-lg bg-[var(--brand-green)] text-white text-sm font-medium hover:opacity-90 disabled:opacity-60"
                      >
                        {accessSaving ? 'Guardando...' : 'Guardar acceso'}
                      </button>
                    </div>
                    {accessMsg && <p className={`text-sm ${accessMsg.includes('actualizado') ? 'text-[var(--brand-green)]' : 'text-red-600'}`}>{accessMsg}</p>}
                  </div>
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
