export type RecordVisibility = 'publica' | 'privada';

export type RecordSection =
  | 'secretario_jac'
  | 'presidente_jac'
  | 'actividad_jac'
  | 'aspiracion_edil'
  | 'proyeccion_edil'
  | 'proyecto_jac'
  | 'proyecto_nexus'
  | 'proyecto_edil';

export interface PoliticalRecord {
  id: string;
  section: RecordSection;
  title: string;
  chronology_start: string;
  chronology_end: string;
  detail: string;
  status: string;
  visibility: RecordVisibility;
  sort_order: number;
}

export interface CommunityManagementRecord {
  id: string;
  title: string;
  category: string;
  chronology: string;
  status: string;
  detail: string;
  visibility: RecordVisibility;
  sort_order: number;
}

export interface PoliticalManagementRecord {
  id: string;
  scope?: ManagementScope;
  political_record_id: string;
  title: string;
  category: string;
  chronology: string;
  status: string;
  detail: string;
  image_url: string;
  source_url: string;
  documentation_urls?: string[];
  city?: string;
  location?: string;
  community_role?: string;
  problem?: string;
  result?: string;
  partes?: string;
  visibility: RecordVisibility;
  sort_order: number;
}

export type ManagementScope = 'communal' | 'political';

export interface ManagementPart {
  id: string;
  management_id: string;
  title: string;
  detail: string;
  documentation_urls: string[];
  visibility: RecordVisibility;
  sort_order: number;
}

export type AcademicRecordType =
  | 'Primaria'
  | 'Bachillerato'
  | 'Pregrado'
  | 'Posgrado'
  | 'Curso'
  | 'Seminario'
  | 'Diplomado'
  | 'Área de conocimiento'
  | 'Otro';

export interface AcademicRecord {
  id: string;
  type: AcademicRecordType;
  title: string;
  institution: string;
  chronology_start: string;
  chronology_end: string;
  status: string;
  detail: string;
  support_url: string;
  support_public?: boolean;
  visibility: RecordVisibility;
  sort_order: number;
}

export type EmploymentRecordType =
  | 'Empleado'
  | 'Independiente'
  | 'Contratista'
  | 'Cargo público'
  | 'Emprendimiento'
  | 'Otro';

export type EmploymentSector = 'Público' | 'Privado' | 'Comunitario' | 'Sin clasificar';

export type ProjectRecordType =
  | 'Junta de Acción Comunal'
  | 'Nexus Web Studio'
  | 'Proyectos Web'
  | 'Politica'
  | 'Estudios'
  | 'Campaña política como edil'
  | 'Otro';

export interface ProjectRecord {
  id: string;
  type: ProjectRecordType;
  title: string;
  organization: string;
  chronology_start: string;
  chronology_end: string;
  status: string;
  detail: string;
  role?: string;
  outcome?: string;
  cover_url?: string;
  project_url?: string;
  featured?: boolean;
  visibility: RecordVisibility;
  sort_order: number;
}

export interface EmploymentRecord {
  id: string;
  type: EmploymentRecordType;
  sector: EmploymentSector;
  title: string;
  organization: string;
  chronology_start: string;
  chronology_end: string;
  status: string;
  detail: string;
  visibility: RecordVisibility;
  sort_order: number;
}

export interface TreasuryIncomeRecord {
  id: string;
  fecha_ingreso: string;
  descripcion: string;
  equipo_categoria: string;
  tipo_ingreso: string;
  monto: string;
  metodo_pago: string;
  responsable: string;
  soporte_url: string;
  observaciones: string;
  estado: string;
}

export interface TreasuryExpenseRecord {
  id: string;
  fecha_gasto: string;
  descripcion: string;
  equipo_categoria: string;
  tipo_gasto: string;
  monto: string;
  metodo_pago: string;
  responsable: string;
  soporte_url: string;
  observaciones: string;
  estado: string;
}

export interface TreasuryAccountRecord {
  id: string;
  fecha_emision: string;
  fecha_vencimiento: string;
  tercero: string;
  descripcion: string;
  equipo_categoria: string;
  monto: string;
  saldo_pendiente: string;
  responsable: string;
  soporte_url: string;
  observaciones: string;
  estado: string;
}

export interface TreasuryLedgerRecord {
  id: string;
  fecha: string;
  comprobante: string;
  descripcion: string;
  tipo?: string;
  codigo_puc: string;
  cuenta_contable: string;
  detalle: string;
  debito: string;
  credito: string;
  tercero: string;
  soporte_url: string;
  observaciones: string;
  estado: string;
}

export interface TreasuryMajorRow {
  fecha: string;
  periodo: string;
  codigo_puc: string;
  cuenta_contable: string;
  saldo_inicial_debito: number;
  saldo_inicial_credito: number;
  movimientos_debito: number;
  movimientos_credito: number;
  nuevo_saldo_debito: number;
  nuevo_saldo_credito: number;
  comprobantes: Array<{ id: string; fecha: string; comprobante: string; descripcion: string; debito: number; credito: number; inicial: boolean; soporte_url?: string }>;
}

export interface TreasuryMajorReport {
  rows: TreasuryMajorRow[];
  periods: string[];
  issues: Array<{ id: string; comprobante: string; fecha: string; motivo: string; codigo_puc?: string }>;
}

export type TreasuryBookKind = 'caja' | 'inventarios';

export interface TreasuryBookReport extends TreasuryMajorReport {
  tipo: TreasuryBookKind;
  pendingClassification: TreasuryMajorReport['issues'];
}

export interface SocialLinkItem {
  id: string;
  network: 'Facebook' | 'Instagram' | 'X' | 'TikTok' | 'Threads' | 'YouTube' | 'WhatsApp' | string;
  label: string;
  url: string;
  enabled: boolean;
}

export interface SiteSettings {
  socialLinks: SocialLinkItem[];
  projects: {
    jacSummary: string;
    nexusSummary: string;
  };
  personalNote: string;
  authorizedPhotoUrl: string;
  authorizedPhotoCaption: string;
  christmas: {
    enabled: boolean;
    start: string;
    end: string;
  };
}

export interface AuditReport {
  id: string;
  createdAt: string;
  model: string;
  includedFiles: string[];
  excludedPatterns: string[];
  markdownReport: string;
  status: 'completado' | 'error';
  errorMessage?: string;
}

export interface AutomationTask {
  id: string;
  name: string;
  type: 'auditoria_sitio' | 'sincronizacion_sheets' | 'revision_libro_diario';
  cronLabel: string;
  intervalMinutes: number;
  timezone: string;
  status: 'activa' | 'pausada';
  lastRunAt: string | null;
  nextRunAt: string | null;
  lastResult: string | null;
  lastError: string | null;
}

export interface TreasuryRoutingProposal {
  id: string;
  ledgerId: string;
  fecha: string;
  descripcion: string;
  monto: string;
  cuenta_contable: string;
  codigo_puc: string;
  tercero: string;
  soporte_url: string;
  observaciones: string;
  suggestedTarget: 'ingresos' | 'gastos';
  reason: string;
  status: 'pendiente' | 'aprobado' | 'rechazado';
  createdAt: string;
  approvedAt?: string | null;
  approvedBy?: string | null;
  targetRecordId?: string | null;
}

export interface TreasuryNotification {
  id: string;
  fecha_revision: string;
  modulo: string;
  hoja: string;
  fecha_movimiento: string;
  detalle: string;
  estado: 'notificacion' | 'aprobado' | 'rechazado';
  creado_en: string;
  resuelto_en: string;
}

export interface AiAgentProfile {
  id: string;
  name: string;
  description: string;
  instructions: string;
  trainingMaterial: string;
  createdAt: string;
  updatedAt: string;
}

export interface SheetsStatusInfo {
  configured: boolean;
  source: 'google-sheets' | 'local-store';
  spreadsheetIdMasked: string | null;
  sheetName: string;
  lastSyncAt: string | null;
  cacheBehavior: string;
  lastError: string | null;
  headers: string[];
}

export interface AuthSessionState {
  authenticated: boolean;
  username: string | null;
  needsInitialSetup: boolean;
  envConfigured: boolean;
  kind?: 'admin' | 'tesoreria';
  role?: string | null;
  displayName?: string | null;
  permissions?: {
    canCreate: boolean;
    canRead: boolean;
    canUpdate: boolean;
    canDelete: boolean;
  } | null;
}
