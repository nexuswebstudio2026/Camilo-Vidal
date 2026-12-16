import test from 'node:test';
import assert from 'node:assert/strict';
import type { PoliticalRecord, ProjectRecord } from './types';
import { visiblePoliticalRecords, withoutEdilProjectRecords } from './visible-content';

function political(overrides: Partial<PoliticalRecord> = {}): PoliticalRecord {
  return {
    id: '1',
    section: 'actividad_jac',
    title: 'Siembra vecinal',
    chronology_start: '2024',
    chronology_end: '',
    detail: 'Trabajo comunitario en el barrio.',
    status: 'Confirmado',
    visibility: 'publica',
    sort_order: 10,
    ...overrides,
  };
}

function project(overrides: Partial<ProjectRecord> = {}): ProjectRecord {
  return {
    id: '1',
    type: 'Nexus Web Studio',
    title: 'Sitio web',
    organization: 'Nexus Web Studio',
    chronology_start: '',
    chronology_end: '',
    status: 'En curso',
    detail: 'Sitio informativo.',
    visibility: 'publica',
    sort_order: 10,
    ...overrides,
  };
}

test('la web muestra la trayectoria JAC y la candidatura pública sin publicar etapas condicionales', () => {
  const records = [
    political(),
    political({ id: '2', section: 'aspiracion_edil', title: 'Candidato político', status: 'Aspiración futura' }),
    political({ id: '3', title: 'Presidente JAC', detail: 'Proyecta su candidatura a edil.' }),
    political({ id: '4', status: 'Aspiración futura' }),
    political({ id: '5', section: 'proyeccion_edil', title: 'Gestión condicional' }),
    political({ id: '6', section: 'aspiracion_edil', title: 'Candidato político', status: 'Etapa condicional' }),
  ];
  assert.deepEqual(visiblePoliticalRecords(records).map((r) => r.id), ['1', '2']);
});

test('la web oculta proyectos de campaña a edil y mantiene los demás', () => {
  const records = [
    project(),
    project({ id: '2', type: 'Campaña política como edil', title: 'Campaña 2027' }),
    project({ id: '3', detail: 'Apoyo a una aspiración a edil.' }),
  ];
  assert.deepEqual(withoutEdilProjectRecords(records).map((r) => r.id), ['1']);
});
