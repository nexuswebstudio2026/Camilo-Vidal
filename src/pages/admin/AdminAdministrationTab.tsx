import { Gavel, Shield, Users, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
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

interface ProposalVote {
  role: string;
  title: string;
  vote: 'A_FAVOR' | 'EN_CONTRA' | 'ABSTENCION';
  reason: string;
}

interface Proposal {
  id: string;
  createdAt: string;
  prompt: string;
  status: 'PENDIENTE' | 'APROBADA' | 'RECHAZADA';
  votes: ProposalVote[];
  tally: { favor: number; contra: number; abstencion: number; total: number };
  decisionNote: string;
}

function statusColor(status: Proposal['status']) {
  if (status === 'APROBADA') return 'text-green-700 bg-green-50 border-green-200';
  if (status === 'RECHAZADA') return 'text-red-700 bg-red-50 border-red-200';
  return 'text-amber-700 bg-amber-50 border-amber-200';
}

function voteLabel(v: ProposalVote['vote']) {
  if (v === 'A_FAVOR') return 'A favor';
  if (v === 'EN_CONTRA') return 'En contra';
  return 'Abstención';
}

export function AdminAdministrationTab() {
  const { authFetch, session } = useAuth();
  const [teams, setTeams] = useState<Team[]>([]);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [creating, setCreating] = useState(false);
  const [votingId, setVotingId] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState('');
  const [selectedRole, setSelectedRole] = useState<string>('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [teamsRes, propRes] = await Promise.all([
        authFetch('/api/admin/equipos'),
        authFetch('/api/admin/junta/proposals'),
      ]);
      const teamsData = await teamsRes.json();
      const propData = await propRes.json();
      if (!teamsRes.ok) throw new Error(teamsData.error || 'No se pudieron cargar los equipos.');
      setTeams(Array.isArray(teamsData.teams) ? teamsData.teams : []);
      setProposals(Array.isArray(propData.proposals) ? propData.proposals : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error cargando datos.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const junta = useMemo(() => teams.find((t) => t.id === 'junta-directiva' || t.name.toLowerCase().includes('junta')), [teams]);
  const otherTeams = useMemo(() => teams.filter((t) => t !== junta), [teams, junta]);

  const roleToTeamId: Record<string, string> = {
    gerencia_campana: 'campana-politica',
    comunal: 'comunal',
    juridico: 'juridico',
    desarrollo_web: 'desarrollo-web',
    comunicaciones: 'comunicaciones',
    esoterico: 'esoterico',
    tesorero: 'financiero-contable',
    secretario: 'secretaria',
  };
  const selectedMember = (junta?.members || []).find((m) => m.role === selectedRole) || null;
  const selectedTeam = selectedMember ? teams.find((tt) => tt.id === (roleToTeamId[selectedMember.role] || '')) || null : null;

  const createProposal = async () => {
    const clean = prompt.trim();
    if (!clean) return;
    setCreating(true);
    setActionMsg('');
    try {
      const res = await authFetch('/api/admin/junta/proposals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: clean }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo crear la propuesta.');
      setPrompt('');
      setModalOpen(false);
      setActionMsg('Propuesta guardada. Usa "Analizar y votar" para que la Junta la evalúe.');
      await load();
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : 'Error creando propuesta.');
    } finally {
      setCreating(false);
    }
  };

  const voteProposal = async (id: string) => {
    setVotingId(id);
    setActionMsg('');
    try {
      const res = await authFetch(`/api/admin/junta/proposals/${encodeURIComponent(id)}/vote`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo votar la propuesta.');
      setActionMsg(`Resultado: ${data.proposal?.status || 'listo'}.`);
      await load();
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : 'Error al votar la propuesta.');
    } finally {
      setVotingId(null);
    }
  };

  const members = junta?.members || [];
  const radius = 42; // percent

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

      {!loading && !error && junta && (
        <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--border-hairline)]">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[var(--brand-green)]" aria-hidden="true" />
              <h2 className="text-lg font-semibold text-[var(--text-ink)]">{junta.name}</h2>
              <span className="text-xs text-[var(--text-muted)]">({members.length} miembros)</span>
            </div>
            {junta.mission && <p className="text-sm text-[var(--text-muted)] mt-1">{junta.mission}</p>}
          </div>

          <div className="p-5 grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-6 items-start">
            <div>
              <p className="text-sm font-medium text-[var(--text-ink)] mb-3">Sala de juntas</p>
              <div className="relative mx-auto aspect-square w-full max-w-[520px] rounded-full bg-[radial-gradient(circle_at_center,rgba(24,99,58,0.10),rgba(24,99,58,0.02)_45%,transparent_70%)] border border-[var(--border-hairline)]">
                {/* table */}
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[38%] aspect-square rounded-full bg-[var(--bg-surface)] border-2 border-[var(--brand-green)]/40 shadow-sm flex flex-col items-center justify-center text-center p-4 hover:scale-[1.02] transition-transform cursor-pointer"
                  title="Clic para crear propuesta"
                  aria-label="Abrir propuesta para aprobación"
                >
                  <span className="absolute inset-2 rounded-full border border-[var(--brand-green)]/15 animate-ping" style={{ animationDuration: '2.8s' }} />
                  <Gavel className="w-6 h-6 text-[var(--brand-green)] relative" aria-hidden="true" />
                  <span className="text-xs sm:text-sm font-semibold text-[var(--text-ink)] mt-2 relative">Mesa de Junta</span>
                  <span className="text-[10px] sm:text-xs text-[var(--text-muted)] mt-1 relative">Clic para proponer</span>
                </button>

                {/* members */}
                {members.map((m, i) => {
                  const angle = (i / Math.max(members.length, 1)) * Math.PI * 2 - Math.PI / 2;
                  const left = 50 + radius * Math.cos(angle);
                  const top = 50 + radius * Math.sin(angle);
                  const selected = selectedRole === m.role;
                  return (
                    <button
                      type="button"
                      key={`${m.role}-${i}`}
                      onClick={() => setSelectedRole((prev) => (prev === m.role ? '' : m.role))}
                      className="absolute -translate-x-1/2 -translate-y-1/2 w-[96px] sm:w-[110px] text-center cursor-pointer"
                      style={{ left: `${left}%`, top: `${top}%` }}
                      title={`Ver equipo de ${m.title || m.role}`}
                    >
                      <div className={`mx-auto w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[var(--bg-elevated)] border flex items-center justify-center shadow-sm animate-pulse ${selected ? "border-[var(--brand-green)] ring-2 ring-[var(--brand-green)]/20" : "border-[var(--brand-green)]/30"}`} style={{ animationDuration: `${2.2 + (i % 4) * 0.35}s` }}>
                        <span className="text-[10px] sm:text-xs font-bold text-[var(--brand-green)]">{(m.title || m.role).split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase()}</span>
                      </div>
                      <p className={`mt-1 text-[10px] sm:text-[11px] leading-tight font-medium line-clamp-2 ${selected ? "text-[var(--brand-green)]" : "text-[var(--text-ink)]"}`}>{m.title || m.role}</p>
                      <p className="text-[9px] sm:text-[10px] text-[var(--text-muted)] line-clamp-1">{m.role}</p>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-3 text-center">Haz clic en la mesa para registrar una propuesta y enviarla a votación.</p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-[var(--text-ink)]">Propuestas</p>
                <button type="button" onClick={() => setModalOpen(true)} className="text-xs px-3 py-1.5 rounded-md border border-[var(--brand-green)]/30 text-[var(--brand-green)] hover:bg-[var(--brand-green-soft)] cursor-pointer">Nueva propuesta</button>
              </div>
              {actionMsg && <p className="text-xs text-[var(--text-muted)]">{actionMsg}</p>}
              {proposals.length === 0 ? (
                <p className="text-sm text-[var(--text-muted)]">No hay propuestas aún.</p>
              ) : (
                <div className="space-y-3 max-h-[520px] overflow-auto pr-1">
                  {proposals.map((p) => (
                    <div key={p.id} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs text-[var(--text-muted)]">{new Date(p.createdAt).toLocaleString('es-CO')}</p>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold ${statusColor(p.status)}`}>{p.status}</span>
                      </div>
                      <p className="text-sm text-[var(--text-ink)] whitespace-pre-wrap">{p.prompt}</p>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
                        <span>A favor: {p.tally?.favor ?? 0}</span>
                        <span>En contra: {p.tally?.contra ?? 0}</span>
                        <span>Abstención: {p.tally?.abstencion ?? 0}</span>
                      </div>
                      {p.decisionNote && <p className="text-xs text-[var(--text-muted)]">{p.decisionNote}</p>}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void voteProposal(p.id)}
                          disabled={votingId === p.id}
                          className="text-xs px-3 py-1.5 rounded-md bg-[var(--brand-green)] text-white disabled:opacity-60 cursor-pointer"
                        >
                          {votingId === p.id ? 'Analizando...' : p.votes?.length ? 'Volver a votar' : 'Analizar y votar'}
                        </button>
                        <span className="text-[10px] text-[var(--text-muted)]">Guarda y evalúa según instrucción.</span>
                      </div>
                      {p.votes?.length > 0 && (
                        <details className="text-xs">
                          <summary className="cursor-pointer text-[var(--text-muted)]">Ver votos ({p.votes.length})</summary>
                          <div className="mt-2 space-y-1">
                            {p.votes.map((v, idx) => (
                              <div key={`${p.id}-${v.role}-${idx}`} className="border-t border-[var(--border-hairline)] pt-1">
                                <p className="font-medium text-[var(--text-ink)]">{v.title}: <span className={v.vote === 'A_FAVOR' ? 'text-green-700' : v.vote === 'EN_CONTRA' ? 'text-red-700' : 'text-amber-700'}>{voteLabel(v.vote)}</span></p>
                                <p className="text-[var(--text-muted)]">{v.reason}</p>
                              </div>
                            ))}
                          </div>
                        </details>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {selectedMember && (
            <div className="px-5 pb-5">
              <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
                <div className="px-4 py-3 border-b border-[var(--border-hairline)]">
                  <p className="text-sm font-semibold text-[var(--text-ink)]">{selectedMember.title}</p>
                  <p className="text-xs text-[var(--text-muted)]">{selectedMember.role}{selectedTeam ? ` ? Equipo: ${selectedTeam.name}` : ''}</p>
                </div>
                {selectedTeam ? (
                  selectedTeam.members.length === 0 ? (
                    <p className="px-4 py-3 text-sm text-[var(--text-muted)]">Este equipo no tiene miembros registrados.</p>
                  ) : (
                    <div className="divide-y divide-[var(--border-hairline)]">
                      {selectedTeam.members.map((m, idx) => (
                        <div key={`${selectedTeam.id}-${m.role}-${idx}`} className="px-4 py-3">
                          <p className="text-sm font-medium text-[var(--text-ink)]">{m.title}</p>
                          <p className="text-xs text-[var(--text-muted)] font-mono mt-0.5">{m.role}</p>
                          {m.description && <p className="text-sm text-[var(--text-muted)] mt-1">{m.description}</p>}
                        </div>
                      ))}
                    </div>
                  )
                ) : (
                  <p className="px-4 py-3 text-sm text-[var(--text-muted)]">No se encontr? un equipo asociado a este miembro.</p>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {!loading && !error && otherTeams.map((team) => (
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

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Nueva propuesta">
          <div className="w-full max-w-lg rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] shadow-xl">
            <div className="px-4 py-3 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2">
              <div>
                <p className="font-semibold text-[var(--text-ink)]">Propuesta para aprobación</p>
                <p className="text-xs text-[var(--text-muted)]">Se guardará con instrucción para análisis y votación.</p>
              </div>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 rounded hover:bg-[var(--bg-surface)] cursor-pointer" aria-label="Cerrar"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-4 space-y-3">
              <label className="block text-sm text-[var(--text-ink)]">
                Instrucción / propuesta
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  rows={6}
                  className="mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-ink)] outline-none focus:border-[var(--brand-green)]"
                  placeholder="Describe la propuesta que la Junta Directiva debe analizar y votar..."
                />
              </label>
              <div className="flex items-center justify-end gap-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-3 py-2 text-sm rounded-md border border-[var(--border-hairline)] cursor-pointer">Cancelar</button>
                <button type="button" onClick={() => void createProposal()} disabled={creating || !prompt.trim()} className="px-3 py-2 text-sm rounded-md bg-[var(--brand-green)] text-white disabled:opacity-60 cursor-pointer">
                  {creating ? 'Guardando...' : 'Guardar propuesta'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
