import test from 'node:test';
import assert from 'node:assert/strict';
import { TeamAgentStore, type TeamSystemStore } from './team-agent-store.js';
import { TEAM_AI_ROLES, AI_ROLE_BY_MODULE } from '../../shared/ai-team-roster.js';
import type { AiAgentProfile } from '../../shared/types.js';

class MemoryStore implements TeamSystemStore {
  values = new Map<string, unknown>();
  isSheetsConfigured() { return true; }
  async readSystemJson<T>(key: string): Promise<T | null> { return (this.values.get(key) ?? null) as T | null; }
  async writeSystemJson(key: string, value: unknown) { this.values.set(key, structuredClone(value)); }
  async listSystemJsonByPrefix<T>(prefix: string) {
    return [...this.values].filter(([key]) => key.startsWith(prefix)).map(([key, value]) => ({ key, value: value as T }));
  }
}
const profile = (id: string, name: string): AiAgentProfile => ({
  id, name, description: 'Descripción de prueba', instructions: 'Instrucciones de prueba para el agente.',
  trainingMaterial: 'Referencia existente', createdAt: '2025-01-01T00:00:00.000Z', updatedAt: '2025-01-01T00:00:00.000Z',
});

test('catálogo cubre todos los módulos y conserva perfiles personalizados anteriores', async () => {
  const memory = new MemoryStore();
  const custom = profile('agent-ceo', 'CEO personalizado');
  memory.values.set('ai_agents', [custom, profile('agent-extra', 'Perfil adicional')]);
  const store = new TeamAgentStore(memory, []);
  const list = await store.list();
  assert.equal(list.find((agent) => agent.id === custom.id)?.name, custom.name);
  assert.ok(list.some((agent) => agent.id === 'agent-extra'));
  for (const id of Object.values(AI_ROLE_BY_MODULE)) assert.ok(list.some((agent) => agent.id === id));
  assert.equal(new Set(TEAM_AI_ROLES.map((role) => role.id)).size, TEAM_AI_ROLES.length);
});

test('los perfiles web retirados no reaparecen desde el almacenamiento histórico', async () => {
  const memory = new MemoryStore();
  memory.values.set('ai_agents', [profile('agent-edw-voz', 'Voz anterior'), profile('agent-edw-github', 'GitHub anterior'), profile('agent-extra', 'Personalizado')]);
  const list = await new TeamAgentStore(memory, []).list();
  assert.ok(!list.some((agent) => agent.id === 'agent-edw-voz' || agent.id === 'agent-edw-github'));
  assert.ok(list.some((agent) => agent.id === 'agent-extra'));
  assert.ok(list.some((agent) => agent.id === 'agent-edw-ingenieria-contable-financiera'));
});

test('las escrituras esperadas conservan cambios de perfiles distintos y las versiones anteriores', async () => {
  const memory = new MemoryStore();
  const first = new TeamAgentStore(memory, []);
  const second = new TeamAgentStore(memory, []);
  await Promise.all([first.save(profile('agent-ceo', 'Primero'), 'agent-ceo'), second.save(profile('agent-tesorero', 'Segundo'), 'agent-tesorero')]);
  await first.save(profile('agent-ceo', 'Actualizado'), 'agent-ceo');
  const list = await second.list();
  assert.equal(list.find((a) => a.id === 'agent-ceo')?.name, 'Actualizado');
  assert.equal(list.find((a) => a.id === 'agent-tesorero')?.name, 'Segundo');
  assert.equal((await memory.listSystemJsonByPrefix('ai_agent_event_')).length, 3);
  await second.save(null, 'agent-ceo');
  assert.ok(!(await first.list()).some((a) => a.id === 'agent-ceo'));
});

test('un fallo de almacenamiento no confirma una escritura ni devuelve datos vacíos', async () => {
  const memory = new MemoryStore();
  memory.writeSystemJson = async () => { throw new Error('fallo de escritura'); };
  const store = new TeamAgentStore(memory, []);
  await assert.rejects(store.save(profile('agent-ceo', 'Cambio'), 'agent-ceo'), /fallo de escritura/);
  memory.readSystemJson = async () => { throw new Error('fallo de lectura'); };
  await assert.rejects(store.list(), /fallo de lectura/);
});

test('sin almacenamiento persistente se rechaza guardar', async () => {
  const memory = new MemoryStore();
  memory.isSheetsConfigured = () => false;
  const store = new TeamAgentStore(memory, []);
  assert.ok((await store.list()).length >= TEAM_AI_ROLES.length);
  await assert.rejects(store.save(profile('agent-ceo', 'Cambio'), 'agent-ceo'), /Google Sheets/);
});
