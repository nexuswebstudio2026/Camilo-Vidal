import type { PoliticalManagementRecord, PoliticalRecord } from './types';

export const POLITICAL_MANAGEMENT_PATH = '/vida-politica/gestiones';
export const JAC_MANAGEMENT_PATH = '/vida-politica/presidente-jac/gestiones';

export function politicalManagementPath(record: Pick<PoliticalManagementRecord, 'id' | 'political_record_id'>): string {
  const base = record.political_record_id ? JAC_MANAGEMENT_PATH : POLITICAL_MANAGEMENT_PATH;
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
