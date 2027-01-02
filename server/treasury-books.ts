import type { TreasuryBookKind, TreasuryBookReport, TreasuryMajorReport } from '../shared/types.js';
import { normalizePucCode } from './treasury-major.js';

// El PUC colombiano separa caja (1105) de bancos (1110) e inventarios (14).
const prefixes: Record<TreasuryBookKind, string> = { caja: '1105', inventarios: '14' };

export function buildTreasuryBook(major: TreasuryMajorReport, tipo: TreasuryBookKind): TreasuryBookReport {
  const prefix = prefixes[tipo];
  const rows = major.rows.filter(row => row.codigo_puc.startsWith(prefix));
  const entries = rows.flatMap(row => row.comprobantes);
  const ids = new Set(entries.map(item => item.id));
  const vouchers = new Set(entries.map(item => item.comprobante));
  const pendingClassification = major.issues.filter(issue =>
    (issue.codigo_puc !== undefined && !normalizePucCode(issue.codigo_puc)) ||
    issue.motivo.includes('sin coincidencia en el catálogo PUC')
  );
  const pending = new Set(pendingClassification);
  const issues = major.issues.filter(issue => {
    if (pending.has(issue)) return false;
    const code = issue.codigo_puc && normalizePucCode(issue.codigo_puc);
    return issue.id === 'PUC' || Boolean(code?.startsWith(prefix)) || ids.has(issue.id) ||
      (issue.motivo.includes('Comprobante con') && vouchers.has(issue.comprobante));
  });
  return { tipo, rows, periods: major.periods, issues, pendingClassification };
}
