import { Bot, ChevronDown, ClipboardList, Crown, Download, Pause, Play, Plus, RotateCcw, Wallet } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BOARD_MAX_ROUNDS, BOARD_ROLES, boardResult, type BoardMember, type BoardSession } from '../../../shared/board-deliberation';
import type { TeamWorkOrder } from '../../../shared/team-governance';
import { useAuth } from '../../context/AuthContext';

type Header = Pick<BoardSession, 'id' | 'proposal' | 'createdAt'>;
type ExecutionReport = {
  orders: TeamWorkOrder[];
  minutes: { sessionId: string; number: number; status: 'guardada' | 'pendiente'; driveUrl?: string; error?: string }[];
  unsupported: { sessionId: string; round: number; proposal: string }[];
};
const icons = [Crown, ClipboardList, Wallet, Bot];
const positions = [[50, 9], [88, 48], [50, 89], [12, 48]];
const voteLabels = { aprueba: 'Aprueba', no_aprueba: 'No aprueba', abstencion: 'Se abstiene' };
const resultLabels = { pendiente: 'Deliberación pendiente', aprobada: 'Mayoría a favor', no_aprobada: 'Mayoría en contra', sin_mayoria: 'Sin mayoría' };
const voteStyle = { aprueba: 'text-emerald-600', no_aprueba: 'text-red-600', abstencion: 'text-amber-600' };
const dateLabel = (date: string) => new Date(date).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
const primary = 'inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--brand-green)] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50';
const secondary = 'inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--border-hairline)] px-3 py-2 text-sm text-[var(--text-ink)] disabled:opacity-50';

export function BoardRoundtable() {
  const { authFetch } = useAuth();
  const [searchParams] = useSearchParams();
  const requestedSession = searchParams.get('reunion');
  const [session, setSession] = useState<BoardSession | null>(null);
  const [history, setHistory] = useState<Header[]>([]);
  const [members, setMembers] = useState<BoardMember[]>(BOARD_ROLES);
  const [membershipReady, setMembershipReady] = useState(false);
  const [proposal, setProposal] = useState('');
  const [followup, setFollowup] = useState('');
  const [compose, setCompose] = useState(false);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [historyError, setHistoryError] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [execution, setExecution] = useState<ExecutionReport | null>(null);
  const [executionBusy, setExecutionBusy] = useState(false);
  const [executionError, setExecutionError] = useState('');
  const stop = useRef(false);
  const mounted = useRef(true);
  const thread = useRef<HTMLDivElement>(null);

  const loadExecution = useCallback(async () => {
    try {
      const response = await authFetch('/api/admin/ai/board/execution', { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No se pudo consultar el seguimiento.');
      if (mounted.current) { setExecution(data); setExecutionError(''); }
    } catch (reason) { if (mounted.current) setExecutionError(reason instanceof Error ? reason.message : 'Error de seguimiento.'); }
  }, [authFetch]);

  async function executeApproved() {
    setExecutionBusy(true); setExecutionError('');
    try {
      const response = await authFetch('/api/admin/ai/board/execution', { method: 'POST' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No se pudieron ejecutar los acuerdos.');
      setExecution(data);
    } catch (reason) { setExecutionError(reason instanceof Error ? reason.message : 'Error ejecutando acuerdos.'); }
    finally { setExecutionBusy(false); }
  }

  async function downloadMinutes(id: string, number: number) {
    try {
      const response = await authFetch(`/api/admin/ai/board/minutes/${id}/pdf`);
      if (!response.ok) throw new Error('No se pudo descargar el acta.');
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = url; link.download = `Acta-${String(number).padStart(4, '0')}.pdf`; link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (reason) { setExecutionError(reason instanceof Error ? reason.message : 'Error descargando el acta.'); }
  }

  const loadHistory = useCallback(async () => {
    try {
      const response = await authFetch('/api/admin/ai/board/sessions', { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No se pudo cargar el historial.');
      if (mounted.current) { setHistory(data.sessions || []); setHistoryError(''); }
    } catch (reason) { if (mounted.current) setHistoryError(reason instanceof Error ? reason.message : 'Error cargando historial.'); }
  }, [authFetch]);

  const loadMembers = useCallback(async () => {
    try {
      const response = await authFetch('/api/admin/ai/board/members', { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No se pudieron cargar los integrantes.');
      if (mounted.current) { setMembers(data.members); setMembershipReady(true); }
    } catch (reason) { if (mounted.current) setError(reason instanceof Error ? reason.message : 'Error cargando integrantes.'); }
  }, [authFetch]);

  useEffect(() => {
    mounted.current = true;
    void loadHistory();
    void loadMembers();
    void loadExecution();
    return () => { mounted.current = false; stop.current = true; };
  }, [loadHistory, loadMembers, loadExecution]);

  useEffect(() => {
    if (!requestedSession || !/^[0-9a-f-]{36}$/i.test(requestedSession)) return;
    let cancelled = false;
    void (async () => {
      try {
        const response = await authFetch(`/api/admin/ai/board/sessions/${requestedSession}`, { cache: 'no-store' });
        const data = await response.json();
        if (!response.ok || !data.session) throw new Error(data.error || 'No se encontró la reunión.');
        if (!cancelled) { setSession(data.session); setCompose(false); }
      } catch (e) { if (!cancelled) setError(e instanceof Error ? e.message : 'Error abriendo reunión.'); }
    })();
    return () => { cancelled = true; };
  }, [authFetch, requestedSession]);

  async function request(path: string, body?: object): Promise<BoardSession> {
    const response = await authFetch('/api/admin/ai/board/sessions' + path, body ? {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    } : { cache: 'no-store' });
    const data = await response.json();
    if (!response.ok || !data.session) throw new Error(data.error || 'No se pudo consultar la reunión.');
    return data.session as BoardSession;
  }

  async function deliberate(initial: BoardSession) {
    stop.current = false;
    let current = initial;
    while (!stop.current && mounted.current) {
      const round = current.rounds.at(-1)!.number;
      const index = current.members.findIndex((role) => !current.turns.some((t) => t.round === round && t.agentId === role.id));
      if (index < 0) break;
      const next = await request(`/${current.id}/next`, { round, index, consent: true });
      if (next.turns.length <= current.turns.length) throw new Error('La reunión cambió. Abre el historial para actualizarla.');
      current = next;
      if (mounted.current) setSession(current);
    }
    if (mounted.current) void loadExecution();
  }

  async function start(event: FormEvent) {
    event.preventDefault();
    if (!consent || !membershipReady || proposal.trim().length < 10 || busy) return;
    setBusy(true); setError(''); setSelected(null);
    try {
      const next = await request('', { proposal: proposal.trim(), consent: true });
      if (mounted.current) { setSession(next); setCompose(false); setProposal(''); }
      void loadHistory();
      await deliberate(next);
    } catch (reason) { if (mounted.current) setError(reason instanceof Error ? reason.message : 'Error en la deliberación.'); }
    finally { if (mounted.current) { setBusy(false); setConsent(false); } }
  }

  async function resume() {
    if (!session || !consent || busy) return;
    setBusy(true); setError('');
    try {
      const latest = await request(`/${session.id}`);
      if (mounted.current) setSession(latest);
      await deliberate(latest);
    } catch (reason) { if (mounted.current) setError(reason instanceof Error ? reason.message : 'Error en la deliberación.'); }
    finally { if (mounted.current) { setBusy(false); setConsent(false); } }
  }

  async function addRound(event: FormEvent) {
    event.preventDefault();
    if (!session || !consent || followup.trim().length < 3 || busy) return;
    setBusy(true); setError(''); setSelected(null);
    try {
      const next = await request(`/${session.id}/round`, { prompt: followup.trim(), consent: true });
      if (mounted.current) { setSession(next); setFollowup(''); }
      await deliberate(next);
    } catch (reason) { if (mounted.current) setError(reason instanceof Error ? reason.message : 'Error en la ronda.'); }
    finally { if (mounted.current) { setBusy(false); setConsent(false); } }
  }

  async function openSession(id: string) {
    if (busy) return;
    setError(''); setSelected(null); setConsent(false);
    try { const next = await request(`/${id}`); if (mounted.current) { setSession(next); setCompose(false); } }
    catch (reason) { if (mounted.current) setError(reason instanceof Error ? reason.message : 'Error abriendo reunión.'); }
  }

  const result = session ? boardResult(session) : null;
  const round = session?.rounds.at(-1)?.number ?? 1;
  const latestTurn = compose ? undefined : session?.turns.at(-1);
  const seats = compose ? members : session?.members || members;
  const latestRole = seats.find((role) => role.id === latestTurn?.agentId);
  const visibleTurns = session?.turns.filter((turn) => !selected || turn.agentId === selected) || [];
  const consentControl = <label className="flex items-start gap-2 text-xs leading-relaxed text-[var(--text-muted)]">
    <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} disabled={busy} />
    Autorizo enviar la propuesta, los antecedentes y las referencias de los agentes a OpenAI y guardar la reunión. Cada ronda genera hasta {session && !compose ? session.members.length : members.length} consultas con posible coste.
  </label>;

  return <section className="space-y-6" aria-label="Mesa redonda de Junta Directiva">
    <header className="space-y-1">
      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-green)]">Junta Directiva Virtual · Agentes de IA</p>
      <h1 className="font-editorial text-3xl font-semibold text-[var(--text-ink)]">Mesa redonda</h1>
      <p className="text-sm text-[var(--text-muted)]">Los integrantes deliberan por turnos y emiten una recomendación individual.</p>
      <p className="text-sm text-[var(--text-muted)]">La Junta está integrada por Presidencia, Secretaría, Tesorería y Asistente Virtual. Los gerentes dirigen sus propios equipos.</p>
    </header>

    <div className="relative mx-auto aspect-[5/4] min-h-[290px] w-full max-w-4xl sm:aspect-[5/3]" aria-label="Asientos de la mesa">
      <div aria-hidden="true" className="absolute left-[13%] top-[15%] h-[70%] w-[74%] rounded-[50%] border-4 border-[var(--border-hairline)] shadow-inner"
        style={{ background: 'radial-gradient(ellipse at 50% 35%, var(--bg-elevated), var(--bg-surface))' }} />
      <div className="absolute left-[29%] top-[27%] flex h-[43%] w-[42%] flex-col items-center justify-center gap-2 overflow-y-auto rounded-2xl px-2 text-center">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--brand-green)]">{session && !compose ? 'Propuesta' : 'Centro de la mesa'}</span>
        <p className="line-clamp-2 text-xs font-medium text-[var(--text-ink)] sm:text-base">{(!compose && session?.proposal) || 'Presenta una propuesta a la junta'}</p>
        {latestTurn && <button type="button" onClick={() => thread.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          className="max-w-full text-xs text-[var(--text-muted)] hover:text-[var(--text-ink)]">
          <strong className="block text-[var(--brand-green)]">{latestRole?.name}</strong>
          <span className="line-clamp-3">{latestTurn.message}</span>
          <span className="underline">Ver conversación</span>
        </button>}
        <button type="button" disabled={busy} onClick={() => { setCompose(true); setConsent(false); setError(''); }} className={secondary + ' px-2 py-1 text-xs'}>
          <Plus className="size-3.5" aria-hidden="true" /> Nueva propuesta
        </button>
      </div>
      {seats.map((role, index) => {
        const Icon = icons[index] || Bot;
        const angle = index * Math.PI * 2 / seats.length;
        const position = seats.length === 4 ? positions[index] : [50 + 40 * Math.sin(angle), 50 - 41 * Math.cos(angle)];
        const turn = compose ? undefined : session?.turns.find((t) => t.round === round && t.agentId === role.id);
        return <button key={role.id} type="button" disabled={!session} aria-label={`${role.name}${turn ? `, ${voteLabels[turn.vote]}` : ''}`}
          aria-pressed={selected === role.id} onClick={() => {
            setSelected((previous) => previous === role.id ? null : role.id);
            thread.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
          className="absolute flex w-[19%] -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 text-center text-[var(--text-ink)] disabled:opacity-100"
          style={{ left: `${position[0]}%`, top: `${position[1]}%` }}>
          <span className={'flex size-9 items-center justify-center rounded-full border bg-[var(--bg-elevated)] sm:size-14 ' +
            (selected === role.id ? 'border-[var(--brand-green)]' : 'border-[var(--border-hairline)]')}>
            <Icon className="size-4 text-[var(--brand-green)] sm:size-6" aria-hidden="true" />
          </span>
          <span className="hidden text-xs font-semibold leading-tight sm:block">{role.name}</span>
          {turn && <span className={`hidden text-[10px] font-medium sm:block ${voteStyle[turn.vote]}`}>{voteLabels[turn.vote]}</span>}
        </button>;
      })}
    </div>

    <div className="grid grid-cols-2 gap-2 sm:hidden" aria-label="Integrantes de la mesa">
      {seats.map((role) => <button type="button" key={role.id} disabled={!session} className={secondary + ' justify-start text-left'}
        onClick={() => { setSelected(role.id); thread.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}>
        {role.name}
      </button>)}
    </div>

    {compose && <form onSubmit={start} className="space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
      <h2 className="text-lg font-semibold text-[var(--text-ink)]">Presentar propuesta</h2>
      <label className="block text-sm text-[var(--text-ink)]">Propuesta para la junta
        <textarea value={proposal} onChange={(event) => setProposal(event.target.value)} required minLength={10} maxLength={1800} rows={4}
          className="mt-1 block w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3" />
      </label>
      {consentControl}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={busy || !membershipReady || !consent || proposal.trim().length < 10} className={primary}><Play className="size-4" /> Iniciar deliberación</button>
        <button type="button" disabled={busy} onClick={() => { setCompose(false); setConsent(false); }} className={secondary}>Cancelar</button>
      </div>
    </form>}

    {error && <p role="alert" className="rounded-lg border border-[var(--status-error)] p-3 text-sm text-[var(--status-error)]">{error}</p>}
    <section className="space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
      <h2 className="text-lg font-semibold text-[var(--text-ink)]">Acuerdos y ejecución</h2>
      <Link className="text-sm text-[var(--brand-green)] underline" to="/dashboard/equipos/autonomia">Abrir autonomía de equipos</Link>
      <p className="text-sm text-[var(--text-muted)]">Cada reunión finalizada genera un acta. Los acuerdos aprobados se asignan al gerente de Desarrollo Web. Las tareas sin un proceso conectado quedan pendientes de implementación.</p>
      <button type="button" className={primary} disabled={executionBusy || busy} onClick={() => void executeApproved()}>
        <RotateCcw className="size-4" /> {executionBusy ? 'Ejecutando acuerdos…' : 'Ejecutar y reintentar acuerdos'}
      </button>
      {executionError && <p role="alert" className="text-sm text-[var(--status-error)]">{executionError}</p>}
      {execution?.minutes.map((item) => <div key={item.sessionId} className="space-y-2 rounded-lg border border-[var(--border-hairline)] p-3 text-sm">
        <strong>Acta {String(item.number).padStart(4, '0')}</strong> · {item.status === 'guardada' ? 'Guardada en Drive' : 'Pendiente de guardar en Drive'}
        {item.error && <p className="text-[var(--text-muted)]">{item.error}</p>}
        <div className="flex flex-wrap gap-2"><button type="button" className={secondary} onClick={() => void downloadMinutes(item.sessionId, item.number)}><Download className="size-4" /> Descargar PDF</button>
          {item.driveUrl && <a className={secondary} href={item.driveUrl} target="_blank" rel="noreferrer">Abrir en Drive</a>}</div>
      </div>)}
      {execution?.orders.filter((order) => order.assignee === 'agent-gerente-desarrollo-web').map((order) =>
        <div key={order.id} className="space-y-2 rounded-lg border border-[var(--border-hairline)] p-3 text-sm">
          <strong>{order.title}</strong> · {order.status === 'implementada' ? 'Implementada' : 'Pendiente de ejecución'}
          <p>{order.instructions}</p>
          <Link className="text-[var(--brand-green)] underline" to="/dashboard/equipos/desarrollo-web/agentes/gerente">Abrir gerente de Desarrollo Web</Link>
        </div>)}
    </section>
    {session && !compose && result && <div ref={thread} className="scroll-mt-4 space-y-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="text-lg font-semibold text-[var(--text-ink)]">Conversación de la junta</h2>
          <p className="text-xs text-[var(--text-muted)]">{dateLabel(session.createdAt)} · Ronda {round}</p></div>
        {selected && <button type="button" onClick={() => setSelected(null)} className={secondary}>Ver todos</button>}
      </div>
      <div className="rounded-lg bg-[var(--bg-canvas)] p-3 text-sm text-[var(--text-ink)]">
        <strong>Propuesta</strong><p className="mt-1 whitespace-pre-wrap">{session.proposal}</p>
      </div>
      <div role="status" className="text-sm text-[var(--text-ink)]">
        <strong>{resultLabels[result.result]}</strong> · {result.aprueba} a favor · {result.no_aprueba} en contra · {result.abstencion} abstenciones
        <p className="mt-1 text-xs text-[var(--text-muted)]">Se requieren {result.majority} votos de {session.members.length} para una mayoría. La decisión es una recomendación de IA para tu revisión.</p>
      </div>
      <div className="space-y-3" aria-label="Intervenciones">
        {session.rounds.map((item) => <div key={item.number} className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">Ronda {item.number}</h3>
          {item.prompt && <p className="text-sm text-[var(--text-muted)]">Seguimiento · {item.prompt}</p>}
          {visibleTurns.filter((turn) => turn.round === item.number).map((turn) => {
            const role = session.members.find((r) => r.id === turn.agentId);
            return <article key={turn.agentId} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm"><strong className="text-[var(--text-ink)]">{role?.name}</strong>
                <span className={voteStyle[turn.vote]}>{voteLabels[turn.vote]}</span></div>
              {turn.origin === 'asistente' && <p className="mt-1 text-xs text-[var(--text-muted)]">Deliberación simulada por el asistente</p>}
              <p className="mt-2 whitespace-pre-wrap text-sm text-[var(--text-ink)]">{turn.message}</p>
            </article>;
          })}
        </div>)}
      </div>
      {busy && <div className="flex items-center gap-3"><p role="status" className="text-sm text-[var(--text-muted)]">Deliberando con los agentes…</p>
        <button type="button" onClick={() => { stop.current = true; }} className={secondary}><Pause className="size-4" /> Pausar</button></div>}
      {!busy && !result.complete && <div className="space-y-2">{consentControl}
        <button type="button" disabled={!consent} onClick={() => void resume()} className={primary}><RotateCcw className="size-4" /> Reanudar ronda</button></div>}
      {!busy && result.complete && round < BOARD_MAX_ROUNDS && <form onSubmit={addRound} className="space-y-3 border-t border-[var(--border-hairline)] pt-4">
        <label className="block text-sm text-[var(--text-ink)]">Continuar la conversación
          <textarea required minLength={3} maxLength={500} rows={2} value={followup} onChange={(event) => setFollowup(event.target.value)}
            placeholder="Añade una pregunta o aclaración para la siguiente ronda"
            className="mt-1 block w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3" />
        </label>
        {consentControl}
        <button type="submit" disabled={!consent || followup.trim().length < 3} className={primary}>Abrir siguiente ronda</button>
      </form>}
    </div>}

    <details className="rounded-xl border border-[var(--border-hairline)] p-4">
      <summary className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-[var(--text-ink)]"><ChevronDown className="size-4" /> Reuniones anteriores</summary>
      {historyError && <p role="alert" className="mt-2 text-sm text-[var(--status-error)]">{historyError}</p>}
      {!history.length && !historyError && <p className="mt-2 text-sm text-[var(--text-muted)]">Aún no hay reuniones guardadas.</p>}
      <div className="mt-3 space-y-2">{history.map((item) => <button key={item.id} type="button" disabled={busy} onClick={() => void openSession(item.id)}
        className="block w-full rounded-lg border border-[var(--border-hairline)] p-3 text-left text-sm text-[var(--text-ink)]">
        <span className="block text-xs text-[var(--text-muted)]">{dateLabel(item.createdAt)}</span>
        <span className="line-clamp-2">{item.proposal}</span>
      </button>)}</div>
    </details>
  </section>;
}
