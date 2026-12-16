import type { PoliticalManagementRecord, PoliticalRecord, RecordSection } from './types';

export const CANDIDATE_STAGE_PATH = '/vida-politica/candidato-politico';
export const POLITICAL_MANAGEMENT_PATH = `${CANDIDATE_STAGE_PATH}/gestiones`;
export const LEGACY_POLITICAL_MANAGEMENT_PATH = '/vida-politica/gestiones';
export const JAC_MANAGEMENT_PATH = '/vida-politica/presidente-jac/gestiones';
export const POLITICAL_STAGE_ROUTES: Partial<Record<RecordSection, string>> = {
  secretario_jac: '/vida-politica/secretario-jac',
  presidente_jac: '/vida-politica/presidente-jac',
  aspiracion_edil: CANDIDATE_STAGE_PATH,
};

export function politicalManagementPath(record: Pick<PoliticalManagementRecord, 'id' | 'scope' | 'political_record_id'>): string {
  const scope = record.scope ?? (record.political_record_id ? 'communal' : 'political');
  const base = scope === 'communal' ? JAC_MANAGEMENT_PATH : POLITICAL_MANAGEMENT_PATH;
  return `${base}/${encodeURIComponent(record.id)}`;
}

export function formatRecordChronology(
  record: Pick<PoliticalRecord, 'chronology_start' | 'chronology_end'>
): string {
  const start = record.chronology_start.trim();
  const end = record.chronology_end.trim();
  if (start && end) return `${start} – ${end}`;
  return start || end || 'Pendiente de confirmar';
}

export function formatStageYears(record: Pick<PoliticalRecord, 'chronology_start' | 'chronology_end'>): string {
  const start = record.chronology_start.match(/\b(?:19|20)\d{2}\b/)?.[0];
  const end = record.chronology_end.match(/\b(?:19|20)\d{2}\b/)?.[0];
  if (start && end) return start === end ? start : `${start} – ${end}`;
  return formatRecordChronology(record);
}
