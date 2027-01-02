import { randomUUID } from 'node:crypto';
import { TEAM_AI_ROLES } from '../../shared/ai-team-roster.js';
import { RETIRED_WEB_AGENT_IDS } from '../../shared/work-team-specialists.js';
import type { AiAgentProfile } from '../../shared/types.js';

export interface TeamSystemStore {
  isSheetsConfigured(): boolean;
  readSystemJson<T>(key: string): Promise<T | null>;
  writeSystemJson(key: string, value: unknown): Promise<void>;
  listSystemJsonByPrefix<T>(prefix: string): Promise<Array<{ key: string; value: T }>>;
}

type AgentEvent = { agentId: string; at: string; revision: number; profile: AiAgentProfile | null };
const EVENT_PREFIX = 'ai_agent_event_';

export class TeamAgentStore {
  constructor(private readonly store: TeamSystemStore, private readonly defaults: AiAgentProfile[], private readonly local: TeamSystemStore | null = null) {}

  async list(): Promise<AiAgentProfile[]> {
    const epoch = '2026-01-01T00:00:00.000Z';
    const byId = new Map(this.defaults.map((agent) => [agent.id, agent]));
    for (const role of TEAM_AI_ROLES) {
      if (!byId.has(role.id)) byId.set(role.id, {
        ...role, trainingMaterial: '', createdAt: epoch, updatedAt: epoch,
      });
    }
    if (this.local && this.local !== this.store) {
      const local = await this.local.readSystemJson<AiAgentProfile[]>("ai_agents");
      if (local !== null && !Array.isArray(local)) throw new Error("Los perfiles locales tienen un formato inválido.");
      for (const agent of local || []) {
        if (!agent || typeof agent.id !== "string") throw new Error("Hay un perfil local inválido.");
        byId.set(agent.id, agent);
      }
    }
    if (!this.store.isSheetsConfigured()) return [...byId.values()].filter((agent) => !RETIRED_WEB_AGENT_IDS.has(agent.id));
    const legacy = await this.store.readSystemJson<AiAgentProfile[]>("ai_agents");
    const events = await this.store.listSystemJsonByPrefix<AgentEvent>(EVENT_PREFIX);
    if (legacy !== null && !Array.isArray(legacy)) throw new Error('Los perfiles guardados tienen un formato inválido.');
    for (const agent of legacy || []) {
      if (!agent || typeof agent.id !== 'string') throw new Error('Hay un perfil guardado inválido.');
      byId.set(agent.id, agent);
    }
    for (const { value } of events) {
      if (!value || typeof value.agentId !== "string" || typeof value.at !== "string" || !Number.isSafeInteger(value.revision) || value.revision < 1 ||
          (value.profile !== null && (!value.profile || value.profile.id !== value.agentId))) {
        throw new Error("Hay una versión de perfil guardada inválida.");
      }
    }
    events.sort((a, b) => a.value.revision - b.value.revision || a.value.at.localeCompare(b.value.at) || a.key.localeCompare(b.key));
    for (const { value } of events) {
      if (!value || typeof value.agentId !== 'string' || typeof value.at !== 'string' ||
          (value.profile !== null && (!value.profile || value.profile.id !== value.agentId))) {
        throw new Error('Hay una versión de perfil guardada inválida.');
      }
      if (value.profile === null) byId.delete(value.agentId);
      else byId.set(value.agentId, value.profile);
    }
    return [...byId.values()].filter((agent) => !RETIRED_WEB_AGENT_IDS.has(agent.id));
  }

  async save(profile: AiAgentProfile | null, agentId: string): Promise<void> {
    if (!this.store.isSheetsConfigured()) {
      throw new Error('Configura Google Sheets para guardar perfiles de forma persistente.');
    }
    const events = await this.store.listSystemJsonByPrefix<AgentEvent>(EVENT_PREFIX);
    const revision = Math.max(0, ...events.filter(({ value }) => value.agentId === agentId).map(({ value }) => value.revision)) + 1;
    const event: AgentEvent = { agentId, at: new Date().toISOString(), revision, profile };
    await this.store.writeSystemJson(EVENT_PREFIX + randomUUID(), event);
  }
}
