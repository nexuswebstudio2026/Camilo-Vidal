import test from 'node:test';
import assert from 'node:assert/strict';
import { SheetsRepositoryService } from './sheets/sheets.service.js';
import type { TreasuryMajorReport } from '../shared/types.js';

const report: TreasuryMajorReport = {
  periods: ['2025-01'], issues: [],
  rows: [{
    fecha: '2025-01-31', periodo: '2025-01', codigo_puc: '1105', cuenta_contable: 'Caja',
    saldo_inicial_debito: 0, saldo_inicial_credito: 0, movimientos_debito: 100,
    movimientos_credito: 0, nuevo_saldo_debito: 100, nuevo_saldo_credito: 0, comprobantes: [],
  }],
};

function repository() {
  const service = Object.create(SheetsRepositoryService.prototype) as SheetsRepositoryService;
  Object.assign(service, {
    config: { googleSheets: { tesoreriaSpreadsheetId: 'test', libroMayorSheetName: 'Mayor', libroDiarioSheetName: 'Diario' } },
    getTreasuryLibroMayor: async () => report,
    getServiceAccountAccessToken: async () => 'test-token',
  });
  return service;
}

test('consulta el mayor con 20 filas del Diario en formato español de Sheets sin escribir', async (t) => {
  const service = Object.create(SheetsRepositoryService.prototype) as SheetsRepositoryService;
  Object.assign(service, {
    config: { googleSheets: { tesoreriaSpreadsheetId: 'test', libroDiarioSheetName: 'Diario', spreadsheetId: null } },
    getServiceAccountAccessToken: async () => 'test-token',
  });
  const values = [
    ['ID', 'Fecha', 'Comprobante', 'Descripción', 'Código PUC', 'Cuenta contable', 'Detalle', 'Débito (COP)', 'Crédito (COP)', 'Tercero', 'Soporte (URL)', 'Observaciones', 'Estado'],
    ...Array.from({ length: 20 }, (_, i) => [
      String(i + 1), 'sábado, 2 de enero de 2027', 'C-' + Math.floor(i / 2), 'Prueba',
      i % 2 ? '3105' : '1105', i % 2 ? 'Capital' : 'Caja', '', i % 2 ? '' : '100',
      i % 2 ? '100' : '', '', '', '', 'Confirmado',
    ]),
  ];
  t.mock.method(globalThis, 'fetch', async (url: string, init?: RequestInit) => {
    assert.ok(!init?.method || init.method === 'GET');
    if (String(url).includes('fields=sheets.properties')) return Response.json({ sheets: [{ properties: { title: 'Diario' } }] });
    return Response.json({ values });
  });
  const result = await service.getTreasuryLibroMayor();
  assert.deepEqual(result.periods, ['2027-01']);
  assert.equal(result.rows.length, 2);
  assert.equal(result.rows[0].movimientos_debito, 1000);
  assert.equal(result.rows[1].movimientos_credito, 1000);
  assert.equal(result.rows.reduce((sum, row) => sum + row.comprobantes.length, 0), 20);
  assert.ok(!result.issues.some(issue => issue.motivo.includes('Fecha inválida')));
});

test('la escritura duplica la hoja antes de actualizarla en un único lote', async (t) => {
  const calls: Array<{ url: string; body?: string }> = [];
  t.mock.method(globalThis, 'fetch', async (url: string, init?: RequestInit) => {
    calls.push({ url: String(url), body: init?.body as string | undefined });
    if (!init?.method) return Response.json({ sheets: [{ properties: { sheetId: 42, title: 'Mayor', gridProperties: { rowCount: 1000, columnCount: 10 } } }] });
    return Response.json({});
  });
  const result = await repository().generateTreasuryLibroMayor();
  assert.ok(result.respaldo);
  assert.equal(calls.length, 2);
  assert.ok(calls[1].url.endsWith(':batchUpdate'));
  const { requests } = JSON.parse(calls[1].body!);
  assert.equal(requests[0].duplicateSheet.sourceSheetId, 42);
  assert.equal(requests[1].updateCells.range.sheetId, 42);
  assert.equal(requests[1].updateCells.rows[1].values[6].userEnteredValue.numberValue, 100);
});

test('un fallo de escritura se comunica sin ejecutar un borrado previo', async (t) => {
  let count = 0;
  t.mock.method(globalThis, 'fetch', async (_url: string, init?: RequestInit) => {
    count++;
    if (!init?.method) return Response.json({ sheets: [] });
    return new Response('', { status: 403 });
  });
  await assert.rejects(repository().generateTreasuryLibroMayor(), /HTTP 403/);
  assert.equal(count, 2);
});
