import test from 'node:test';
import assert from 'node:assert/strict';
import type { TreasuryLedgerRecord } from '../shared/types.js';
import { buildTreasuryMajor } from './treasury-major.js';
import { buildTreasuryBook } from './treasury-books.js';

function entry(overrides: Partial<TreasuryLedgerRecord>): TreasuryLedgerRecord {
  return {
    id: '1', fecha: 'sábado, 2 de enero de 2027', comprobante: 'C-1', descripcion: 'Prueba',
    codigo_puc: '1105', cuenta_contable: 'Caja', detalle: '', debito: '100', credito: '',
    tercero: '', soporte_url: 'https://example.com/soporte', observaciones: '', estado: 'Confirmado', ...overrides,
  };
}

test('caja e inventarios filtran por PUC, arrastran saldos y conservan soportes', () => {
  const major = buildTreasuryMajor([
    entry({}),
    entry({ id: '2', codigo_puc: '140505', cuenta_contable: 'Inventario', debito: '', credito: '30' }),
    entry({ id: '3', codigo_puc: '1110', cuenta_contable: 'Banco', debito: '', credito: '70' }),
    entry({ id: '4', fecha: '2027-03-10', comprobante: 'C-2', debito: '', credito: '25' }),
    entry({ id: '5', fecha: '2027-03-10', comprobante: 'C-2', codigo_puc: '140505', cuenta_contable: 'Inventario', debito: '25' }),
  ]);
  const cash = buildTreasuryBook(major, 'caja');
  const inventory = buildTreasuryBook(major, 'inventarios');
  assert.deepEqual(cash.periods, ['2027-01', '2027-02', '2027-03']);
  assert.ok(cash.rows.every(row => row.codigo_puc === '1105'));
  assert.ok(inventory.rows.every(row => row.codigo_puc === '140505'));
  assert.equal(cash.rows.find(row => row.periodo === '2027-03')?.nuevo_saldo_debito, 75);
  assert.equal(inventory.rows.find(row => row.periodo === '2027-03')?.nuevo_saldo_credito, 5);
  assert.equal(inventory.rows[0].comprobantes[0].soporte_url, 'https://example.com/soporte');
  assert.equal(major.rows.length, 9);
});

test('expone códigos pendientes y excluye estados no contabilizados', () => {
  const major = buildTreasuryMajor([
    entry({}),
    entry({ id: '2', codigo_puc: '', comprobante: 'C-2' }),
    entry({ id: '3', codigo_puc: '140505', estado: 'Pendiente', comprobante: 'C-3' }),
    entry({ id: '4', codigo_puc: '140506', comprobante: 'C-4' }),
  ], new Set(['1105']));
  const inventory = buildTreasuryBook(major, 'inventarios');
  assert.equal(inventory.rows.length, 1);
  assert.ok(inventory.pendingClassification.some(issue => issue.id === '2'));
  assert.ok(inventory.pendingClassification.some(issue => issue.id === '4'));
  assert.ok(inventory.issues.some(issue => issue.id === '3' && issue.motivo.includes('Pendiente')));
  assert.equal(inventory.rows[0].comprobantes.length, 1);
});

test('mantiene períodos del Diario aunque el libro no tenga cuentas clasificadas', () => {
  const major = buildTreasuryMajor([entry({ codigo_puc: '111005', cuenta_contable: 'Banco' })]);
  const cash = buildTreasuryBook(major, 'caja');
  assert.deepEqual(cash.periods, ['2027-01']);
  assert.equal(cash.rows.length, 0);
});
