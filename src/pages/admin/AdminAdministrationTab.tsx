import { FileText, Gavel, Shield, Users, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';

interface JuntaMember { role: string; title: string; voting: boolean; profile: string | null; description: string; instructions: string; }
interface ProposalVote { role: string; title: string; vote: 'A_FAVOR' | 'EN_CONTRA' | 'ABSTENCION'; reason: string; }
type ProposalStatus = 'PENDIENTE' | 'APROBADA' | 'APROBADA_EJECUTADA' | 'RECHAZADA' | 'RECHAZADA_ARCHIVADA';
interface Proposal {
  id: string; createdAt: string; prompt: string; status: ProposalStatus;
  votes: ProposalVote[]; tally: { favor: number; contra: number; abstencion: number; total: number };
  decisionNote: string; actaUpdatedAt?: string;
}

function statusColor(status: ProposalStatus) {
  if (status === 'APROBADA' || status === 'APROBADA_EJECUTADA') return 'text-green-700 bg-green-50 border-green-200';
  if (status === 'RECHAZADA' || status === 'RECHAZADA_ARCHIVADA') return 'text-red-700 bg-red-50 border-red-200';
  return 'text-amber-700 bg-amber-50 border-amber-200';
}
function statusLabel(status: ProposalStatus) {
  if (status === 'APROBADA') return 'Aprobado';
  if (status === 'APROBADA_EJECUTADA') return 'Aprobado y ejecutado';
  if (status === 'RECHAZADA') return 'Rechazado';
  if (status === 'RECHAZADA_ARCHIVADA') return 'Rechazado y archivado';
  return 'Pendiente';
}
function voteLabel(v: ProposalVote['vote']) {
  if (v === 'A_FAVOR') return 'A favor';
  if (v === 'EN_CONTRA') return 'En contra';
  return 'Abstención';
}

export function AdminAdministrationTab() {
  const { authFetch, session } = useAuth();
  const [members, setMembers] = useState<JuntaMember[]>([]);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [creating, setCreating] = useState(false);
  const [votingId, setVotingId] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState('');
  const [view, setView] = useState<'sala' | 'actas'>('sala');
  const [selectedActaId, setSelectedActaId] = useState<string>('');
  const [statusSaving, setStatusSaving] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [juntaRes, propRes] = await Promise.all([
        authFetch('/api/admin/junta/members'),
        authFetch('/api/admin/junta/proposals'),
      ]);
      const juntaData = await juntaRes.json();
      const propData = await propRes.json();
      if (!juntaRes.ok) throw new Error(juntaData.error || 'No se pudieron cargar los miembros de la Junta Directiva.');
      setMembers(Array.isArray(juntaData.members) ? juntaData.members : []);
      setProposals(Array.isArray(propData.proposals) ? propData.proposals : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error cargando datos.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const actaProposals = useMemo(() => proposals.filter((p) => p.status !== 'PENDIENTE'), [proposals]);
  const selectedActa = actaProposals.find((p) => p.id === selectedActaId) || actaProposals[0] || null;

  const createProposal = async () => {
    const clean = prompt.trim();
    if (!clean) return;
    setCreating(true);
    setActionMsg('');
    try {
      const res = await authFetch('/api/admin/junta/proposals', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt: clean }) });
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
    setVotingId(id); setActionMsg('');
    try {
      const res = await authFetch(`/api/admin/junta/proposals/${encodeURIComponent(id)}/vote`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo votar la propuesta.');
      setActionMsg(`Resultado: ${statusLabel(data.proposal?.status || 'PENDIENTE')}.`);
      await load();
    } catch (err) { setActionMsg(err instanceof Error ? err.message : 'Error al votar la propuesta.'); }
    finally { setVotingId(null); }
  };

  const updateStatus = async (id: string, status: ProposalStatus) => {
    setStatusSaving(id + status); setActionMsg('');
    try {
      const res = await authFetch(`/api/admin/junta/proposals/${encodeURIComponent(id)}/status`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo actualizar el estado.');
      await load();
    } catch (err) { setActionMsg(err instanceof Error ? err.message : 'Error actualizando estado.'); }
    finally { setStatusSaving(null); }
  };

  const radius = 42;

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[var(--text-ink)]">Administración</h1>
        <p className="text-sm text-[var(--text-muted)]">Miembros de la Junta Directiva y propuestas.</p>
      </header>

      <section className="p-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] space-y-2">
        <div className="flex items-center gap-2 text-[var(--text-ink)]">
          <Shield className="w-4 h-4 text-[var(--brand-green)]" aria-hidden="true" />
          <h2 className="font-semibold">Cuenta activa</h2>
        </div>
        <p className="text-sm text-[var(--text-muted)]">Usuario: <span className="font-medium text-[var(--text-ink)]">{session.username || '-'}</span></p>
      </section>

      {loading && <p className="text-sm text-[var(--text-muted)]">Cargando Junta Directiva...</p>}
      {error && <p className="text-sm text-[var(--status-error)]">{error}</p>}

      {!loading && !error && (
        <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[var(--brand-green)]" aria-hidden="true" />
                <h2 className="text-lg font-semibold text-[var(--text-ink)]">Junta Directiva</h2>
                <span className="text-xs text-[var(--text-muted)]">({members.length} miembros)</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setView('sala')} className={`px-3 py-1.5 text-xs rounded-md border cursor-pointer ${view==='sala' ? 'bg-[var(--brand-green-soft)] border-[var(--brand-green)]/20 text-[var(--text-ink)] font-medium' : 'border-[var(--border-hairline)] text-[var(--text-muted)]'}`}>Sala y propuestas</button>
              <button type="button" onClick={() => setView('actas')} className={`px-3 py-1.5 text-xs rounded-md border cursor-pointer ${view==='actas' ? 'bg-[var(--brand-green-soft)] border-[var(--brand-green)]/20 text-[var(--text-ink)] font-medium' : 'border-[var(--border-hairline)] text-[var(--text-muted)]'}`}>Actas / aprobadas</button>
            </div>
          </div>

          {view === 'sala' && (
          <div className="p-5 grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-6 items-start">
            <div>
              <p className="text-sm font-medium text-[var(--text-ink)] mb-3">Sala de juntas</p>
              <div className="relative mx-auto aspect-square w-full max-w-[520px] rounded-full bg-[radial-gradient(circle_at_center,rgba(24,99,58,0.10),rgba(24,99,58,0.02)_45%,transparent_70%)] border border-[var(--border-hairline)]">
                <button type="button" onClick={() => setModalOpen(true)} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[38%] aspect-square rounded-full bg-[var(--bg-surface)] border-2 border-[var(--brand-green)]/40 shadow-sm flex flex-col items-center justify-center text-center p-4 hover:scale-[1.02] transition-transform cursor-pointer" title="Clic para crear propuesta" aria-label="Abrir propuesta para aprobación">
                  <span className="absolute inset-2 rounded-full border border-[var(--brand-green)]/15 animate-ping" style={{ animationDuration: '2.8s' }} />
                  <Gavel className="w-6 h-6 text-[var(--brand-green)] relative" aria-hidden="true" />
                  <span className="text-xs sm:text-sm font-semibold text-[var(--text-ink)] mt-2 relative">Mesa de Junta</span>
                  <span className="text-[10px] sm:text-xs text-[var(--text-muted)] mt-1 relative">Clic para proponer</span>
                </button>
                {members.map((m, i) => {
                  const angle = (i / Math.max(members.length, 1)) * Math.PI * 2 - Math.PI / 2;
                  const left = 50 + radius * Math.cos(angle);
                  const top = 50 + radius * Math.sin(angle);
                  return (
                    <div key={`${m.role}-${i}`} className="absolute -translate-x-1/2 -translate-y-1/2 w-[96px] sm:w-[110px] text-center" style={{ left: `${left}%`, top: `${top}%` }} title={m.title || m.role}>
                      <div className="mx-auto w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[var(--bg-elevated)] border border-[var(--brand-green)]/30 flex items-center justify-center shadow-sm animate-pulse" style={{ animationDuration: `${2.2 + (i % 4) * 0.35}s` }}>
                        <span className="text-[10px] sm:text-xs font-bold text-[var(--brand-green)]">{(m.title || m.role).split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase()}</span>
                      </div>
                      <p className="mt-1 text-[10px] sm:text-[11px] leading-tight font-medium line-clamp-2 text-[var(--text-ink)]">{m.title || m.role}</p>
                      <p className="text-[9px] sm:text-[10px] text-[var(--text-muted)] line-clamp-1">{m.role}</p>
                    </div>
                  );
                })}
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-3 text-center">Haz clic en la mesa para registrar una propuesta y enviarla a votación.</p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-[var(--text-ink)]">Propuestas realizadas</p>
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
                        <span className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold ${statusColor(p.status)}`}>{statusLabel(p.status)}</span>
                      </div>
                      <p className="text-sm text-[var(--text-ink)] whitespace-pre-wrap">{p.prompt}</p>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
                        <span>A favor: {p.tally?.favor ?? 0}</span><span>En contra: {p.tally?.contra ?? 0}</span><span>Abstención: {p.tally?.abstencion ?? 0}</span>
                      </div>
                      {p.decisionNote && <p className="text-xs text-[var(--text-muted)]">{p.decisionNote}</p>}
                      <div className="flex items-center gap-2">
                        <button type="button" onClick={() => void voteProposal(p.id)} disabled={votingId === p.id} className="text-xs px-3 py-1.5 rounded-md bg-[var(--brand-green)] text-white disabled:opacity-60 cursor-pointer">{votingId === p.id ? 'Analizando...' : p.votes?.length ? 'Volver a votar' : 'Analizar y votar'}</button>
                        <button type="button" onClick={() => { setSelectedActaId(p.id); setView('actas'); }} className="text-xs px-3 py-1.5 rounded-md border border-[var(--border-hairline)] cursor-pointer">Ver acta</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          )}

          {view === 'actas' && (
            <div className="p-5 grid lg:grid-cols-[320px_minmax(0,1fr)] gap-5 items-start">
              <div className="space-y-2">
                <p className="text-sm font-medium text-[var(--text-ink)]">Propuestas (actas)</p>
                {actaProposals.length === 0 ? <p className="text-sm text-[var(--text-muted)]">No hay propuestas votadas aún.</p> : (
                  <div className="space-y-2 max-h-[560px] overflow-auto pr-1">
                    {actaProposals.map((p) => (
                      <button key={p.id} type="button" onClick={() => setSelectedActaId(p.id)} className={`w-full text-left rounded-lg border p-3 cursor-pointer ${selectedActa?.id===p.id ? 'border-[var(--brand-green)]/30 bg-[var(--brand-green-soft)]/30' : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]'}`}>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] text-[var(--text-muted)]">{new Date(p.createdAt).toLocaleDateString('es-CO')}</span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold ${statusColor(p.status)}`}>{statusLabel(p.status)}</span>
                        </div>
                        <p className="text-xs text-[var(--text-ink)] mt-1 line-clamp-2">{p.prompt}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-4">
                {!selectedActa ? <p className="text-sm text-[var(--text-muted)]">Selecciona una propuesta para ver el acta.</p> : (
                  <>
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
                      <div>
                        <p className="text-xs uppercase tracking-widest text-[var(--accent-gold)]">Acta de propuesta</p>
                        <h3 className="font-editorial text-2xl font-semibold text-[var(--text-ink)]">{statusLabel(selectedActa.status)}</h3>
                        <p className="text-xs text-[var(--text-muted)] mt-1">ID: {selectedActa.id} · Fecha: {new Date(selectedActa.createdAt).toLocaleString('es-CO')}</p>
                      </div>
                      <span className={`text-xs px-2.5 py-1 rounded-full border font-semibold ${statusColor(selectedActa.status)}`}>{statusLabel(selectedActa.status)}</span>
                    </div>

                    <div>
                      <p className="text-sm font-medium text-[var(--text-ink)]">Propuesta</p>
                      <p className="text-sm text-[var(--text-muted)] whitespace-pre-wrap mt-1">{selectedActa.prompt}</p>
                    </div>

                    <div className="grid sm:grid-cols-3 gap-3">
                      <div className="rounded-lg border border-[var(--border-hairline)] p-3"><p className="text-xs text-[var(--text-muted)]">A favor</p><p className="text-lg font-semibold text-green-700">{selectedActa.tally?.favor ?? 0}</p></div>
                      <div className="rounded-lg border border-[var(--border-hairline)] p-3"><p className="text-xs text-[var(--text-muted)]">En contra</p><p className="text-lg font-semibold text-red-700">{selectedActa.tally?.contra ?? 0}</p></div>
                      <div className="rounded-lg border border-[var(--border-hairline)] p-3"><p className="text-xs text-[var(--text-muted)]">Abstención</p><p className="text-lg font-semibold text-amber-700">{selectedActa.tally?.abstencion ?? 0}</p></div>
                    </div>

                    {selectedActa.decisionNote && <p className="text-sm text-[var(--text-muted)]"><span className="font-medium text-[var(--text-ink)]">Decisión:</span> {selectedActa.decisionNote}</p>}

                    <div className="space-y-2">
                      <p className="text-sm font-medium text-[var(--text-ink)]">Votación</p>
                      {selectedActa.votes?.length ? selectedActa.votes.map((v, idx) => (
                        <div key={`${selectedActa.id}-${v.role}-${idx}`} className="border border-[var(--border-hairline)] rounded-md p-3">
                          <p className="text-sm font-medium text-[var(--text-ink)]">{v.title} <span className="text-[var(--text-muted)] font-normal">({v.role})</span></p>
                          <p className={`text-xs font-semibold mt-1 ${v.vote==='A_FAVOR'?'text-green-700':v.vote==='EN_CONTRA'?'text-red-700':'text-amber-700'}`}>{voteLabel(v.vote)}</p>
                          <p className="text-xs text-[var(--text-muted)] mt-1">{v.reason}</p>
                        </div>
                      )) : <p className="text-sm text-[var(--text-muted)]">Sin votos registrados.</p>}
                    </div>

                    <div className="space-y-2 border-t border-[var(--border-hairline)] pt-3">
                      <p className="text-sm font-medium text-[var(--text-ink)]">Actualizar estado del acta</p>
                      <div className="flex flex-wrap gap-2">
                        {(['APROBADA','APROBADA_EJECUTADA','RECHAZADA','RECHAZADA_ARCHIVADA'] as ProposalStatus[]).map((s) => (
                          <button key={s} type="button" disabled={statusSaving === selectedActa.id + s} onClick={() => void updateStatus(selectedActa.id, s)} className={`text-xs px-3 py-1.5 rounded-md border cursor-pointer disabled:opacity-60 ${selectedActa.status===s ? 'bg-[var(--brand-green-soft)] border-[var(--brand-green)]/30 text-[var(--text-ink)] font-medium' : 'border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-ink)]'}`}>
                            {statusLabel(s)}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

        </section>
      )}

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
                <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={6} className="mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-ink)] outline-none focus:border-[var(--brand-green)]" placeholder="Describe la propuesta que la Junta Directiva debe analizar y votar..." />
              </label>
              <div className="flex items-center justify-end gap-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-3 py-2 text-sm rounded-md border border-[var(--border-hairline)] cursor-pointer">Cancelar</button>
                <button type="button" onClick={() => void createProposal()} disabled={creating || !prompt.trim()} className="px-3 py-2 text-sm rounded-md bg-[var(--brand-green)] text-white disabled:opacity-60 cursor-pointer">{creating ? 'Guardando...' : 'Guardar propuesta'}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
