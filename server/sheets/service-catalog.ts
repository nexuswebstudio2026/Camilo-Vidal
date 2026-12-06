import { INITIAL_SERVICES, type ServiceRecord } from '../../shared/services.js';

const SHEET_NAME = 'Servicios';
const HEADERS = ['id', 'category', 'title', 'detail', 'enabled', 'sort_order'];

function readService(value: unknown): ServiceRecord | null {
  if (!value || typeof value !== 'object') return null;
  const raw = value as Record<string, unknown>;
  const id = typeof raw.id === 'string' ? raw.id.trim() : '';
  const title = typeof raw.title === 'string' ? raw.title.trim() : '';
  const detail = typeof raw.detail === 'string' ? raw.detail.trim() : '';
  const sortOrder = Number(raw.sort_order);
  if (!/^[a-z0-9-]{1,80}$/i.test(id) || !title || title.length > 120 || !detail || detail.length > 650 ||
      (raw.category !== 'web' && raw.category !== 'comunal') || !Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 9999) return null;
  return { id, category: raw.category, title, detail, enabled: raw.enabled === true, sort_order: sortOrder };
}

export function validateServices(value: unknown): ServiceRecord[] | null {
  if (!Array.isArray(value) || value.length > 50) return null;
  const records = value.map(readService);
  if (!records.every((record): record is ServiceRecord => record !== null)) return null;
  return new Set(records.map(({ id }) => id)).size === records.length ? records : null;
}

export class ServiceCatalog {
  private snapshot?: { records: ServiceRecord[]; expires: number };

  constructor(private readonly spreadsheetId: string | null, private readonly getToken: () => Promise<string>) {}

  private get baseUrl() {
    return `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(this.spreadsheetId ?? '')}`;
  }

  private valuesUrl(range: string) {
    return `${this.baseUrl}/values/${encodeURIComponent(`'${SHEET_NAME}'!${range}`)}`;
  }

  private async findSheet(token: string) {
    const response = await fetch(`${this.baseUrl}?fields=sheets(properties(title))`, { headers: { Authorization: `Bearer ${token}` } });
    if (!response.ok) throw new Error(`No se pudo localizar la hoja Servicios (HTTP ${response.status}).`);
    const data = await response.json() as { sheets?: Array<{ properties?: { title?: string } }> };
    return Boolean(data.sheets?.some(({ properties }) => properties?.title === SHEET_NAME));
  }

  private async readRows(token: string): Promise<unknown[][] | null> {
    const response = await fetch(this.valuesUrl('A:F'), { headers: { Authorization: `Bearer ${token}` } });
    if (response.status === 400 && !await this.findSheet(token)) return null;
    if (!response.ok) throw new Error(`No se pudo leer la hoja Servicios (HTTP ${response.status}).`);
    const data = await response.json() as { values?: unknown[][] };
    const rows = data.values ?? [];
    if (rows.length && HEADERS.some((header, index) => String(rows[0][index] ?? '').trim().toLowerCase() !== header)) {
      throw new Error('Revisa los encabezados de la hoja Servicios antes de editar el catálogo.');
    }
    return rows;
  }

  async list(publicOnly: boolean): Promise<ServiceRecord[]> {
    if (!this.spreadsheetId) return [...INITIAL_SERVICES];
    if (publicOnly && this.snapshot && this.snapshot.expires > Date.now()) return this.snapshot.records;
    const rows = await this.readRows(await this.getToken());
    const records = !rows?.length ? [...INITIAL_SERVICES] : rows.slice(1).flatMap(([id, category, title, detail, enabled, sort_order]) => {
      const record = readService({ id, category, title, detail, enabled: /^(true|sí|si|1)$/i.test(String(enabled ?? '').trim()), sort_order });
      return record ? [record] : [];
    }).sort((a, b) => a.sort_order - b.sort_order);
    const enabled = records.filter((record) => record.enabled);
    this.snapshot = { records: enabled, expires: Date.now() + 30_000 };
    return publicOnly ? enabled : records;
  }

  async save(records: ServiceRecord[]): Promise<ServiceRecord[]> {
    if (!this.spreadsheetId) throw new Error('Configura Google Sheets para guardar el catálogo.');
    const token = await this.getToken();
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
    const previous = await this.readRows(token);
    if (!previous) {
      const created = await fetch(`${this.baseUrl}:batchUpdate`, {
        method: 'POST', headers,
        body: JSON.stringify({ requests: [{ addSheet: { properties: { title: SHEET_NAME, gridProperties: { frozenRowCount: 1 } } } }] }),
      });
      if (!created.ok) throw new Error(`No se pudo crear la hoja Servicios (HTTP ${created.status}).`);
    }
    const values: unknown[][] = [HEADERS, ...records.map((record) => [record.id, record.category, record.title, record.detail, record.enabled, record.sort_order])];
    while (values.length < (previous?.length ?? 0)) values.push(['', '', '', '', '', '']);
    const response = await fetch(`${this.valuesUrl('A1')}?valueInputOption=RAW`, {
      method: 'PUT', headers, body: JSON.stringify({ values }),
    });
    if (!response.ok) throw new Error(`No se pudo guardar el catálogo (HTTP ${response.status}).`);
    this.snapshot = undefined;
    return records;
  }
}
