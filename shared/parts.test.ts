import test from 'node:test';
import assert from 'node:assert/strict';
import type { ManagementPart, PoliticalManagementRecord } from './types';
import {
  filterVisibleManagementParts,
  parseDocumentationUrls,
} from './parts';

test('parseDocumentationUrls devuelve vacío para texto vacío', () => {
  assert.deepEqual(parseDocumentationUrls(''), []);
  assert.deepEqual(parseDocumentationUrls('   '), []);
});

test('parseDocumentationUrls separa por saltos de línea y punto y coma', () => {
  const raw = 'https://drive.google.com/a\nhttps://drive.google.com/b; https://example.com/c';
  assert.deepEqual(parseDocumentationUrls(raw), [
    'https://drive.google.com/a',
    'https://drive.google.com/b',
    'https://example.com/c',
  ]);
});

test('parseDocumentationUrls acepta un arreglo JSON y descarta esquemas no http', () => {
  const raw = JSON.stringify(['https://drive.google.com/a', 'javascript:alert(1)', 'https://drive.google.com/b']);
  assert.deepEqual(parseDocumentationUrls(raw), [
    'https://drive.google.com/a',
    'https://drive.google.com/b',
  ]);
});

test('parseDocumentationUrls elimina duplicados', () => {
  const raw = 'https://example.com/a\nhttps://example.com/a';
  assert.deepEqual(parseDocumentationUrls(raw), ['https://example.com/a']);
});

test('parseDocumentationUrls conserva carpetas y archivos de Drive y descarta enlaces inválidos o con credenciales', () => {
  const folder = 'https://drive.google.com/drive/folders/example-folder?usp=sharing';
  const file = 'https://drive.google.com/file/d/example-file/view';
  const raw = [folder, 'https://', file, 'https://user:pass@example.com/file'].join('\n');
  assert.deepEqual(parseDocumentationUrls(raw), [folder, file]);
});

const management = (id: string): PoliticalManagementRecord => ({
  id,
  political_record_id: '2',
  title: `Gestión ${id}`,
  category: '',
  chronology: '',
  status: 'Realizada',
  detail: '',
  image_url: '',
  source_url: '',
  visibility: 'publica',
  sort_order: Number(id),
});

const part = (overrides: Partial<ManagementPart>): ManagementPart => ({
  id: 'p1',
  management_id: '1',
  title: 'Parte',
  detail: '',
  documentation_urls: [],
  visibility: 'publica',
  sort_order: 10,
  ...overrides,
});

test('filterVisibleManagementParts ordena y excluye partes ocultas o de gestiones no visibles', () => {
  const result = filterVisibleManagementParts(
    [
      part({ id: 'p2', management_id: '1', sort_order: 20 }),
      part({ id: 'p1', management_id: '1', sort_order: 10 }),
      part({ id: 'p3', management_id: '99', sort_order: 5 }),
      part({ id: 'p4', management_id: '1', visibility: 'privada', sort_order: 15 }),
      part({ id: 'p5', management_id: '1', title: '   ', sort_order: 16 }),
    ],
    [management('1')],
  );
  assert.deepEqual(result.map((item) => item.id), ['p1', 'p2']);
});
