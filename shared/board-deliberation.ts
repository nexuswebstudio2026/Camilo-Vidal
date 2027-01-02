import { TEAM_AI_ROLES } from './ai-team-roster.js';

export const BOARD_ROLE_IDS = ['agent-presidente-junta', 'agent-secretaria-junta', 'agent-tesorero', 'agent-asistente-virtual'] as const;
export const BOARD_ROLES = BOARD_ROLE_IDS.map((id) => TEAM_AI_ROLES.find((role) => role.id === id)!);
export const BOARD_MAX_ROUNDS = 3;
export type BoardVote = 'aprueba' | 'no_aprueba' | 'abstencion';
export type BoardMember = { id: string; name: string };
export type BoardTurn = { agentId: string; message: string; vote: BoardVote; round: number; createdAt: string; origin?: 'openai' | 'asistente' };
export type BoardRound = { number: number; prompt: string; createdAt: string };
export type BoardSession = { id: string; proposal: string; createdAt: string; members: BoardMember[]; rounds: BoardRound[]; turns: BoardTurn[] };

export function boardResult(session: BoardSession) {
  const round = session.rounds.at(-1)?.number ?? 1;
  const votes = new Map(session.turns.filter((turn) => turn.round === round).map((turn) => [turn.agentId, turn.vote]));
  const counts = { aprueba: 0, no_aprueba: 0, abstencion: 0 };
  for (const role of session.members) {
    const vote = votes.get(role.id);
    if (vote) counts[vote]++;
  }
  const complete = session.members.every((member) => votes.has(member.id));
  const majority = Math.floor(session.members.length / 2) + 1;
  const result = !complete ? 'pendiente' : counts.aprueba >= majority ? 'aprobada' : counts.no_aprueba >= majority ? 'no_aprobada' : 'sin_mayoria';
  return { ...counts, complete, majority, result } as const;
}
