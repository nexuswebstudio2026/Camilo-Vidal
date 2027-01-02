import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { AgentTaskFrequency, ScheduledAgentTask } from '../../../shared/agent-tasks';
import { useAuth } from '../../context/AuthContext';

function defaultDate() {
  return new Date(Date.now() - 5 * 3600000 + 3600000).toISOString().slice(0, 16);
}

function formatDate(value: string | null) {
  return value ? new Intl.DateTimeFormat('es-CO', {
    timeZone: 'America/Bogota', dateStyle: 'medium', timeStyle: 'short',
  }).format(new Date(value)) : 'Sin próxima ejecución';
}

export function AgentScheduledTasks({ agentId, available }: { agentId: string; available: boolean }) {
  const { authFetch } = useAuth();
  const [tasks, setTasks] = useState<ScheduledAgentTask[]>([]);
  const [instruction, setInstruction] = useState('');
  const [date, setDate] = useState(defaultDate);
  const [frequency, setFrequency] = useState<AgentTaskFrequency>('una_vez');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const endpoint = `/api/admin/ai/agents/${encodeURIComponent(agentId)}/tasks`;
  const load = useCallback(async () => {
    const response = await authFetch(endpoint, { cache: 'no-store' });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'No se pudieron cargar las tareas.');
    setTasks(Array.isArray(data.tasks) ? data.tasks : []);
  }, [authFetch, endpoint]);
  useEffect(() => {
    void load().catch((reason) => setError(reason instanceof Error ? reason.message : 'Error de consulta.'));
  }, [load]);

  async function create(event: FormEvent) {
    event.preventDefault();
    if (!consent || !available || busy) return;
    setBusy(true); setError('');
    try {
      const response = await authFetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ instruction, date, frequency, consent }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No se pudo guardar la tarea.');
      setInstruction(''); setConsent(false);
      await load();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Error guardando la tarea.'); }
    finally { setBusy(false); }
  }

  async function change(id: string, action: 'pausar' | 'reanudar' | 'archivar') {
    setBusy(true); setError('');
    try {
      const response = await authFetch(`${endpoint}/${id}/${action}`, { method: 'POST' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No se pudo actualizar la tarea.');
      await load();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Error actualizando la tarea.'); }
    finally { setBusy(false); }
  }

  const field = 'mt-1 block w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3';
  const button = 'rounded-md border border-[var(--border-hairline)] px-3 py-2 text-sm disabled:opacity-50';
  return <section className="space-y-5 text-sm text-[var(--text-ink)]">
    <form onSubmit={create} className="space-y-3">
      <h3 className="text-lg font-semibold">Programar tarea</h3>
      <label className="block">Instrucción
        <textarea className={field} required minLength={3} maxLength={6000} rows={4} value={instruction} onChange={(e) => setInstruction(e.target.value)} />
      </label>
      <label className="block">Fecha y hora de Colombia
        <input className={field} type="datetime-local" required value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      <label className="block">Frecuencia
        <select className={field} value={frequency} onChange={(e) => setFrequency(e.target.value as AgentTaskFrequency)}>
          <option value="una_vez">Una vez</option><option value="diaria">Diaria</option><option value="semanal">Semanal</option>
        </select>
      </label>
      <label className="flex items-start gap-2 text-[var(--text-muted)]">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        Autorizo enviar esta instrucción y las referencias del agente a OpenAI en cada ejecución.
      </label>
      <button className={button} disabled={!available || !consent || busy || instruction.trim().length < 3}>Guardar programación</button>
    </form>
    {error && <p role="alert" className="text-[var(--status-error)]">{error}</p>}
    <h3 className="text-lg font-semibold">Tareas del agente</h3>
    {tasks.length === 0 && !error && <p className="text-[var(--text-muted)]">No hay tareas programadas.</p>}
    {tasks.map((task) => <article key={task.id} className="space-y-2 rounded-lg border border-[var(--border-hairline)] p-3">
      <p className="font-semibold">{task.status} · {task.frequency.replace('_', ' ')}</p>
      <p className="whitespace-pre-wrap">{task.instruction}</p>
      <p className="text-[var(--text-muted)]">Próxima ejecución · {formatDate(task.nextRunAt)}</p>
      {task.lastRunAt && <p>Última ejecución · {formatDate(task.lastRunAt)}</p>}
      {task.lastError && <p role="alert" className="text-[var(--status-error)]">{task.lastError}</p>}
      {task.lastResult && <details><summary className="cursor-pointer">Ver último resultado</summary><p className="whitespace-pre-wrap">{task.lastResult}</p></details>}
      <div className="flex flex-wrap gap-2">
        {task.status === 'activa' && <button className={button} disabled={busy} onClick={() => void change(task.id, 'pausar')}>Pausar</button>}
        {task.status === 'pausada' && <button className={button} disabled={busy} onClick={() => void change(task.id, 'reanudar')}>Reanudar</button>}
        <button className={button} disabled={busy} onClick={() => void change(task.id, 'archivar')}>Archivar</button>
      </div>
    </article>)}
  </section>;
}
