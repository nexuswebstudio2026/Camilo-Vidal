export const GOVERNED_TEAMS = [
  { id: 'contable', name: 'Equipo Contable y Financiero' },
  { id: 'inversion', name: 'Equipo de Inversión y Trading' },
  { id: 'desarrollo', name: 'Equipo de Desarrollo Web' },
] as const;
export type GovernedTeamId = typeof GOVERNED_TEAMS[number]['id'];

export type GovernancePolicy = { sessionId: string; round: number; activatedAt: string; origin: 'asistente' | 'openai' };
export const TEAM_DECISION_CATEGORIES = {
  contable: [{ id: 'conciliacion', name: 'Conciliación y revisión de registros' }, { id: 'soportes', name: 'Revisión de soportes' }, { id: 'informes', name: 'Preparación de informes' }],
  inversion: [{ id: 'analisis', name: 'Análisis de inversiones' }, { id: 'escenarios', name: 'Comparación de escenarios' }, { id: 'seguimiento', name: 'Seguimiento de indicadores' }],
  desarrollo: [{ id: 'correccion', name: 'Corrección técnica dentro del alcance' }, { id: 'pruebas', name: 'Organización de pruebas' }, { id: 'documentacion', name: 'Documentación técnica' }],
} as const;
export const BOARD_DECISION_CATEGORIES = [
  { id: 'alcance', name: 'Cambio de alcance o política' }, { id: 'gasto', name: 'Gasto adicional o compromiso económico' },
  { id: 'impacto', name: 'Impacto en otro equipo' }, { id: 'riesgo', name: 'Riesgo crítico o facultad no definida' },
] as const;
export type TeamDecision = { id: string; teamId: string; title: string; detail: string; category?: string; scope: 'interna' | 'elevar'; createdAt: string; boardSessionId?: string };
export type TeamWorkOrder = { id: string; assignee: string; sessionId: string; title: string; instructions: string;
  status: 'asignada' | 'implementada'; round?: number; assignedAt: string; completedAt?: string; completedBy?: 'asistente' | 'sistema'; evidence?: string[] };
