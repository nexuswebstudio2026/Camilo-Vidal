import { Bot, Send } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type { AiAgentProfile } from '../../../shared/types';
import { AI_ROLE_BY_MODULE } from '../../../shared/ai-team-roster';
import { useAuth } from '../../context/AuthContext';

export function AiRolePanel({ module }: { module: string }) {
  const { authFetch } = useAuth();
  const id = AI_ROLE_BY_MODULE[module];
  const [agent, setAgent] = useState<AiAgentProfile | null>(null);
  const [available, setAvailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [task, setTask] = useState('');
  const [consent, setConsent] = useState(false);
  const [running, setRunning] = useState(false);
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true); setAgent(null); setError(''); setAnswer(''); setTask(''); setConsent(false);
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
    setRunning(true); setError(''); setAnswer('');
    try {
      const response = await authFetch(`/api/admin/ai/agents/${encodeURIComponent(id)}/run`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ task }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No se pudo generar la respuesta.');
      setAnswer(String(data.text || ''));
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
      {!available && <p role="alert">OpenAI no está configurado en este servidor.</p>}
      <form onSubmit={run} className="space-y-3">
        <label className="block space-y-1 text-sm text-[var(--text-ink)]">Tarea para el agente
          <textarea required minLength={3} maxLength={6000} rows={4} value={task} onChange={(event) => setTask(event.target.value)}
            className="mt-1 block w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3" />
        </label>
        <label className="flex items-start gap-2 text-xs text-[var(--text-muted)]">
          <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
          Autorizo enviar la tarea y las referencias guardadas a OpenAI. Evita incluir datos confidenciales.
        </label>
        <button type="submit" disabled={!available || !consent || running || task.trim().length < 3}
          className="inline-flex items-center gap-2 rounded-md bg-[var(--brand-green)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
          <Send className="size-4" aria-hidden="true" />{running ? 'Generando…' : 'Generar respuesta'}
        </button>
      </form>
    </>}
    {error && <p role="alert" className="text-sm text-[var(--status-error)]">{error}</p>}
    {answer && <div aria-live="polite" className="whitespace-pre-wrap rounded-lg border border-[var(--border-hairline)] p-4 text-sm">{answer}</div>}
  </section>;
}
