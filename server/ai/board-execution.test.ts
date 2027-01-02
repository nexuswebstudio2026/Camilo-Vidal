import test from 'node:test';
import assert from 'node:assert/strict';
import { BOARD_ROLES } from '../../shared/board-deliberation.js';
import { BoardDeliberationService } from './board-deliberation.js';
import { BoardExecutionService } from './board-execution.js';
import { approvedMinutesFolder, renderBoardMinutes } from './board-minutes.js';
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

test('actas aprobadas generan PDF y se guardan una sola vez', async () => {
  const store = new MemoryStore();
  const board = new BoardDeliberationService(store, async () => ({ text: '{"message":"De acuerdo.","vote":"aprueba"}' }));
  const folder = 'folder123456789';
  let session = await board.create('Crear actas en PDF y guardarlas en Drive.');
  assert.equal(approvedMinutesFolder(session), null);
  for (let i = 0; i < BOARD_ROLES.length; i++) session = await board.next(session.id, 1, i);
  session = await board.addRound(session.id, `La secretaria guardará cada acta en https://drive.google.com/drive/folders/${folder}`);
  for (let i = 0; i < BOARD_ROLES.length; i++) session = await board.next(session.id, 2, i);
  assert.equal(approvedMinutesFolder(session), folder);
  const pdf = await renderBoardMinutes(session, 1);
  assert.equal(pdf.subarray(0, 4).toString(), '%PDF');
  const originalFetch = globalThis.fetch;
  let uploads = 0;
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    if (url.includes('/upload/')) { uploads++; return Response.json({ id: 'file123', parents: [folder] }); }
    if (url.includes('/files?')) return Response.json({ files: [] });
    return Response.json({ mimeType: 'application/vnd.google-apps.folder', capabilities: { canAddChildren: true } });
  };
  try {
    const service = new BoardExecutionService(store, board, { getServiceAccountAccessToken: async () => 'test' });
    const result = await service.execute();
    assert.equal(result.minutes[0].status, 'guardada');
    await service.execute();
    assert.equal(uploads, 1);
  } finally { globalThis.fetch = originalFetch; }
});

test('las propuestas sin proceso quedan identificadas y no se ejecutan como actas', async () => {
  const store = new MemoryStore();
  const board = new BoardDeliberationService(store, async () => ({ text: '{"message":"De acuerdo.","vote":"aprueba"}' }));
  let session = await board.create('Crear un equipo nuevo de comunicaciones.');
  for (let i = 0; i < BOARD_ROLES.length; i++) session = await board.next(session.id, 1, i);
  const service = new BoardExecutionService(store, board, { getServiceAccountAccessToken: async () => 'test' });
  const result = await service.execute();
  assert.equal(result.minutes.length, 1);
  assert.equal(result.minutes[0].status, 'pendiente');
  assert.equal(result.unsupported.length, 1);
  assert.equal(result.orders.length, 1);
  assert.equal(result.orders[0].assignee, 'agent-gerente-desarrollo-web');
  assert.equal(result.orders[0].status, 'asignada');
  assert.equal((await service.execute()).orders.length, 1);
});

test('el acuerdo de autonomía activa el registro y permite elevar decisiones', async () => {
  const store = new MemoryStore();
  const board = new BoardDeliberationService(store, async () => ({ text: '{"message":"De acuerdo.","vote":"aprueba"}', source: 'asistente' }));
  let session = await board.create('Propongo un modelo de gestión descentralizada. Cada equipo tendrá autonomía operativa dentro de sus facultades autorizadas por la Junta.');
  const service = new BoardExecutionService(store, board, { getServiceAccountAccessToken: async () => 'test' });
  await assert.rejects(service.governance.register({ teamId: 'desarrollo', title: 'Revisar pruebas', detail: 'Organizar pruebas del módulo.', scope: 'interna' }));
  for (let i = 0; i < BOARD_ROLES.length; i++) session = await board.next(session.id, 1, i);
  const report = await service.execute();
  assert.equal(report.unsupported.length, 0);
  assert.equal((await service.governance.get()).policy?.origin, 'asistente');
  const internal = await service.governance.register({ teamId: 'desarrollo', title: 'Revisar pruebas', detail: 'Organizar pruebas del módulo.', scope: 'interna', category: 'pruebas' });
  assert.equal(internal.boardSessionId, undefined);
  const elevated = await service.governance.register({ teamId: 'inversion', title: 'Revisar presupuesto', detail: 'Solicitar ampliación del presupuesto.', scope: 'elevar', category: 'gasto' });
  assert.ok(elevated.boardSessionId);
  assert.equal((await service.governance.get()).decisions.length, 2);
  await assert.rejects(service.governance.register({ teamId: 'desarrollo', title: 'Aumentar alcance', detail: 'Solicitar un cambio de alcance.', scope: 'interna', category: 'alcance' }));
  await assert.rejects(service.governance.register({ teamId: 'desarrollo', title: 'Revisar inversión', detail: 'Revisar el análisis de inversión.', scope: 'interna', category: 'analisis' }));
  assert.equal((await service.governance.workOrders())[0].assignee, 'agent-gerente-desarrollo-web');
});

test('una reunión rechazada conserva su acta sin generar órdenes', async () => {
  const store = new MemoryStore();
  const board = new BoardDeliberationService(store, async () => ({ text: '{"message":"No hay soportes suficientes.","vote":"no_aprueba"}' }));
  let session = await board.create('Revisar la propuesta de presupuesto.');
  for (let i = 0; i < BOARD_ROLES.length; i++) session = await board.next(session.id, 1, i);
  const service = new BoardExecutionService(store, board, { getServiceAccountAccessToken: async () => 'test' });
  const report = await service.execute();
  assert.equal(report.minutes.length, 1);
  assert.equal(report.orders.length, 0);
  assert.equal((await service.pdf(session.id)).subarray(0, 4).toString(), '%PDF');
});
