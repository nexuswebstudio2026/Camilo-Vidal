import type { TreasuryLedgerRecord } from '../shared/types.js';
import type { TreasuryReport, TreasuryReportType } from '../shared/treasury-reports.js';

/** COP amounts may be stored as plain numbers or with Colombian/US separators. */
export function parseCopAmount(raw: string): number | null {
  let value = String(raw ?? '').trim().replace(/^(?:COP\s*\$?|\$)\s*/i, '').replace(/\s/g, '');
  if (!value) return 0;
  if (!/^-?\d[\d.,]*$/.test(value)) return null;
  const negative = value.startsWith('-');
  if (negative) value = value.slice(1);
  const dot = value.lastIndexOf('.');
  const comma = value.lastIndexOf(',');
  if (dot >= 0 && comma >= 0) {
    const decimal = dot > comma ? '.' : ',';
    const grouping = decimal === '.' ? ',' : '.';
    const [whole, fraction, extra] = value.split(decimal);
    if (extra !== undefined || !/^\d{1,2}$/.test(fraction || '') ||
        !new RegExp(`^\\d{1,3}(?:\\${grouping}\\d{3})+$`).test(whole)) return null;
    value = whole.split(grouping).join('') + '.' + fraction;
  } else if (dot >= 0 || comma >= 0) {
    const separator = dot >= 0 ? '.' : ',';
    const parts = value.split(separator);
    if (parts.length === 2 && /^\d{1,2}$/.test(parts[1])) {
      value = parts[0] + '.' + parts[1];
    } else if (/^\d{1,3}$/.test(parts[0]) && parts.slice(1).every((p) => /^\d{3}$/.test(p))) {
      value = parts.join('');
    } else return null;
  }
  const amount = Number(value) * (negative ? -1 : 1);
  return Number.isFinite(amount) && Math.abs(amount) <= Number.MAX_SAFE_INTEGER / 100 ? amount : null;
}

function recordYear(date: string): string {
  const iso = String(date || '').trim().match(/^(\d{4})-\d{2}-\d{2}/);
  const dmy = String(date || '').trim().match(/^\d{1,2}[/-]\d{1,2}[/-](\d{4})/);
  return iso?.[1] || dmy?.[1] || '';
}

const movementColumns: TreasuryReport['columns'] = [
  { key: 'fecha', label: 'Fecha' }, { key: 'comprobante', label: 'Comprobante' },
  { key: 'codigo', label: 'Código PUC' }, { key: 'cuenta', label: 'Cuenta' },
  { key: 'descripcion', label: 'Descripción' }, { key: 'debito', label: 'Débito', money: true },
  { key: 'credito', label: 'Crédito', money: true },
];

const prefixes: Partial<Record<TreasuryReportType, string[]>> = {
  inventarios: ['14'], caja: ['1105'], bancos: ['1110'], compras: ['62'],
  ventas: ['41'], ingresos: ['4'], gastos: ['5'],
};

/** Comprobación preliminar por fecha y comprobante. No sustituye una auditoría profesional. */
function buildLedgerAudit(records: TreasuryLedgerRecord[], year?: string): TreasuryReport {
  const years = [...new Set(records.map((record) => recordYear(record.fecha)).filter(Boolean))].sort().reverse();
  const groups = new Map<string, { fecha: string; comprobante: string; debit: number; credit: number; issues: string[] }>();
  for (const record of records) {
    if (year && recordYear(record.fecha) !== year) continue;
    if (!['registrado', 'registrada', 'aprobado', 'aprobada', 'contabilizado', 'contabilizada']
      .includes(String(record.estado || 'Registrado').trim().toLowerCase())) continue;
    const date = String(record.fecha || '').trim();
    const voucher = String(record.comprobante || '').trim();
    const key = JSON.stringify([date, voucher || `sin-comprobante-${record.id}`]);
    const group = groups.get(key) || { fecha: date || 'Sin fecha', comprobante: voucher || 'Sin comprobante', debit: 0, credit: 0, issues: [] };
    const debit = parseCopAmount(record.debito);
    const credit = parseCopAmount(record.credito);
    if (!date || !voucher) group.issues.push('Falta fecha o comprobante.');
    if (!/^\d{2,10}$/.test(String(record.codigo_puc || '').trim())) group.issues.push('Código PUC inválido.');
    if (debit === null || credit === null || debit < 0 || credit < 0) group.issues.push('Importe inválido.');
    else {
      group.debit += Math.round(debit * 100);
      group.credit += Math.round(credit * 100);
    }
    groups.set(key, group);
  }
  const rows = [...groups.values()].flatMap((group) => {
    if (group.debit !== group.credit) group.issues.push('Débitos y créditos no coinciden.');
    return group.issues.length ? [{
      fecha: group.fecha, comprobante: group.comprobante, debito: group.debit / 100,
      credito: group.credit / 100, hallazgo: [...new Set(group.issues)].join(' '),
    }] : [];
  });
  return {
    tipo: 'auditoria', years, rows,
    columns: [{ key: 'fecha', label: 'Fecha' }, { key: 'comprobante', label: 'Comprobante' },
      { key: 'debito', label: 'Débitos', money: true }, { key: 'credito', label: 'Créditos', money: true },
      { key: 'hallazgo', label: 'Hallazgo' }],
    totals: [],
    warnings: [
      'Revisión automática del libro diario por fecha y comprobante. Verifica sumas, códigos e información básica.',
      'No comprueba soportes, conciliaciones ni la autenticidad de los registros.',
      `${groups.size} comprobante(s) revisados, ${rows.length} con hallazgos.`,
    ],
  };
}

export function buildTreasuryReport(tipo: TreasuryReportType, records: TreasuryLedgerRecord[], year?: string): TreasuryReport {
  if (tipo === 'auditoria') return buildLedgerAudit(records, year);
  const years = [...new Set(records.map((r) => recordYear(r.fecha)).filter(Boolean))].sort().reverse();
  const warnings = [
    'Fuente: movimientos del libro diario. Los resultados dependen de la integridad de los registros y del código PUC.',
    'Vista de consulta. Verifica soportes, saldos iniciales, ajustes y cierres antes de emitir estados financieros.',
  ];
  if (!year) warnings.push('Se muestran todos los años disponibles. Selecciona un año para analizar un período.');
  if (tipo === 'compras') warnings.push('El grupo 62 refleja compras de mercancías y materiales según el PUC. Puede haber adquisiciones registradas en otras cuentas.');
  if (tipo === 'ventas') warnings.push('El grupo 41 incluye ingresos operacionales, incluidos servicios. No identifica por sí solo facturas de venta.');
  if (tipo === 'inventarios') warnings.push('El grupo 14 muestra movimientos contables de inventarios. No sustituye el conteo ni la valoración física.');
  if (tipo === 'caja' || tipo === 'bancos') warnings.push('Se muestran movimientos del grupo PUC correspondiente. Verifica los saldos iniciales y las conciliaciones.');
  if (tipo === 'ingresos') warnings.push('La clase 4 representa ingresos contables. No equivale necesariamente a entradas de efectivo.');
  if (tipo === 'gastos') warnings.push('La clase 5 no incluye todos los costos de las clases 6 y 7.');
  if (tipo === 'situacion-financiera' && year) warnings.push('El corte incluye los movimientos hasta el año seleccionado, incluidos años anteriores.');

  let invalid = 0;
  let excluded = 0;
  let missingYear = 0;
  const valid: Array<{ record: TreasuryLedgerRecord; debit: number; credit: number; code: string }> = [];
  for (const record of records) {
    const state = String(record.estado || 'Registrado').trim().toLowerCase();
    if (!['registrado', 'registrada', 'aprobado', 'aprobada', 'contabilizado', 'contabilizada'].includes(state)) {
      excluded++;
      continue;
    }
    const code = String(record.codigo_puc || '').trim();
    const debit = parseCopAmount(record.debito);
    const credit = parseCopAmount(record.credito);
    if (!/^\d{2,10}$/.test(code) || debit === null || credit === null || debit < 0 || credit < 0) {
      invalid++;
      continue;
    }
    const recordYearValue = recordYear(record.fecha);
    if (!recordYearValue) missingYear++;
    if (year && (tipo === 'situacion-financiera'
      ? !recordYearValue || recordYearValue > year
      : recordYearValue !== year)) continue;
    valid.push({ record, debit, credit, code });
  }
  if (invalid) warnings.push(`${invalid} movimiento(s) se omitieron por código PUC o valores inválidos.`);
  if (excluded) warnings.push(`${excluded} movimiento(s) se omitieron por estado no contabilizado.`);
  if (missingYear) warnings.push(`${missingYear} movimiento(s) tienen fecha sin año reconocido y se excluyen al filtrar por año.`);

  const filter = prefixes[tipo];
  if (filter) {
    const matched = valid.filter((v) => filter.some((prefix) => v.code.startsWith(prefix)));
    return {
      tipo, years, warnings, columns: movementColumns,
      rows: matched.map(({ record, code, debit, credit }) => ({
        fecha: record.fecha, comprobante: record.comprobante, codigo: code,
        cuenta: record.cuenta_contable, descripcion: record.descripcion, debito: debit, credito: credit,
      })),
      totals: matched.length ? [
        { label: 'Débitos', value: matched.reduce((sum, v) => sum + v.debit, 0) },
        { label: 'Créditos', value: matched.reduce((sum, v) => sum + v.credit, 0) },
      ] : [],
    };
  }

  const position = tipo === 'situacion-financiera';
  const categories: Record<string, string> = position
    ? { '1': 'Activos', '2': 'Pasivos', '3': 'Patrimonio' }
    : { '4': 'Ingresos', '5': 'Gastos', '6': 'Costos de ventas', '7': 'Costos de producción' };
  if (position) warnings.push('El patrimonio puede requerir el resultado del período y ajustes de cierre. Esta consulta no certifica que el balance cuadre.');
  else warnings.push('Los ingresos y costos corresponden a movimientos registrados. Los asientos de cierre pueden alterar el resultado mostrado.');
  const accounts = new Map<string, { codigo: string; cuenta: string; debit: number; credit: number }>();
  for (const { record, code, debit, credit } of valid) {
    if (!categories[code[0]]) continue;
    const account = accounts.get(code) || { codigo: code, cuenta: record.cuenta_contable || 'Sin nombre', debit: 0, credit: 0 };
    account.debit += debit;
    account.credit += credit;
    accounts.set(code, account);
  }
  const totalsByClass = new Map<string, number>();
  const rows = [...accounts.values()].sort((a, b) => a.codigo.localeCompare(b.codigo)).map((a) => {
    const category = a.codigo[0];
    const creditNature = position ? category !== '1' : category === '4';
    const saldo = creditNature ? a.credit - a.debit : a.debit - a.credit;
    totalsByClass.set(category, (totalsByClass.get(category) || 0) + saldo);
    return { categoria: categories[category], codigo: a.codigo, cuenta: a.cuenta, debito: a.debit, credito: a.credit, saldo };
  });
  const totals = [...totalsByClass].map(([category, value]) => ({ label: categories[category], value }));
  if (!position && rows.length) {
    const result = (totalsByClass.get('4') || 0) - (totalsByClass.get('5') || 0) -
      (totalsByClass.get('6') || 0) - (totalsByClass.get('7') || 0);
    totals.push({ label: 'Resultado provisional', value: result });
  }
  return {
    tipo, years, warnings, rows, totals,
    columns: [{ key: 'categoria', label: 'Clase' }, { key: 'codigo', label: 'Código PUC' },
      { key: 'cuenta', label: 'Cuenta' }, { key: 'debito', label: 'Débitos', money: true },
      { key: 'credito', label: 'Créditos', money: true }, { key: 'saldo', label: 'Saldo de movimientos', money: true }],
  };
}
