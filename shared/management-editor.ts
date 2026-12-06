import type { ManagementPart, PoliticalManagementRecord } from './types';

export const MANAGEMENT_EDITOR_STATES = {
  borrador: 'Borrador',
  publicada: 'Publicada',
  archivada: 'Archivada',
} as const;

export type ManagementEditorState = keyof typeof MANAGEMENT_EDITOR_STATES;

interface EditorialRecord {
  editorial_state: ManagementEditorState;
  revision: string;
}

export type ManagedPoliticalRecord = PoliticalManagementRecord & EditorialRecord;
export type ManagedPart = ManagementPart & EditorialRecord;

export interface ManagementEditorData {
  records: ManagedPoliticalRecord[];
  parts: ManagedPart[];
}

export const POLITICAL_STAGE_PATHS = {
  presidente_jac: '/vida-politica/presidente-jac',
  secretario_jac: '/vida-politica/secretario-jac',
} as const;

export type CivicStageSection = keyof typeof POLITICAL_STAGE_PATHS;

export function civicStagePath(section: string) {
  return section === 'secretario_jac' ? POLITICAL_STAGE_PATHS.secretario_jac : POLITICAL_STAGE_PATHS.presidente_jac;
}
