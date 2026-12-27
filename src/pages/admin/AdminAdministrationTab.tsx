import { Users, Shield } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';

interface TeamMember {
  role: string;
  title: string;
  description?: string;
  responsibilities?: string[];
}

interface Team {
  id: string;
  name: string;
  mission: string;
  members: TeamMember[];
}

export function AdminAdministrationTab() {
  const { authFetch, session } = useAuth();
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const res = await authFetch('/api/admin/equipos');
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'No se pudieron cargar los equipos.');
        if (active) setTeams(Array.isArray(data.teams) ? data.teams : []);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Error cargando equipos.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [authFetch]);

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[var(--text-ink)]">Administración</h1>
        <p className="text-sm text-[var(--text-muted)]">Equipos y miembros del proyecto.</p>
      </header>

      <section className="p-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] space-y-2">
        <div className="flex items-center gap-2 text-[var(--text-ink)]">
          <Shield className="w-4 h-4 text-[var(--brand-green)]" aria-hidden="true" />
          <h2 className="font-semibold">Cuenta activa</h2>
        </div>
        <p className="text-sm text-[var(--text-muted)]">Usuario: <span className="font-medium text-[var(--text-ink)]">{session.username || '-'}</span></p>
      </section>

      {loading && <p className="text-sm text-[var(--text-muted)]">Cargando equipos...</p>}
      {error && <p className="text-sm text-[var(--status-error)]">{error}</p>}

      {!loading && !error && teams.map((team) => (
        <section key={team.id} className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--border-hairline)]">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[var(--brand-green)]" aria-hidden="true" />
              <h2 className="text-lg font-semibold text-[var(--text-ink)]">{team.name}</h2>
              <span className="text-xs text-[var(--text-muted)]">({team.members.length} miembros)</span>
            </div>
            {team.mission && <p className="text-sm text-[var(--text-muted)] mt-1">{team.mission}</p>}
          </div>
          <div className="divide-y divide-[var(--border-hairline)]">
            {team.members.length === 0 ? (
              <p className="px-5 py-4 text-sm text-[var(--text-muted)]">Sin miembros registrados.</p>
            ) : team.members.map((m) => (
              <div key={`${team.id}-${m.role}-${m.title}`} className="px-5 py-3">
                <p className="text-sm font-medium text-[var(--text-ink)]">{m.title}</p>
                <p className="text-xs text-[var(--text-muted)] font-mono mt-0.5">{m.role}</p>
                {m.description && <p className="text-sm text-[var(--text-muted)] mt-1">{m.description}</p>}
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
