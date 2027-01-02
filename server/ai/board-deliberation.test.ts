import test from 'node:test';
import assert from 'node:assert/strict';
import { BOARD_ROLES, boardResult } from '../../shared/board-deliberation.js';
import { BoardDeliberationService, boardTurnPrompt, parseBoardReply } from './board-deliberation.js';
import type { TeamSystemStore } from './team-agent-store.js';

class MemoryStore implements TeamSystemStore {
  rows = new Map<string, unknown>();
  isSheetsConfigured() { return true; }
  async readSystemJson<T>(key: string) { return (this.rows.get(key) as T | undefined) ?? null; }
  async writeSystemJson(key: string, value: unknown) { this.rows.set(key, structuredClone(value)); }
  async listSystemJsonByPrefix<T>(prefix: string) {
    return [...this.rows].filter(([key]) => key.startsWith(prefix)).map(([key, value]) => ({ key, value: value as T }));
  }
}

test('la junta conversa por turnos, conserva votos y permite seguimiento', async () => {
  const store = new MemoryStore();
  const prompts: string[] = [];
  const service = new BoardDeliberationService(store, async (id, prompt) => {
    prompts.push(prompt);
    return { text: JSON.stringify({ message: `Análisis de ${id}`, vote: 'aprueba' }) };
  });
  let session = await service.create('Propuesta para mejorar la documentación.');
  assert.equal(boardResult(session).result, 'pendiente');
  await assert.rejects(service.addRound(session.id, 'Aclarar costos'));
  for (let index = 0; index < BOARD_ROLES.length; index++) session = await service.next(session.id, 1, index);
  assert.equal(boardResult(session).result, 'aprobada');
  assert.equal(boardResult(session).aprueba, 4);
  assert.match(prompts[1], /Análisis de agent-presidente-junta/);
  await service.next(session.id, 1, 0);
  assert.equal(prompts.length, 4);
  session = await service.addRound(session.id, 'Revisar el presupuesto antes de aprobar.');
  assert.equal(boardResult(session).result, 'pendiente');
  assert.match(boardTurnPrompt(session, BOARD_ROLES[0].id), /Revisar el presupuesto/);
  assert.equal((await service.get(session.id)).turns.length, 4);
  assert.equal((await service.list()).length, 1);
});

test('votos inválidos no se guardan y la mayoría exige tres votos', async () => {
  assert.throws(() => parseBoardReply('{"message":"ok","vote":"inventado"}'));
  assert.deepEqual(parseBoardReply('```json\n{"message":"Revisar datos","vote":"abstencion"}\n```'), { message: 'Revisar datos', vote: 'abstencion' });
  const service = new BoardDeliberationService(new MemoryStore(), async () => ({ text: 'respuesta inválida' }));
  const session = await service.create('Revisar la propuesta de prueba.');
  await assert.rejects(service.next(session.id, 1, 0));
  assert.equal((await service.get(session.id)).turns.length, 0);
  const complete = { ...session, turns: BOARD_ROLES.map((role, index) => ({ agentId: role.id, round: 1,
    createdAt: session.createdAt, message: 'Análisis', vote: index < 2 ? 'aprueba' as const : 'abstencion' as const })) };
  assert.equal(boardResult(complete).result, 'sin_mayoria');
});

test('la junta tiene cuatro cargos fijos y conserva la composición histórica', async () => {
  const store = new MemoryStore();
  const extra = { id: 'agent-gerente-desarrollo-web', name: 'Gerente', description: 'Dirige desarrollo' };
  const service = new BoardDeliberationService(store, async () => ({
    text: JSON.stringify({ message: 'Revisé la propuesta.', vote: 'aprueba' }),
  }), async () => [...BOARD_ROLES, extra]);
  await store.writeSystemJson('board_membership', [extra.id]);
  await assert.rejects(service.setMembership([extra.id]));
  const session = await service.create('Revisar el presupuesto anual.');
  assert.equal(session.members.length, 4);
  assert.ok(!session.members.some((member) => member.id === extra.id));
  assert.equal(session.members[0].id, 'agent-presidente-junta');
  const legacy = { ...session, id: 'legacy', members: [...session.members, extra] };
  await store.writeSystemJson('board_session_legacy', legacy);
  assert.equal((await service.allSessions()).find((item) => item.id === 'legacy')?.members.length, 5);
  assert.equal(boardResult(session).majority, 3);
});
