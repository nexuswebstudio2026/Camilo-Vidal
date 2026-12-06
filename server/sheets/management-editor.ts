import { createHash, randomInt, randomUUID } from 'node:crypto';
import type { ServerConfig } from '../config/env';
import { MANAGEMENT_EDITOR_STATES } from '../../shared/management-editor.js';
import type { ManagedPart, ManagedPoliticalRecord, ManagementEditorData, ManagementEditorState } from '../../shared/management-editor';
import { parseDocumentationUrls } from '../../shared/parts.js';
import type { RecordVisibility } from '../../shared/types';

const MANAGEMENT_FIELDS = [
  'id', 'political_record_id', 'title', 'category', 'chronology', 'status', 'detail',
  'image_url', 'visibility', 'sort_order', 'source_url', 'location', 'community_role', 'problem', 'result', 'editorial_state',
] as const;
const PART_FIELDS = [
  'id', 'management_id', 'title', 'detail', 'documentation_urls', 'sort_order', 'visibility', 'editorial_state',
] as const;
const ID_PATTERN = /^[A-Za-z0-9_-]{1,100}$/;
const MANAGEMENT_LEGACY_FIELDS = MANAGEMENT_FIELDS.slice(0, 11);
const PART_LEGACY_FIELDS = PART_FIELDS.slice(0, 7);

type Cells = Record<string, string>;
type Row = { number: number; cells: Cells };
type Tab = {
  id: number | undefined;
  title: string;
  columnCount: number;
  headers: string[];
  rows: Row[];
  sheetIds: Set<number>;
};
type GridRequest = Record<string, object>;
type SheetApi = <T>(path?: string, init?: RequestInit) => Promise<T>;

class ManagementEditorError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

export function managementEditorError(reason: unknown) {
  return reason instanceof ManagementEditorError
    ? { status: reason.status, error: reason.message }
    : { status: 503, error: 'No se pudo completar la operación en Google Sheets. Intenta de nuevo.' };
}

function editorState(value: unknown): ManagementEditorState | undefined {
  if (typeof value === 'string' && Object.prototype.hasOwnProperty.call(MANAGEMENT_EDITOR_STATES, value)) {
    return value as ManagementEditorState;
  }
}

function parseInput(input: unknown): Record<string, unknown> {
  if (typeof input === 'object' && input && !Array.isArray(input)) return input as Record<string, unknown>;
  throw new ManagementEditorError(400, 'Revisa los datos del formulario.');
}

function textField(raw: Record<string, unknown>, key: string, limit: number) {
  const value = raw[key];
  if (value === undefined || value === '') return '';
  if (typeof value !== 'string' || value.length > limit || /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(value)) {
    throw new ManagementEditorError(400, 'Hay un campo de texto que supera el límite o contiene caracteres inválidos.');
  }
  return value.trim();
}

function idField(raw: Record<string, unknown>, key: string) {
  const id = textField(raw, key, 100);
  if (!ID_PATTERN.test(id)) throw new ManagementEditorError(400, 'Selecciona un registro válido.');
  return id;
}

function visibilityFor(state: ManagementEditorState): RecordVisibility {
  return state === 'publicada' ? 'publica' : 'privada';
}

function commonFields(raw: Record<string, unknown>) {
  const state = editorState(raw.editorial_state);
  if (!state) throw new ManagementEditorError(400, 'Selecciona el estado editorial.');
  const title = textField(raw, 'title', 180);
  if (!title) throw new ManagementEditorError(400, 'El título es obligatorio.');
  const order = Number(raw.sort_order ?? 100);
  if (!Number.isInteger(order) || order < 0 || order > 9999) throw new ManagementEditorError(400, 'El orden debe estar entre 0 y 9999.');
  return { title, editorial_state: state, visibility: visibilityFor(state), sort_order: String(order) };
}

function webUrl(value: string, label: string, allowLocalImage = false) {
  if (!value) return '';
  if (allowLocalImage && /^\/uploads\/[a-zA-Z0-9_.-]+\.(?:jpe?g|png|webp|gif)$/i.test(value)) return value;
  try {
    const url = new URL(value);
    if ((url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password) return url.href;
  } catch {
    // The label below identifies the form field that needs correcting.
  }
  throw new ManagementEditorError(400, 'El enlace de ' + label + ' debe empezar con https:// o http://.');
}

function parseEvidenceUrls(value: unknown): string[] {
  const values = typeof value === 'string' ? value.replace(/\r/g, '').split('\n') : value;
  if (!Array.isArray(values) || values.length > 30 || values.some((entry) => typeof entry !== 'string' || entry.length > 2000)) {
    throw new ManagementEditorError(400, 'Agrega hasta 30 enlaces de documentación, uno por línea.');
  }
  return [...new Set((values as string[]).map((entry) => webUrl(entry.trim(), 'documentación')).filter(Boolean))];
}

function numberOrder(value: string) {
  const number = value ? Number(value) : 100;
  return Number.isInteger(number) && number >= 0 && number <= 9999 ? number : 100;
}

function hydrateCommon(cells: Cells, fields: readonly string[]) {
  const visibility = cells.visibility?.toLowerCase() === 'publica' ? 'publica' : 'privada';
  const state: ManagementEditorState = visibility === 'publica'
    ? 'publicada'
    : cells.editorial_state === 'archivada' ? 'archivada' : 'borrador';
  return {
    id: cells.id,
    title: cells.title,
    visibility,
    editorial_state: state,
    sort_order: numberOrder(cells.sort_order),
    revision: createHash('sha256').update(JSON.stringify(fields.map((key) => cells[key] ?? ''))).digest('hex'),
  } as const;
}

function hydrateManagement(cells: Cells): ManagedPoliticalRecord {
  return {
    ...hydrateCommon(cells, MANAGEMENT_FIELDS),
    political_record_id: cells.political_record_id ?? '',
    category: cells.category ?? '',
    chronology: cells.chronology ?? '',
    status: cells.status ?? '',
    detail: cells.detail ?? '',
    source_url: cells.source_url ?? '',
    image_url: cells.image_url ?? '',
    location: cells.location ?? '',
    community_role: cells.community_role ?? '',
    problem: cells.problem ?? '',
    result: cells.result ?? '',
  };
}

function hydratePart(cells: Cells): ManagedPart {
  return {
    ...hydrateCommon(cells, PART_FIELDS),
    management_id: cells.management_id ?? '',
    detail: cells.detail ?? '',
    documentation_urls: parseDocumentationUrls(cells.documentation_urls),
  };
}

function tabRange(title: string) {
  return "'" + title.replace(/'/g, "''") + "'";
}

function enteredCell(value: string) {
  return { userEnteredValue: { stringValue: value } };
}

function writeCells(sheetId: number, rowIndex: number, columnIndex: number, values: string[]): GridRequest {
  return {
    updateCells: {
      start: { sheetId, rowIndex, columnIndex },
      rows: [{ values: values.map(enteredCell) }],
      fields: 'userEnteredValue',
    },
  };
}

function prepareTab(tab: Tab, fields: readonly string[], legacyFields: readonly string[]) {
  const requests: GridRequest[] = [];
  let sheetId = tab.id;
  if (sheetId === undefined) {
    do { sheetId = randomInt(1, 2_000_000_000); } while (tab.sheetIds.has(sheetId));
    requests.push({ addSheet: { properties: {
      sheetId, title: tab.title, gridProperties: { columnCount: Math.max(fields.length, 20), rowCount: 1000, frozenRowCount: 1 },
    } } });
    requests.push(writeCells(sheetId, 0, 0, [...fields]));
    return { requests, sheetId, headers: [...fields] };
  }

  const hasHeaders = tab.headers.some(Boolean);
  if (hasHeaders && legacyFields.some((field) => !tab.headers.includes(field))) {
    throw new ManagementEditorError(409, 'La hoja "' + tab.title + '" tiene encabezados incompletos. Restaura la primera fila antes de guardar.');
  }
  const missing = fields.filter((field) => !tab.headers.includes(field));
  if (missing.length === 0) return { requests, sheetId, headers: tab.headers };
  const originalHeaderCount = hasHeaders ? tab.headers.length : 0;
  const headers = [...tab.headers.slice(0, originalHeaderCount), ...missing];
  if (headers.length > tab.columnCount) {
    requests.push({ appendDimension: { sheetId, dimension: 'COLUMNS', length: headers.length - tab.columnCount } });
  }
  requests.push(writeCells(sheetId, 0, originalHeaderCount, [...missing]));
  return { requests, sheetId, headers };
}

export class ManagementEditor {
  private queue: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly config: ServerConfig['googleSheets'],
    private readonly accessToken: () => Promise<string>,
  ) {}

  private async connect(): Promise<SheetApi> {
    const id = this.config.spreadsheetId;
    if (!id) throw new ManagementEditorError(503, 'Google Sheets no está configurado.');
    const token = await this.accessToken();
    const url = 'https://sheets.googleapis.com/v4/spreadsheets/' + encodeURIComponent(id);
    return async <T>(path = '', init?: RequestInit): Promise<T> => {
      const headers = new Headers(init?.headers);
      headers.set('Authorization', 'Bearer ' + token);
      if (init?.body) headers.set('Content-Type', 'application/json');
      const response = await fetch(url + path, { ...init, headers, signal: AbortSignal.timeout(9000) });
      if (!response.ok) {
        if (response.status === 429) throw new ManagementEditorError(503, 'Google Sheets alcanzó su límite temporal. Espera un momento antes de guardar otra vez.');
        throw new ManagementEditorError(503, 'Google Sheets no pudo completar la operación (HTTP ' + response.status + ').');
      }
      return await response.json() as T;
    };
  }

  private async readTabs(api: SheetApi, titles: string[]): Promise<Tab[]> {
    const meta = await api<{ sheets?: Array<{ properties: { sheetId: number; title: string; gridProperties?: { columnCount: number } } }> }>(
      '?fields=sheets.properties(sheetId,title,gridProperties(columnCount))',
    );
    const sheets = (meta.sheets ?? []).map(({ properties }) => properties);
    const sheetIds = new Set(sheets.map(({ sheetId }) => sheetId));
    const existingTitles = titles.filter((title) => sheets.some((sheet) => sheet.title === title));
    const ranges = new URLSearchParams();
    existingTitles.forEach((title) => ranges.append('ranges', tabRange(title)));
    const data = existingTitles.length ? await api<{ valueRanges?: Array<{ values?: unknown[][] }> }>(
      '/values:batchGet?' + ranges.toString(),
    ) : {};

    return titles.map((title) => {
      const sheet = sheets.find((entry) => entry.title === title);
      const raw = data.valueRanges?.[existingTitles.indexOf(title)]?.values ?? [];
      const headers = (raw[0] ?? []).map((value) => String(value ?? '').trim().toLowerCase());
      const rows = raw.slice(1).map((row, index): Row => ({
        number: index + 1,
        cells: Object.fromEntries(headers.flatMap((key, column) => key ? [[key, String(row[column] ?? '').trim()]] : [])),
      }));
      return { id: sheet?.sheetId, title, columnCount: sheet?.gridProperties?.columnCount ?? 0, headers, rows, sheetIds };
    });
  }

  async list(): Promise<ManagementEditorData> {
    const api = await this.connect();
    const [main, partsTab] = await this.readTabs(api, [this.config.politicalManagementsSheetName, this.config.managementPartsSheetName]);
    const records = main.rows.filter(({ cells }) => cells.id && cells.title).map(({ cells }) => hydrateManagement(cells));
    const parts = partsTab.rows.filter(({ cells }) => cells.id && cells.title && cells.management_id).map(({ cells }) => hydratePart(cells));
    return {
      records: records.sort((a, b) => a.sort_order - b.sort_order || a.title.localeCompare(b.title, 'es')),
      parts: parts.sort((a, b) => a.sort_order - b.sort_order || a.title.localeCompare(b.title, 'es')),
    };
  }

  private serialize<T>(callback: () => Promise<T>): Promise<T> {
    const next = this.queue.then(callback);
    this.queue = next.catch(() => {});
    return next;
  }

  private async write(api: SheetApi, tab: Tab, fields: readonly string[], legacy: readonly string[], data: Cells, revision: unknown, id?: string) {
    if (id && !ID_PATTERN.test(id)) throw new ManagementEditorError(400, 'El identificador no es válido.');
    const rows = id ? tab.rows.filter(({ cells }) => cells.id === id) : [];
    const [previous] = rows;
    if (id && !previous) throw new ManagementEditorError(404, 'No se encontró este registro.');
    if (rows.length > 1) throw new ManagementEditorError(409, 'Hay registros duplicados en la hoja. Revisa sus identificadores.');
    if (previous && revision !== hydrateCommon(previous.cells, fields).revision) {
      throw new ManagementEditorError(409, 'Este registro cambió desde que lo abriste. Actualiza la lista antes de editarlo otra vez.');
    }

    const { requests, sheetId, headers } = prepareTab(tab, fields, legacy);
    const cells: Cells = { ...data, id: id ?? randomUUID() };
    if (previous) {
      for (const [name, value] of Object.entries(cells)) {
        if (!fields.includes(name) || name === 'id' || (previous.cells[name] ?? '') === value) continue;
        requests.push(writeCells(sheetId, previous.number, headers.indexOf(name), [value]));
      }
    } else {
      const values = headers.map((header) => header && header in cells ? enteredCell(cells[header]) : {});
      requests.push({ appendCells: { sheetId, rows: [{ values }], fields: 'userEnteredValue' } });
    }
    if (requests.length) await api(':batchUpdate', { method: 'POST', body: JSON.stringify({ requests }) });
    return cells;
  }

  async saveManagement(input: unknown, id?: string): Promise<ManagedPoliticalRecord> {
    const source = parseInput(input);
    const data = {
      ...commonFields(source),
      political_record_id: idField(source, 'political_record_id'),
      category: textField(source, 'category', 90),
      chronology: textField(source, 'chronology', 130),
      status: textField(source, 'status', 90),
      detail: textField(source, 'detail', 3000),
      location: textField(source, 'location', 180),
      community_role: textField(source, 'community_role', 1800),
      problem: textField(source, 'problem', 1800),
      result: textField(source, 'result', 1800),
      image_url: webUrl(textField(source, 'image_url', 2000), 'imagen', true),
      source_url: webUrl(textField(source, 'source_url', 2000), 'fuente'),
    };
    if (data.editorial_state === 'publicada' && (!data.category || !data.chronology || !data.status || !data.detail)) {
      throw new ManagementEditorError(400, 'Para publicar agrega el tema, la fecha, el estado y una descripción.');
    }
    return this.serialize(async () => {
      const api = await this.connect();
      const [tab] = await this.readTabs(api, [this.config.politicalManagementsSheetName]);
      return hydrateManagement(await this.write(api, tab, MANAGEMENT_FIELDS, MANAGEMENT_LEGACY_FIELDS, data, source.revision, id));
    });
  }

  async savePart(input: unknown, id?: string): Promise<ManagedPart> {
    const source = parseInput(input);
    const data = {
      ...commonFields(source),
      management_id: idField(source, 'management_id'),
      detail: textField(source, 'detail', 3000),
      documentation_urls: JSON.stringify(parseEvidenceUrls(source.documentation_urls ?? [])),
    };
    if (data.editorial_state === 'publicada' && !data.detail && data.documentation_urls === '[]') {
      throw new ManagementEditorError(400, 'Para publicar la parte agrega una descripción o un enlace de evidencia.');
    }
    return this.serialize(async () => {
      const api = await this.connect();
      const [main, parts] = await this.readTabs(api, [this.config.politicalManagementsSheetName, this.config.managementPartsSheetName]);
      if (!main.rows.some(({ cells }) => cells.id === data.management_id && cells.title)) {
        throw new ManagementEditorError(404, 'Guarda la gestión antes de añadir documentación.');
      }
      return hydratePart(await this.write(api, parts, PART_FIELDS, PART_LEGACY_FIELDS, data, source.revision, id));
    });
  }
}
