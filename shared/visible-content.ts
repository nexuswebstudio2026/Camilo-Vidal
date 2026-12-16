import type { PoliticalManagementRecord, PoliticalRecord, ProjectRecord } from './types';

const EDIL_REFERENCE = /candidat|aspiraci|edil|proyecci[oó]n condicional/i;
const EDIL_SECTIONS = new Set(['aspiracion_edil', 'proyeccion_edil', 'proyecto_edil']);

/** Detecta texto vinculado a la aspiración futura como edil. */
export function mentionsEdil(...parts: string[]): boolean {
  return EDIL_REFERENCE.test(parts.join(' '));
}

/** Los registros políticos de la web excluyen toda etapa edil; Sheets conserva el original. */
export function isVisiblePoliticalRecord(record: PoliticalRecord): boolean {
  if (EDIL_SECTIONS.has(record.section)) return false;
  return !mentionsEdil(record.title, record.detail, record.status);
}

/** Los proyectos de la web excluyen la campaña a edil; Sheets conserva el original. */
export function isVisibleProjectRecord(record: ProjectRecord): boolean {
  if (record.type === 'Campaña política como edil') return false;
  return !mentionsEdil(record.type, record.title, record.organization, record.detail);
}

export function withoutEdilPoliticalRecords(records: PoliticalRecord[]): PoliticalRecord[] {
  return records.filter(isVisiblePoliticalRecord);
}

export function withoutEdilProjectRecords(records: ProjectRecord[]): ProjectRecord[] {
  return records.filter(isVisibleProjectRecord);
}

/** La sección de candidatura tiene su propio archivo de gestiones públicas. */
export function visibleManagementRecords(records: PoliticalManagementRecord[]): PoliticalManagementRecord[] {
  return records.filter((record) => record.scope === 'political' || !mentionsEdil(record.title, record.category, record.status, record.detail));
}
