import assert from 'node:assert/strict';
import test from 'node:test';
import { AI_ROLE_BY_MODULE, TEAM_AI_ROLES } from './ai-team-roster';
import { ADDITIONAL_WORK_TEAMS } from './additional-work-teams';
import { RETIRED_WEB_AGENT_IDS, TEAM_SPECIALISTS } from './work-team-specialists';

test('el catálogo de especialistas cubre los nueve equipos de la barra lateral', () => {
  const counts = new Map<string, number>();
  for (const member of TEAM_SPECIALISTS) {
    counts.set(member.team, (counts.get(member.team) || 0) + 1);
    assert.equal(AI_ROLE_BY_MODULE[member.module], member.id);
    assert.equal(TEAM_AI_ROLES.find((role) => role.id === member.id)?.name, member.name);
  }
  assert.deepEqual(Object.fromEntries(counts), {
    'contable-financiero': 7, 'campana-politica': 8, 'inversion-trading': 7,
    comunal: 12, juridico: 11, 'desarrollo-web': 5, comunicaciones: 8, esoterico: 9, marketing: 8,
  });
  assert.equal(new Set(TEAM_SPECIALISTS.map((member) => member.id)).size, 75);
  assert.equal(new Set(TEAM_SPECIALISTS.map((member) => member.path)).size, 75);
  assert.equal(new Set(TEAM_SPECIALISTS.map((member) => member.module)).size, 75);
  assert.ok(TEAM_AI_ROLES.every((role) => !RETIRED_WEB_AGENT_IDS.has(role.id)));
});

test('desarrollo web dispone de un ingeniero de sistemas por área', () => {
  for (const area of ['contable-financiera', 'campana-politica', 'inversion', 'comunal', 'juridica']) {
    const member = TEAM_SPECIALISTS.find((item) => item.module === `edw_agente_ingenieria_${area.replace(/-/g, '_')}`);
    assert.ok(member, area);
    assert.match(member.name, /^Ingeniero de Sistemas - /);
    assert.equal(AI_ROLE_BY_MODULE[member.module], member.id);
  }
});

test('los seis equipos adicionales tienen un gerente y un módulo únicos', () => {
  assert.equal(ADDITIONAL_WORK_TEAMS.length, 6);
  assert.equal(new Set(ADDITIONAL_WORK_TEAMS.map((team) => team.slug)).size, 6);
  assert.equal(new Set(ADDITIONAL_WORK_TEAMS.map((team) => team.module)).size, 6);
  for (const team of ADDITIONAL_WORK_TEAMS) {
    assert.equal(AI_ROLE_BY_MODULE[team.module], team.id);
    assert.equal(TEAM_AI_ROLES.find((role) => role.id === team.id)?.name, team.manager);
  }
});

test('las gerencias conservan sus identificadores y muestran el nombre del equipo', () => {
  const names = new Map(TEAM_AI_ROLES.map((role) => [role.id, role.name]));
  assert.equal(names.get('agent-gerente-contable-financiero'), 'Gerente del Equipo Contable y Financiero');
  assert.equal(names.get('agent-gerente-inversion'), 'Gerente del Equipo de Inversión');
  assert.equal(names.get('agent-gerente-desarrollo-web'), 'Gerente del Equipo de Desarrollo Web');
});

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
