export const TREASURY_REPORT_TYPES = [
  'inventarios', 'caja', 'bancos', 'compras', 'ventas', 'ingresos', 'gastos',
  'situacion-financiera', 'estado-resultados', 'auditoria',
] as const;

export type TreasuryReportType = typeof TREASURY_REPORT_TYPES[number];

export interface TreasuryReportColumn {
  key: string;
  label: string;
  money?: boolean;
}

export interface TreasuryReport {
  tipo: TreasuryReportType;
  columns: TreasuryReportColumn[];
  rows: Array<Record<string, string | number>>;
  warnings: string[];
  totals: Array<{ label: string; value: number }>;
  years: string[];
}
