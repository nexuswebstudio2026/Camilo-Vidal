import { randomUUID } from 'node:crypto';
import { BOARD_DECISION_CATEGORIES, GOVERNED_TEAMS, TEAM_DECISION_CATEGORIES, type GovernancePolicy, type TeamDecision, type TeamWorkOrder } from '../../shared/team-governance.js';
import type { BoardSession } from '../../shared/board-deliberation.js';
import { approvedBoardRounds, isMinutesRound } from './board-minutes.js';
import type { BoardDeliberationService } from './board-deliberation.js';
import type { TeamSystemStore } from './team-agent-store.js';

export function isGovernanceRound(session: BoardSession, number: number): boolean {
  const text = (session.rounds.find((r) => r.number === number)?.prompt || session.proposal)
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  return text.includes('gestion descentralizada') && text.includes('autonomia operativa') &&
    text.includes('junta') && text.includes('facultades');
}

export class BoardGovernanceService {
  constructor(private readonly store: TeamSystemStore, private readonly board: BoardDeliberationService) {}

  async activate(sessions: BoardSession[]) {
    const existing = await this.store.readSystemJson<GovernancePolicy>('board_governance_policy');
    if (existing) { await this.assignWebOrder(existing); return; }
    for (const session of sessions) {
      const round = approvedBoardRounds(session).find((r) => isGovernanceRound(session, r.number));
      if (!round) continue;
      const turns = session.turns.filter((t) => t.round === round.number);
      const policy: GovernancePolicy = { sessionId: session.id, round: round.number, activatedAt: new Date().toISOString(),
        origin: turns.some((t) => t.origin === 'asistente') ? 'asistente' : 'openai' };
      await this.store.writeSystemJson('board_governance_policy', policy);
      await this.assignWebOrder(policy);
      return;
    }
  }

  private async assignWebOrder(policy: GovernancePolicy) {
    const key = 'team_work_order_governance_' + policy.sessionId;
    if (await this.store.readSystemJson(key)) return;
    const order: TeamWorkOrder = { id: key, assignee: 'agent-gerente-desarrollo-web', sessionId: policy.sessionId,
      title: 'Implementar la autonomía operativa de los equipos', status: 'asignada', assignedAt: new Date().toISOString(),
      instructions: 'Aplicar el acuerdo de gestión descentralizada en el panel. Registrar decisiones internas dentro de las facultades de cada equipo, elevar cambios de alcance, gastos adicionales e impactos entre equipos a la Junta, y conservar el seguimiento.' };
    await this.store.writeSystemJson(key, order);
  }

  async executeGovernanceOrder() {
    const policy = await this.store.readSystemJson<GovernancePolicy>('board_governance_policy');
    if (!policy) return;
    await this.assignWebOrder(policy);
    const key = 'team_work_order_governance_' + policy.sessionId;
    const order = await this.store.readSystemJson<TeamWorkOrder>(key);
    if (!order || order.status === 'implementada') return;
    await this.store.writeSystemJson(key, { ...order, status: 'implementada', completedBy: 'sistema',
      completedAt: new Date().toISOString(),
      evidence: ['Política de autonomía activada y disponible en el panel de equipos.',
        'Registro de decisiones internas y elevación a la Junta habilitados.'] });
  }

  async assignApprovedOrders(sessions: BoardSession[], savedMinutes: Set<string>) {
    const policy = await this.store.readSystemJson<GovernancePolicy>('board_governance_policy');
    for (const session of sessions) {
      for (const round of approvedBoardRounds(session)) {
        if (policy?.sessionId === session.id && policy.round === round.number && isGovernanceRound(session, round.number)) continue;
        const key = `team_work_order_board_${session.id}_${round.number}`;
        const existing = await this.store.readSystemJson<TeamWorkOrder>(key);
        const minutesDone = isMinutesRound(session, round.number) && savedMinutes.has(session.id);
        if (existing) {
          if (minutesDone && existing.status === 'asignada') await this.store.writeSystemJson(key, {
            ...existing, status: 'implementada', completedAt: new Date().toISOString(),
            completedBy: 'sistema', evidence: ['Acta PDF confirmada en Google Drive.'],
          });
          continue;
        }
        const proposal = round.prompt || session.proposal;
        const order: TeamWorkOrder = { id: key, assignee: 'agent-gerente-desarrollo-web', sessionId: session.id,
          round: round.number, title: 'Ejecutar acuerdo de Junta Directiva',
          instructions: proposal, status: minutesDone ? 'implementada' : 'asignada', assignedAt: new Date().toISOString(),
          ...(minutesDone ? { completedAt: new Date().toISOString(), completedBy: 'sistema' as const, evidence: ['Acta PDF confirmada en Google Drive.'] } : {}) };
        await this.store.writeSystemJson(key, order);
      }
    }
  }

  async workOrders(): Promise<TeamWorkOrder[]> {
    return (await this.store.listSystemJsonByPrefix<TeamWorkOrder>('team_work_order_')).map((r) => r.value);
  }

  async completeWebOrder(evidence: string[]) {
    const policy = await this.store.readSystemJson<GovernancePolicy>('board_governance_policy');
    if (!policy || !evidence.length) throw new Error('Falta el acuerdo o la evidencia de verificación.');
    await this.assignWebOrder(policy);
    const key = 'team_work_order_governance_' + policy.sessionId;
    const order = await this.store.readSystemJson<TeamWorkOrder>(key);
    if (!order) throw new Error('No se encontró la tarea asignada.');
    await this.store.writeSystemJson(key, { ...order, status: 'implementada', completedAt: new Date().toISOString(), completedBy: 'asistente', evidence });
  }

  async get() {
    const [policy, rows] = await Promise.all([
      this.store.readSystemJson<GovernancePolicy>('board_governance_policy'),
      this.store.listSystemJsonByPrefix<TeamDecision>('team_governance_decision_'),
    ]);
    return { policy, teams: GOVERNED_TEAMS, decisions: rows.map((r) => r.value).sort((a, b) => b.createdAt.localeCompare(a.createdAt)) };
  }

  async register(input: { teamId?: unknown; title?: unknown; detail?: unknown; scope?: unknown; category?: unknown }): Promise<TeamDecision> {
    if (!await this.store.readSystemJson('board_governance_policy')) throw new Error('El modelo de autonomía aún no está activo.');
    const team = GOVERNED_TEAMS.find((t) => t.id === input.teamId);
    const title = typeof input.title === 'string' ? input.title.trim() : '';
    const detail = typeof input.detail === 'string' ? input.detail.trim() : '';
    if (!team || title.length < 5 || title.length > 150 || detail.length < 10 || detail.length > 1500 ||
        (input.scope !== 'interna' && input.scope !== 'elevar')) throw new Error('Revisa el equipo, el título, el detalle y el alcance.');
    const internal = TEAM_DECISION_CATEGORIES[team.id].some((c) => c.id === input.category);
    const elevated = BOARD_DECISION_CATEGORIES.some((c) => c.id === input.category);
    if ((!internal && !elevated) || (internal && input.scope !== 'interna') || (elevated && input.scope !== 'elevar')) {
      throw new Error('Selecciona una categoría compatible con las facultades del equipo.');
    }
    const decision: TeamDecision = { id: randomUUID(), teamId: team.id, title, detail, category: String(input.category), scope: input.scope, createdAt: new Date().toISOString() };
    if (decision.scope === 'elevar') {
      const meeting = await this.board.create(`${team.name} solicita decisión de la Junta: ${title}\n\n${detail}`);
      decision.boardSessionId = meeting.id;
    }
    await this.store.writeSystemJson('team_governance_decision_' + decision.id, decision);
    return decision;
  }
}
