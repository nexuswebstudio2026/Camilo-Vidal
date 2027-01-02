import { Bot, Send } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type { AiAgentProfile } from '../../../shared/types';
import { AI_ROLE_BY_MODULE } from '../../../shared/ai-team-roster';
import { useAuth } from '../../context/AuthContext';
import { Link } from 'react-router-dom';
import type { TeamWorkOrder } from '../../../shared/team-governance';
import { TeamGovernance } from './TeamGovernance';
import { AgentScheduledTasks } from './AgentScheduledTasks';

const MANAGER_TEAMS = {
  'agent-gerente-contable-financiero': 'contable',
  'agent-gerente-inversion': 'inversion',
  'agent-gerente-desarrollo-web': 'desarrollo',
} as const;

function ManagerWorkOrders({ agentId }: { agentId: string }) {
  const { authFetch } = useAuth();
  const [orders, setOrders] = useState<TeamWorkOrder[]>([]);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const response = await authFetch(`/api/admin/ai/board/governance/work-orders/${encodeURIComponent(agentId)}`, { cache: 'no-store' });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'No se pudieron cargar las tareas.');
        if (active) setOrders(data.orders || []);
      } catch (e) { if (active) setError(e instanceof Error ? e.message : 'Error de consulta.'); }
    })();
    return () => { active = false; };
  }, [authFetch, agentId]);
  return <div className="space-y-3 border-t border-[var(--border-hairline)] pt-4">
    <h3 className="font-semibold text-[var(--text-ink)]">Tareas de la Junta Directiva</h3>
    {error && <p role="alert" className="text-sm text-[var(--status-error)]">{error}</p>}
    {orders.map((order) => <article key={order.id} className="space-y-2 rounded-lg border border-[var(--border-hairline)] p-3 text-sm text-[var(--text-ink)]">
      <strong>{order.title}</strong><p>Estado · {order.status === 'implementada' ? 'Implementada' : 'Asignada'}</p>
      {order.completedBy === 'sistema' && <p className="text-[var(--text-muted)]">Ejecución confirmada por el sistema.</p>}
      {order.completedBy === 'asistente' && <p className="text-[var(--text-muted)]">Implementación realizada por el asistente de desarrollo.</p>}
      <p>{order.instructions}</p>
      {order.evidence && <ul className="list-disc pl-5">{order.evidence.map((item) => <li key={item}>{item}</li>)}</ul>}
      <div className="flex flex-wrap gap-3">
        <Link className="text-[var(--brand-green)] underline" to={`/dashboard/junta-directiva/agentes/mesa-redonda?reunion=${order.sessionId}`}>Ver acuerdo de origen</Link>
      </div>
    </article>)}
  </div>;
}

export function AiRolePanel({ module }: { module: string }) {
  const { authFetch } = useAuth();
  const id = AI_ROLE_BY_MODULE[module];
  const teamId = MANAGER_TEAMS[id as keyof typeof MANAGER_TEAMS];
  const [agent, setAgent] = useState<AiAgentProfile | null>(null);
  const [available, setAvailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [task, setTask] = useState('');
  const [consent, setConsent] = useState(false);
  const [running, setRunning] = useState(false);
  const [view, setView] = useState<'conversacion' | 'programacion'>('conversacion');
  const [messages, setMessages] = useState<Array<{ from: 'usuario' | 'agente'; text: string }>>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true); setAgent(null); setError(''); setMessages([]); setTask(''); setConsent(false); setView('conversacion');
    void (async () => {
      try {
        const response = await authFetch(`/api/admin/ai/agents?catalog=team-v2&ts=${Date.now()}`, { cache: 'no-store' });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'No se pudo consultar el agente.');
        const agents: AiAgentProfile[] = Array.isArray(data.agents) ? data.agents : [];
        const found = agents.find((item) => item.id === id);
        if (!found) throw new Error(`Este perfil de IA todavía no está disponible. ID solicitado: ${id || 'sin asignar'}. Perfiles recibidos: ${agents.length}.`);
        if (active) { setAgent(found); setAvailable(Boolean(data.openAiAvailable)); }
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : 'Error consultando el agente.');
      } finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [authFetch, id]);

  async function run(event: FormEvent) {
    event.preventDefault();
    if (!id || !consent || !available || task.trim().length < 3) return;
    setRunning(true); setError('');
    try {
      const history = messages.slice(-4).map((message) => `${message.from}: ${message.text.slice(0, 400)}`).join('\n');
      const prompt = history ? `Conversación anterior:\n${history}\n\nNuevo mensaje:\n${task}` : task;
      const response = await authFetch(`/api/admin/ai/agents/${encodeURIComponent(id)}/run`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ task: prompt }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No se pudo generar la respuesta.');
      setMessages((previous) => [...previous, { from: 'usuario', text: task }, { from: 'agente', text: String(data.text || '') }]);
      setTask('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Error generando la respuesta.');
    } finally { setRunning(false); setConsent(false); }
  }

  if (loading) return <p role="status">Cargando agente de IA…</p>;
  return <section className="space-y-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 sm:p-6">
    {agent && <>
      <header className="space-y-2">
        <Bot className="size-6 text-[var(--brand-green)]" aria-hidden="true" />
        <h2 className="font-editorial text-2xl font-semibold text-[var(--text-ink)]">{agent.name}</h2>
        <p className="text-sm text-[var(--text-muted)]">{agent.description}</p>
      </header>
      {module === 'jd_agente_presidente' && (
        <Link className="inline-flex text-sm text-[var(--brand-green)] underline" to="/dashboard/junta-directiva/agentes/mesa-redonda">
          Abrir mesa redonda
        </Link>
      )}
      {id === 'agent-gerente-desarrollo-web' && <ManagerWorkOrders agentId={id} />}
      {teamId && <TeamGovernance key={teamId} fixedTeamId={teamId} />}
      {!available && <p role="alert">OpenAI no está configurado en este servidor.</p>}
      <div className="flex flex-wrap gap-2" aria-label="Opciones del agente">
        {(['conversacion', 'programacion'] as const).map((option) => <button key={option} type="button"
          aria-pressed={view === option} onClick={() => setView(option)}
          className={`rounded-md border px-3 py-2 text-sm ${view === option ? 'border-[var(--brand-green)] text-[var(--brand-green)]' : 'border-[var(--border-hairline)]'}`}>
          {option === 'conversacion' ? 'Escribir al agente' : 'Tareas programadas'}
        </button>)}
      </div>
      {view === 'programacion' ? <AgentScheduledTasks key={id} agentId={id} available={available} /> : <>
      <div className="space-y-3" aria-live="polite">
        {messages.map((message, index) => <article key={index} className="rounded-lg border border-[var(--border-hairline)] p-3 text-sm">
          <strong>{message.from === 'usuario' ? 'Tú' : agent.name}</strong>
          <p className="mt-1 whitespace-pre-wrap">{message.text}</p>
        </article>)}
      </div>
      <form onSubmit={run} className="space-y-3">
        <label className="block space-y-1 text-sm text-[var(--text-ink)]">Tu mensaje
          <textarea required minLength={3} maxLength={4000} rows={4} value={task} onChange={(event) => setTask(event.target.value)}
            className="mt-1 block w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3" />
        </label>
        <label className="flex items-start gap-2 text-xs text-[var(--text-muted)]">
          <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
          Autorizo enviar la tarea y las referencias guardadas a OpenAI. Evita incluir datos confidenciales.
        </label>
        <button type="submit" disabled={!available || !consent || running || task.trim().length < 3}
          className="inline-flex items-center gap-2 rounded-md bg-[var(--brand-green)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
          <Send className="size-4" aria-hidden="true" />{running ? 'Esperando respuesta…' : 'Enviar mensaje'}
        </button>
      </form>
      </>}
    </>}
    {error && <p role="alert" className="text-sm text-[var(--status-error)]">{error}</p>}
  </section>;
}
