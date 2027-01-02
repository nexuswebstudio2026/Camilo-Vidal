import type { TreasuryLedgerRecord, TreasuryMajorReport, TreasuryMajorRow } from '../shared/types.js';
import { parseCopAmount } from './treasury-reports.js';

/** Conserva los ceros y admite separadores de miles usados al mostrar códigos en Sheets. */
export function normalizePucCode(raw: string): string | null {
  const value = String(raw ?? '').trim().replace(/\s+/g, '');
  const digits = /^\d+$/.test(value) ? value
    : /^\d{1,3}(?:[.,]\d{3})+$/.test(value) ? value.replace(/[.,]/g, '') : '';
  return /^\d{2,20}$/.test(digits) ? digits : null;
}

function normalizeDate(raw: string): string | null {
  const value = String(raw || '').trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const local = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(value);
  const written = /^(?:(?:lunes|martes|miércoles|miercoles|jueves|viernes|sábado|sabado|domingo),?\s+)?(\d{1,2})\s+de\s+([a-záéíóú]+)\s+de\s+(\d{4})$/i.exec(value);
  const months: Record<string, number> = { enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6, julio: 7, agosto: 8, septiembre: 9, setiembre: 9, octubre: 10, noviembre: 11, diciembre: 12 };
  if (!iso && !local && !written) return null;
  const [year, month, day] = iso
    ? [Number(iso[1]), Number(iso[2]), Number(iso[3])]
    : local ? [Number(local[3]), Number(local[2]), Number(local[1])]
    : [Number(written![3]), months[written![2].toLowerCase()] || 0, Number(written![1])];
  if (year < 1000 || month < 1 || month > 12 || day < 1) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date.toISOString().slice(0, 10);
}

function monthEnd(period: string): string {
  const [year, month] = period.split('-').map(Number);
  return new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
}

function cents(value: string): number | null {
  const amount = parseCopAmount(value);
  if (amount === null || amount < 0) return null;
  const result = Math.round(amount * 100);
  return Number.isSafeInteger(result) ? result : null;
}

function add(a: number, b: number): number {
  const result = a + b;
  if (!Number.isSafeInteger(result)) throw new Error('Los importes exceden el límite de cálculo seguro.');
  return result;
}

/** Los comprobantes de apertura se identifican explícitamente con "SALDO INICIAL" y soporte. */
export function buildTreasuryMajor(
  records: TreasuryLedgerRecord[], catalog?: ReadonlySet<string>, catalogNames?: ReadonlyMap<string, string>
): TreasuryMajorReport {
  const issues: TreasuryMajorReport['issues'] = [];
  const valid: Array<{ record: TreasuryLedgerRecord; date: string; code: string; name: string; debit: number; credit: number; opening: boolean }> = [];
  const issue = (r: TreasuryLedgerRecord, motivo: string) => issues.push({
    id: r.id, comprobante: r.comprobante, fecha: r.fecha, motivo, codigo_puc: r.codigo_puc,
  });
  for (const record of records) {
    const state = String(record.estado || '').trim().toLowerCase();
    if (!['registrado', 'registrada', 'confirmado', 'confirmada', 'aprobado', 'aprobada', 'contabilizado', 'contabilizada'].includes(state)) {
      issue(record, 'Estado no contabilizado: ' + (record.estado || 'sin estado') + '. Excluido.');
      continue;
    }
    const date = normalizeDate(record.fecha);
    const code = normalizePucCode(record.codigo_puc);
    const name = String(record.cuenta_contable || '').trim();
    const debit = cents(record.debito);
    const credit = cents(record.credito);
    const opening = /^SALDO INICIAL(?:\s|:|$)/i.test(String(record.comprobante || '').trim());
    if (!date) { issue(record, 'Fecha inválida. Excluido.'); continue; }
    if (!code || !name) { issue(record, 'Código PUC o nombre de cuenta inválido. Excluido.'); continue; }
    if (catalog && !catalog.has(code)) {
      issue(record, 'Código ' + code + ' sin coincidencia en el catálogo PUC. Incluido provisionalmente; revisa el catálogo.');
    }
    if (!String(record.comprobante || '').trim()) { issue(record, 'Falta comprobante. Excluido.'); continue; }
    if (debit === null || credit === null || (debit > 0) === (credit > 0)) {
      issue(record, 'Indica un importe válido en débito o crédito. Excluido.'); continue;
    }
    if (opening && (!record.soporte_url?.trim() || !date.endsWith('-01'))) {
      issue(record, 'La apertura requiere soporte y fecha del primer día del mes. Excluido.'); continue;
    }
    valid.push({ record, date, code, name, debit, credit, opening });
  }
  valid.sort((a, b) => a.date.localeCompare(b.date) || a.record.id.localeCompare(b.record.id));
  if (!valid.length) return { rows: [], periods: [], issues };
  const first = valid[0].date.slice(0, 7);
  const last = valid.filter(entry => !entry.opening || entry.date.slice(0, 7) === first).at(-1)!.date.slice(0, 7);
  const periods: string[] = [];
  let [year, month] = first.split('-').map(Number);
  while (true) {
    const key = `${year}-${String(month).padStart(2, '0')}`;
    periods.push(key);
    if (key === last) break;
    if (periods.length >= 1200) throw new Error('El rango del Diario supera 100 años.');
    if (++month === 13) { month = 1; year++; }
  }
  const accounts = new Map<string, string>();
  const reviewedNames = new Set<string>();
  const movements = new Map<string, typeof valid>();
  const vouchers = new Map<string, { debit: number; credit: number; record: TreasuryLedgerRecord }>();
  for (const entry of valid) {
    const period = entry.date.slice(0, 7);
    if (entry.opening && period !== first) {
      issue(entry.record, 'Apertura posterior al primer período. Excluida para evitar duplicar saldos.');
      continue;
    }
    const catalogName = catalogNames?.get(entry.code);
    if (catalogName && !reviewedNames.has(entry.code)) {
      const normalizeName = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
      const journalName = normalizeName(entry.name);
      const officialName = normalizeName(catalogName);
      if (journalName !== officialName && !journalName.startsWith(officialName + ' - ')) {
        reviewedNames.add(entry.code);
        issue(entry.record, 'Nombre del Diario distinto al catálogo para ' + entry.code + ' (' + catalogName + '). Revisa la clasificación.');
      }
    }
    const existing = accounts.get(entry.code);
    if (!catalogName && existing && existing.toLocaleLowerCase('es') !== entry.name.toLocaleLowerCase('es')) {
      issue(entry.record, 'Nombre distinto para el mismo código PUC. Se usa el primer nombre.');
    } else if (!existing) accounts.set(entry.code, catalogName || entry.name);
    const key = period + ':' + entry.code;
    const group = movements.get(key) || [];
    group.push(entry);
    movements.set(key, group);
    const voucherKey = JSON.stringify([entry.date, entry.record.comprobante]);
    const voucher = vouchers.get(voucherKey) || { debit: 0, credit: 0, record: entry.record };
    voucher.debit = add(voucher.debit, entry.debit);
    voucher.credit = add(voucher.credit, entry.credit);
    vouchers.set(voucherKey, voucher);
  }
  for (const voucher of vouchers.values()) {
    if (voucher.debit !== voucher.credit) issue(voucher.record, 'Comprobante con débitos y créditos diferentes. Revisa el Diario.');
  }
  const balances = new Map<string, number>();
  const rows: TreasuryMajorRow[] = [];
  const codes = [...accounts.keys()].sort();
  for (const period of periods) {
    for (const code of codes) {
      const entries = movements.get(period + ':' + code) || [];
      let opening = balances.get(code) || 0;
      let debit = 0;
      let credit = 0;
      for (const e of entries) {
        if (e.opening) opening = add(opening, add(e.debit, -e.credit));
        else { debit = add(debit, e.debit); credit = add(credit, e.credit); }
      }
      const closing = add(add(opening, debit), -credit);
      balances.set(code, closing);
      if (!opening && !debit && !credit && !entries.length) continue;
      rows.push({
        fecha: monthEnd(period), periodo: period, codigo_puc: code, cuenta_contable: accounts.get(code)!,
        saldo_inicial_debito: Math.max(0, opening) / 100, saldo_inicial_credito: Math.max(0, -opening) / 100,
        movimientos_debito: debit / 100, movimientos_credito: credit / 100,
        nuevo_saldo_debito: Math.max(0, closing) / 100, nuevo_saldo_credito: Math.max(0, -closing) / 100,
        comprobantes: entries.map(e => ({ id: e.record.id, fecha: e.date, comprobante: e.record.comprobante,
          descripcion: e.record.descripcion, debito: e.debit / 100, credito: e.credit / 100, inicial: e.opening,
          soporte_url: e.record.soporte_url || undefined })),
      });
    }
  }
  return { rows, periods, issues };
}
