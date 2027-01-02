import test from 'node:test';
import assert from 'node:assert/strict';
import type { TreasuryLedgerRecord } from '../shared/types.js';
import { buildTreasuryMajor, normalizePucCode } from './treasury-major.js';

function entry(overrides: Partial<TreasuryLedgerRecord> = {}): TreasuryLedgerRecord {
  return {
    id: '1', fecha: '2025-01-10', comprobante: 'C-1', descripcion: 'Prueba',
    codigo_puc: '1105', cuenta_contable: 'Caja', detalle: '', debito: '100', credito: '',
    tercero: '', soporte_url: '', observaciones: '', estado: 'Registrado', ...overrides,
  };
}

test('vincula fechas escritas por Sheets en español y movimientos confirmados', () => {
  const report = buildTreasuryMajor([
    entry({ fecha: 'sábado, 2 de enero de 2027', estado: 'Confirmado' }),
    entry({ id: '2', fecha: 'sábado, 2 de enero de 2027', codigo_puc: '3105', cuenta_contable: 'Capital', debito: '', credito: '100' }),
  ]);
  assert.deepEqual(report.periods, ['2027-01']);
  assert.equal(report.rows.length, 2);
  assert.equal(report.rows.find(row => row.codigo_puc === '1105')?.movimientos_debito, 100);
  assert.equal(report.rows.find(row => row.codigo_puc === '3105')?.nuevo_saldo_credito, 100);
  assert.equal(report.issues.length, 0);
});

test('arrastra saldos por cuenta a través de meses sin movimientos', () => {
  const report = buildTreasuryMajor([
    entry(),
    entry({ id: '2', comprobante: 'C-1', codigo_puc: '3105', cuenta_contable: 'Capital', debito: '', credito: '100' }),
    entry({ id: '3', fecha: '2025-03-12', comprobante: 'C-3', debito: '', credito: '40' }),
    entry({ id: '4', fecha: '2025-03-12', comprobante: 'C-3', codigo_puc: '3105', cuenta_contable: 'Capital', debito: '40', credito: '' }),
  ]);
  assert.deepEqual(report.periods, ['2025-01', '2025-02', '2025-03']);
  assert.equal(report.issues.length, 0);
  const feb = report.rows.find(r => r.periodo === '2025-02' && r.codigo_puc === '1105')!;
  assert.equal(feb.fecha, '2025-02-28');
  assert.equal(feb.saldo_inicial_debito, 100);
  assert.equal(feb.nuevo_saldo_debito, 100);
  const march = report.rows.find(r => r.periodo === '2025-03' && r.codigo_puc === '1105')!;
  assert.equal(march.nuevo_saldo_debito, 60);
  assert.equal(march.comprobantes[0].comprobante, 'C-3');
});

test('apertura documentada se incluye una vez en saldo inicial', () => {
  const report = buildTreasuryMajor([
    entry({ fecha: '01/01/2025', comprobante: 'SALDO INICIAL: A', soporte_url: 'acta.pdf', debito: '1.200,50' }),
    entry({ id: '2', fecha: '2025-02-10', comprobante: 'C-2', debito: '', credito: '200,25' }),
    entry({ id: '3', fecha: '2025-02-01', comprobante: 'SALDO INICIAL: B', soporte_url: 'acta.pdf' }),
  ]);
  const jan = report.rows.find(r => r.periodo === '2025-01')!;
  assert.equal(jan.saldo_inicial_debito, 1200.5);
  assert.equal(jan.movimientos_debito, 0);
  assert.equal(jan.comprobantes[0].inicial, true);
  const feb = report.rows.find(r => r.periodo === '2025-02')!;
  assert.equal(feb.nuevo_saldo_debito, 1000.25);
  assert.ok(report.issues.some(i => i.motivo.includes('posterior')));
});

test('excluye fechas imposibles, estados, cuentas e importes inválidos sin asignarles período', () => {
  const report = buildTreasuryMajor([
    entry({ fecha: '2025-02-30' }),
    entry({ id: '2', estado: 'Pendiente' }),
    entry({ id: '3', estado: 'Anulado' }),
    entry({ id: '4', codigo_puc: 'ABC' }),
    entry({ id: '5', debito: 'abc' }),
    entry({ id: '6', debito: '-20' }),
    entry({ id: '7', comprobante: 'SALDO INICIAL', fecha: '2025-01-01' }),
    entry({ id: '8', estado: '' }),
  ]);
  assert.equal(report.rows.length, 0);
  assert.equal(report.periods.length, 0);
  assert.equal(report.issues.length, 8);
});

test('señala comprobantes desbalanceados y unifica cuentas por código', () => {
  const report = buildTreasuryMajor([
    entry({ debito: '0,10' }),
    entry({ id: '2', cuenta_contable: 'Caja general', debito: '0,20' }),
  ]);
  assert.equal(report.rows.length, 1);
  assert.equal(report.rows[0].nuevo_saldo_debito, 0.3);
  assert.ok(report.issues.some(i => i.motivo.includes('Nombre distinto')));
  assert.ok(report.issues.some(i => i.motivo.includes('Comprobante con')));
});

test('normaliza códigos formateados y conserva contrapartidas sin coincidencia exacta', () => {
  assert.equal(normalizePucCode('111.005'), '111005');
  assert.equal(normalizePucCode('111,005'), '111005');
  assert.equal(normalizePucCode('01 10'), '0110');
  assert.equal(normalizePucCode('1e+6'), null);
  const report = buildTreasuryMajor([
    entry({ codigo_puc: '111.005' }),
    entry({ id: '2', codigo_puc: '429505', cuenta_contable: 'Ingreso', debito: '', credito: '100' }),
  ], new Set(['111005', '4295']));
  assert.equal(report.rows.length, 2);
  assert.equal(report.rows.reduce((sum, r) => sum + r.nuevo_saldo_credito, 0), 100);
  assert.ok(report.issues.some(i => i.motivo.includes('429505') && i.motivo.includes('provisionalmente')));
  assert.ok(!report.issues.some(i => i.motivo.includes('Comprobante con')));
});

test('usa el nombre del catálogo y señala diferencias de clasificación sin eliminar partidas', () => {
  const report = buildTreasuryMajor([
    entry({ codigo_puc: '111005', cuenta_contable: 'Bancos' }),
    entry({ id: '2', codigo_puc: '429505', cuenta_contable: 'Sueldo', debito: '', credito: '100' }),
  ], new Set(['111005', '429505']), new Map([['111005', 'MONEDA NACIONAL'], ['429505', 'APROVECHAMIENTOS']]));
  assert.equal(report.rows.length, 2);
  assert.equal(report.rows[0].cuenta_contable, 'MONEDA NACIONAL');
  assert.equal(report.issues.filter(i => i.motivo.includes('Revisa la clasificación')).length, 2);
  assert.ok(!report.issues.some(i => i.motivo.includes('Comprobante con')));
});
