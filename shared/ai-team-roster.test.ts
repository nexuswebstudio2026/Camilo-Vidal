import assert from 'node:assert/strict';
import test from 'node:test';
import { AI_ROLE_BY_MODULE, TEAM_AI_ROLES } from './ai-team-roster';
import { BOARD_ROLE_IDS } from './board-deliberation';

test('cada módulo de la junta y de los equipos apunta a un perfil único existente', () => {
  const ids = TEAM_AI_ROLES.map((role) => role.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of Object.values(AI_ROLE_BY_MODULE)) assert.ok(ids.includes(id), id);
  assert.equal(new Set(Object.entries(AI_ROLE_BY_MODULE)
    .filter(([module]) => /^jd_agente_/.test(module)).map(([, id]) => id)).size, 7);
  assert.equal(AI_ROLE_BY_MODULE.jd_agente_contable, AI_ROLE_BY_MODULE.ecf_agente_gerente);
  assert.equal(AI_ROLE_BY_MODULE.jd_agente_inversion, AI_ROLE_BY_MODULE.eit_agente_gerente);
  assert.equal(AI_ROLE_BY_MODULE.jd_agente_desarrollo, AI_ROLE_BY_MODULE.edw_agente_gerente);
});

test("la junta tiene cuatro cargos fijos y no incluye CEO", () => {
  assert.equal(BOARD_ROLE_IDS.length, 4);
  assert.equal(new Set(BOARD_ROLE_IDS).size, 4);
  for (const id of BOARD_ROLE_IDS) assert.ok(TEAM_AI_ROLES.some((role) => role.id === id));
  assert.ok(!TEAM_AI_ROLES.some((role) => role.id === "agent-ceo"));
});
