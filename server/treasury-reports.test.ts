import test from 'node:test';
import assert from 'node:assert/strict';
import type { TreasuryLedgerRecord } from '../shared/types.js';
import { buildTreasuryReport, parseCopAmount } from './treasury-reports.js';

function entry(code: string, debit: string, credit: string, date = '2025-03-10', estado = 'Registrado'): TreasuryLedgerRecord {
  return {
    id: code, fecha: date, comprobante: '001', descripcion: 'Movimiento', codigo_puc: code,
    cuenta_contable: 'Cuenta', detalle: '', debito: debit, credito: credit, tercero: '',
    soporte_url: '', observaciones: '', estado,
  };
}

test('COP reconoce separadores de miles y decimales y rechaza valores ambiguos inválidos', () => {
  assert.equal(parseCopAmount('$ 1.234.567,89'), 1234567.89);
  assert.equal(parseCopAmount('1,234,567.89'), 1234567.89);
  assert.equal(parseCopAmount('1.000'), 1000);
  assert.equal(parseCopAmount('1234.50'), 1234.5);
  assert.equal(parseCopAmount(''), 0);
  assert.equal(parseCopAmount('12abc'), null);
  assert.equal(parseCopAmount('1.2.3'), null);
});

test('libros filtran códigos y omiten registros no contabilizados o inválidos', () => {
  const report = buildTreasuryReport('caja', [
    entry('110505', '100', ''), entry('111005', '200', ''),
    entry('110505', '30', '', '2025-01-01', 'Rechazado'), entry('110505', 'incorrecto', ''),
  ]);
  assert.equal(report.rows.length, 1);
  assert.deepEqual(report.totals, [{ label: 'Débitos', value: 100 }, { label: 'Créditos', value: 0 }]);
  assert.ok(report.warnings.some((w) => w.includes('inválidos')));
  assert.ok(report.warnings.some((w) => w.includes('estado no contabilizado')));
});

test('situación financiera acumula hasta el corte y resultados usa solo el año', () => {
  const records = [
    entry('110505', '100', '', '2024-01-01'), entry('110505', '20', '', '2025-01-01'),
    entry('110505', '50', '', '2026-01-01'), entry('413500', '', '80', '2025-01-01'),
    entry('510000', '30', '', '2025-01-01'), entry('620000', '10', '', '2025-01-01'),
  ];
  const position = buildTreasuryReport('situacion-financiera', records, '2025');
  assert.equal(position.totals.find((t) => t.label === 'Activos')?.value, 120);
  const results = buildTreasuryReport('estado-resultados', records, '2025');
  assert.equal(results.totals.find((t) => t.label === 'Resultado provisional')?.value, 40);
});

test('informe vacío no presenta saldos como si fueran conocidos', () => {
  const report = buildTreasuryReport('situacion-financiera', []);
  assert.deepEqual(report.rows, []);
  assert.deepEqual(report.totals, []);
});

test('revisión contable agrupa por comprobante y señala diferencias e identificadores ausentes', () => {
  const balanced = [entry('110505', '100', ''), entry('413500', '', '100')];
  assert.deepEqual(buildTreasuryReport('auditoria', balanced, '2025').rows, []);
  const unbalanced = { ...entry('510000', '25', ''), comprobante: '002' };
  const missing = { ...entry('110505', '0', ''), comprobante: '' };
  const report = buildTreasuryReport('auditoria', [...balanced, unbalanced, missing], '2025');
  assert.equal(report.rows.length, 2);
  assert.ok(report.rows.some((row) => String(row.hallazgo).includes('no coinciden')));
  assert.ok(report.rows.some((row) => String(row.hallazgo).includes('Falta fecha o comprobante')));
});
