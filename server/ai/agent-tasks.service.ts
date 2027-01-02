import { randomUUID } from 'node:crypto';
import type { AgentTaskFrequency, ScheduledAgentTask } from '../../shared/agent-tasks.js';
import type { TeamSystemStore } from './team-agent-store.js';

const PREFIX = 'scheduled_agent_task_';
const DAY = 86_400_000;

// Colombia uses UTC-05:00 without daylight saving time.
export function parseBogotaDate(value: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const time = Date.parse(value + ':00-05:00');
  if (!Number.isFinite(time)) return null;
  const local = new Date(time - 5 * 3_600_000).toISOString().slice(0, 16);
  return local === value ? time : null;
}

export function nextOccurrence(previous: string, frequency: AgentTaskFrequency, now: number): string | null {
  if (frequency === 'una_vez') return null;
  const interval = (frequency === 'diaria' ? 1 : 7) * DAY;
  const start = Date.parse(previous);
  return new Date(start + Math.max(1, Math.floor((now - start) / interval) + 1) * interval).toISOString();
}

export class AgentTasksService {
  private ticking = false;
  constructor(
    private readonly store: TeamSystemStore,
    private readonly exists: (id: string) => Promise<boolean>,
    private readonly run: (id: string, instruction: string) => Promise<{ text: string }>,
  ) {}

  private key(id: string) {
    if (!/^[a-f0-9-]{36}$/.test(id)) throw new Error('Identificador de tarea inválido.');
    return PREFIX + id;
  }

  async list(agentId: string) {
    if (!this.store.isSheetsConfigured()) throw new Error('Configura Google Sheets para guardar tareas en producción.');
    if (!await this.exists(agentId)) throw new Error('Agente no encontrado.');
    return (await this.store.listSystemJsonByPrefix<ScheduledAgentTask>(PREFIX))
      .map((entry) => entry.value)
      .filter((task) => task.agentId === agentId && task.status !== 'archivada')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async create(agentId: string, input: { instruction?: unknown; date?: unknown; frequency?: unknown; consent?: unknown }, now = Date.now()) {
    if (!this.store.isSheetsConfigured()) throw new Error('Configura Google Sheets para guardar tareas en producción.');
    if (!await this.exists(agentId)) throw new Error('Agente no encontrado.');
    const instruction = typeof input.instruction === 'string' ? input.instruction.trim() : '';
    const frequency = input.frequency as AgentTaskFrequency;
    const date = typeof input.date === 'string' ? parseBogotaDate(input.date) : null;
    if (instruction.length < 3 || instruction.length > 6000 || !['una_vez', 'diaria', 'semanal'].includes(frequency) ||
        date === null || date <= now || input.consent !== true) {
      throw new Error('Indica una instrucción, una fecha futura en hora de Colombia, la frecuencia y la autorización.');
    }
    const task: ScheduledAgentTask = {
      id: randomUUID(), agentId, instruction, frequency, timezone: 'America/Bogota',
      nextRunAt: new Date(date).toISOString(), status: 'activa', createdAt: new Date(now).toISOString(),
      lastRunAt: null, lastResult: null, lastError: null,
    };
    await this.store.writeSystemJson(this.key(task.id), task);
    return task;
  }

  async change(agentId: string, id: string, action: 'pausar' | 'reanudar' | 'archivar', now = Date.now()) {
    const key = this.key(id);
    const task = await this.store.readSystemJson<ScheduledAgentTask>(key);
    if (!task || task.agentId !== agentId || task.status === 'archivada') throw new Error('Tarea no encontrada.');
    if (action === 'reanudar' && (task.status !== 'pausada' || !task.nextRunAt)) throw new Error('La tarea no se puede reanudar.');
    if (action === 'pausar' && task.status !== 'activa') throw new Error('La tarea no se puede pausar.');
    const nextRunAt = action === 'reanudar' && task.nextRunAt && Date.parse(task.nextRunAt) <= now
      ? (task.frequency === 'una_vez' ? new Date(now).toISOString() : nextOccurrence(task.nextRunAt, task.frequency, now)) : task.nextRunAt;
    const updated: ScheduledAgentTask = { ...task, claim: undefined, nextRunAt,
      status: action === 'archivar' ? 'archivada' : action === 'pausar' ? 'pausada' : nextRunAt ? 'activa' : 'completada' };
    await this.store.writeSystemJson(key, updated);
    return updated;
  }

  async tick(now = Date.now()): Promise<number> {
    if (this.ticking) return 0;
    this.ticking = true;
    try {
      const entries = await this.store.listSystemJsonByPrefix<ScheduledAgentTask>(PREFIX);
      const due = entries.map((entry) => entry.value).filter((task) =>
        task.status === 'activa' && task.nextRunAt && Date.parse(task.nextRunAt) <= now &&
        (!task.claim || Date.parse(task.claim.until) <= now)).slice(0, 3);
      let processed = 0;
      for (const task of due) {
        const key = this.key(task.id);
        const token = randomUUID();
        await this.store.writeSystemJson(key, { ...task, claim: { token, until: new Date(now + 10 * 60_000).toISOString() } });
        const claimed = await this.store.readSystemJson<ScheduledAgentTask>(key);
        if (claimed?.claim?.token !== token || claimed.status !== 'activa') continue;
        let lastResult: string | null = null;
        let lastError: string | null = null;
        try { lastResult = (await this.run(task.agentId, task.instruction)).text.slice(0, 12000); }
        catch (error) { lastError = error instanceof Error ? error.message.slice(0, 1000) : 'No se pudo ejecutar la tarea.'; }
        const latest = await this.store.readSystemJson<ScheduledAgentTask>(key);
        if (!latest || latest.claim?.token !== token || latest.status !== 'activa') continue;
        const nextRunAt = nextOccurrence(task.nextRunAt!, task.frequency, now);
        await this.store.writeSystemJson(key, { ...latest, claim: undefined, lastRunAt: new Date(now).toISOString(),
          lastResult, lastError, nextRunAt, status: nextRunAt ? 'activa' : 'completada' });
        processed++;
      }
      return processed;
    } finally { this.ticking = false; }
  }
}
