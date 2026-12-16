import type { PoliticalManagementRecord, PoliticalRecord, ProjectRecord } from './types';

const EDIL_REFERENCE = /candidat|aspiraci|edil|proyecci[oó]n condicional/i;
const EDIL_SECTIONS = new Set(['proyeccion_edil', 'proyecto_edil']);

/** Detecta texto vinculado a la aspiración futura como edil. */
export function mentionsEdil(...parts: string[]): boolean {
  return EDIL_REFERENCE.test(parts.join(' '));
}

/** La trayectoria admite la candidatura y excluye las etapas condicionales. */
export function isVisiblePoliticalRecord(record: PoliticalRecord): boolean {
  if (EDIL_SECTIONS.has(record.section) || /condicional/i.test(record.status)) return false;
  if (record.section === 'aspiracion_edil') return true;
  return !mentionsEdil(record.title, record.detail, record.status);
}

/** Los proyectos de la web excluyen la campaña a edil; Sheets conserva el original. */
export function isVisibleProjectRecord(record: ProjectRecord): boolean {
  if (record.type === 'Campaña política como edil') return false;
  return !mentionsEdil(record.type, record.title, record.organization, record.detail);
}

export function visiblePoliticalRecords(records: PoliticalRecord[]): PoliticalRecord[] {
  return records.filter(isVisiblePoliticalRecord);
}

export function withoutEdilProjectRecords(records: ProjectRecord[]): ProjectRecord[] {
  return records.filter(isVisibleProjectRecord);
}

/** La sección de candidatura tiene su propio archivo de gestiones públicas. */
export function visibleManagementRecords(records: PoliticalManagementRecord[]): PoliticalManagementRecord[] {
  return records.filter((record) => record.scope === 'political' || !mentionsEdil(record.title, record.category, record.status, record.detail));
}
