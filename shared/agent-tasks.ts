export type AgentTaskFrequency = 'una_vez' | 'diaria' | 'semanal';

export type ScheduledAgentTask = {
  id: string;
  agentId: string;
  instruction: string;
  frequency: AgentTaskFrequency;
  timezone: 'America/Bogota';
  nextRunAt: string | null;
  status: 'activa' | 'pausada' | 'completada' | 'archivada';
  createdAt: string;
  lastRunAt: string | null;
  lastResult: string | null;
  lastError: string | null;
  claim?: { token: string; until: string };
};
