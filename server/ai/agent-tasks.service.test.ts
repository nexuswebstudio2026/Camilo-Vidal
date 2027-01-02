import test from 'node:test';
import assert from 'node:assert/strict';
import { AgentTasksService, nextOccurrence, parseBogotaDate } from './agent-tasks.service.js';
import type { TeamSystemStore } from './team-agent-store.js';

class MemoryStore implements TeamSystemStore {
  values = new Map<string, unknown>();
  isSheetsConfigured() { return true; }
  async readSystemJson<T>(key: string) { return structuredClone(this.values.get(key) ?? null) as T | null; }
  async writeSystemJson(key: string, value: unknown) { this.values.set(key, structuredClone(value)); }
  async listSystemJsonByPrefix<T>(prefix: string) {
    return [...this.values].filter(([key]) => key.startsWith(prefix)).map(([key, value]) => ({ key, value: structuredClone(value) as T }));
  }
}

test('las fechas de Colombia se validan y la recurrencia conserva la hora', () => {
  const time = parseBogotaDate('2026-12-24T19:30')!;
  assert.equal(new Date(time).toISOString(), '2026-12-25T00:30:00.000Z');
  assert.equal(parseBogotaDate('2026-02-30T19:30'), null);
  assert.equal(nextOccurrence(new Date(time).toISOString(), 'diaria', time + 1000), '2026-12-26T00:30:00.000Z');
  assert.equal(nextOccurrence(new Date(time).toISOString(), 'semanal', time + 8 * 86400000), '2027-01-08T00:30:00.000Z');
});

test('programa, aísla, pausa y ejecuta tareas autorizadas', async () => {
  const store = new MemoryStore();
  const calls: string[] = [];
  const service = new AgentTasksService(store, async (id) => ['a', 'b'].includes(id),
    async (id, instruction) => { calls.push(id + ':' + instruction); return { text: 'Resultado' }; });
  const now = Date.parse('2026-12-24T12:00:00Z');
  const input = { instruction: 'Revisar informe', date: '2026-12-24T10:00', frequency: 'diaria', consent: true };
  await assert.rejects(service.create('a', { ...input, consent: false }, now));
  await assert.rejects(service.create('missing', input, now));
  const task = await service.create('a', input, now);
  assert.equal((await service.list('b')).length, 0);
  await assert.rejects(service.change('b', task.id, 'archivar', now));
  await service.change('a', task.id, 'pausar', now);
  assert.equal(await service.tick(Date.parse(task.nextRunAt!)), 0);
  await service.change('a', task.id, 'reanudar', now);
  assert.equal(await service.tick(Date.parse(task.nextRunAt!)), 1);
  assert.deepEqual(calls, ['a:Revisar informe']);
  assert.equal(await service.tick(Date.parse(task.nextRunAt!)), 0);
  assert.equal((await service.list('a'))[0].lastResult, 'Resultado');
  await service.change('a', task.id, 'archivar', now);
  assert.equal((await service.list('a')).length, 0);
});

test('una tarea única conserva el error y no se repite', async () => {
  const service = new AgentTasksService(new MemoryStore(), async () => true, async () => { throw new Error('Sin conexión'); });
  const task = await service.create('a', { instruction: 'Revisar', date: '2026-12-24T10:00', frequency: 'una_vez', consent: true }, 0);
  await service.tick(Date.parse(task.nextRunAt!));
  const [result] = await service.list('a');
  assert.equal(result.status, 'completada');
  assert.equal(result.lastError, 'Sin conexión');
  assert.equal(result.nextRunAt, null);
  assert.equal(await service.tick(Date.now()), 0);
});
