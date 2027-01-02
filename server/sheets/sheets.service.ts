import crypto from 'node:crypto';
import type { AcademicRecord, AcademicRecordType, CommunityManagementRecord, EmploymentRecord, EmploymentRecordType, EmploymentSector, ManagementPart, ManagementScope, PoliticalManagementRecord, ProjectRecord, ProjectRecordType, PoliticalRecord, SheetsStatusInfo, SiteSettings, TreasuryAccountRecord, TreasuryExpenseRecord, TreasuryIncomeRecord, TreasuryLedgerRecord } from '../../shared/types';
import type { ServerConfig } from '../config/env';
import { INITIAL_RECORDS, INITIAL_SETTINGS } from '../data/seed-data.js';
import { resolveChristmasWindow } from '../../shared/christmas.js';
import { compareRecordsById, inferEmploymentSector, sortRecordsById } from '../../shared/employment.js';
import { sortProjectRecords } from '../../shared/projects.js';
import { withoutEdilProjectRecords } from '../../shared/visible-content.js';
import { parseDocumentationUrls } from '../../shared/parts.js';
import {
  filterPublicRecords,
  recordToRowArray,
  rowArrayToRecord,
  SHEET_HEADERS,
  validateSheetHeaders,
} from './sheets-mapper.js';

const ACADEMIC_HEADERS = [
  'id', 'type', 'title', 'institution', 'chronology_start', 'chronology_end',
  'status', 'detail', 'visibility', 'sort_order', 'URL del soporte',
] as const;

const EMPLOYMENT_HEADERS = [
  'id', 'type', 'title', 'organization', 'chronology_start', 'chronology_end',
  'status', 'detail', 'visibility', 'sort_order', 'sector',
] as const;

const PROJECT_HEADERS = [
  'id', 'type', 'title', 'organization', 'chronology_start', 'chronology_end',
  'status', 'detail', 'visibility', 'sort_order',
] as const;

const COMMUNITY_MANAGEMENT_HEADERS = [
  'id', 'title', 'category', 'chronology', 'status', 'detail', 'visibility', 'sort_order',
] as const;

const POLITICAL_MANAGEMENT_HEADERS = [
  'id', 'political_record_id', 'title', 'category', 'chronology', 'status', 'detail',
  'image_url', 'visibility', 'sort_order', 'source_url',
] as const;

const MANAGEMENT_PART_HEADERS = [
  'id', 'management_id', 'title', 'detail', 'documentation_urls', 'sort_order', 'visibility',
] as const;

const SYSTEM_SHEET_NAME = 'Sistema';
const SYSTEM_HEADERS = ['key', 'json', 'updated_at'] as const;

const INITIAL_ACADEMIC_ROWS: Omit<AcademicRecord, 'id'>[] = [
  {
    type: 'Primaria', title: 'Estudios de primaria', institution: 'Escuela Rafael Pombo de Girardot',
    chronology_start: '', chronology_end: '', status: 'Finalizado',
    detail: 'Cursó y terminó la primaria en la Escuela Rafael Pombo de Girardot, Cundinamarca.',
    support_url: '',
    visibility: 'publica', sort_order: 10,
  },
  {
    type: 'Bachillerato', title: 'Bachiller académico', institution: 'Colegio INEM de Pasto',
    chronology_start: '', chronology_end: '2012', status: 'Finalizado',
    detail: 'Se graduó como bachiller en 2012 en el colegio INEM de la ciudad de Pasto.',
    support_url: '',
    visibility: 'publica', sort_order: 20,
  },
  {
    type: 'Pregrado', title: 'Administración Pública', institution: 'Escuela Superior de Administración Pública (ESAP)',
    chronology_start: '', chronology_end: '', status: 'En curso · cuarto semestre',
    detail: 'Actualmente cursa cuarto semestre de Administración Pública en la ESAP. Este registro describe un programa en curso y no un título terminado.',
    support_url: '',
    visibility: 'publica', sort_order: 30,
  },
  {
    type: 'Área de conocimiento', title: 'Áreas de conocimiento declaradas', institution: '',
    chronology_start: '', chronology_end: '', status: 'Conocimientos amplios',
    detail: 'Contaduría, administración de empresas, mercadeo, derecho, programación web y administración pública. Esta ficha no afirma títulos ni certificaciones en esas áreas.',
    support_url: '',
    visibility: 'publica', sort_order: 40,
  },
];

interface LocalStoreData {
  records: PoliticalRecord[];
  settings: SiteSettings;
  lastSyncAt: string | null;
}

function normalizeStoredRecord(value: unknown): PoliticalRecord {
  const raw = (value || {}) as Record<string, unknown>;
  const legacyPeriod = typeof raw.period === 'string' ? raw.period.trim() : '';
  const legacyRange = legacyPeriod.split(/\s+[–—-]\s+/, 2);
  const remaining = { ...raw };
  delete remaining.category;
  delete remaining.period;
  return {
    ...remaining,
    chronology_start: typeof raw.chronology_start === 'string' && raw.chronology_start.trim()
      ? raw.chronology_start
      : legacyRange[0] || 'Pendiente de confirmar',
    chronology_end: typeof raw.chronology_end === 'string'
      ? raw.chronology_end
      : legacyRange[1] || '',
  } as PoliticalRecord;
}

export class SheetsRepositoryService {
  private cachedStore: LocalStoreData | null = null;
  private lastSheetsSyncAt: number = 0;
  private lastSocialSyncAt: number = 0;
  private lastSheetsError: string | null = null;
  private resolvedRecordsSheetName: string | null = null;
  private readonly cacheTtlMs = 60_000; // 60s cache to avoid hitting Google Sheets quota on every public read
  private systemSheetEnsured = false;
  private systemSheetPending: Promise<string> | null = null;

  constructor(private readonly config: ServerConfig) {
    this.ensureStoreInitialized();
  }

  private ensureStoreInitialized(): LocalStoreData {
    if (this.cachedStore) return this.cachedStore;
    const seeded: LocalStoreData = {
      records: INITIAL_RECORDS,
      settings: INITIAL_SETTINGS,
      lastSyncAt: null,
    };
    this.cachedStore = seeded;
    // Carga asíncrona desde Sheets cuando esté configurado (sin persistencia local).
    void this.loadStoreFromSheets().catch(() => undefined);
    return seeded;
  }

  private saveLocalStore(data: LocalStoreData): void {
    this.cachedStore = data;
    void this.persistStoreToSheets(data).catch((err) => {
      this.lastSheetsError = err instanceof Error ? err.message : 'No se pudo guardar la configuración en Google Sheets.';
    });
  }

  private async ensureSystemSheet(token?: string): Promise<string> {
    if (!this.systemSheetPending) {
      this.systemSheetPending = this.ensureSystemSheetInternal(token).finally(() => { this.systemSheetPending = null; });
    }
    return this.systemSheetPending;
  }

  private async ensureSystemSheetInternal(token?: string): Promise<string> {
    const { spreadsheetId } = this.config.googleSheets;
    if (!spreadsheetId) throw new Error('Falta GOOGLE_SHEETS_SPREADSHEET_ID.');
    const auth = token ?? await this.getServiceAccountAccessToken();
    if (this.systemSheetEnsured) return auth;
    const baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}`;
    const metadataRes = await fetch(`${baseUrl}?fields=sheets.properties(title)`, {
      headers: { Authorization: `Bearer ${auth}` },
    });
    if (!metadataRes.ok) throw new Error(`No se pudieron consultar las pestañas de Google Sheets (HTTP ${metadataRes.status}).`);
    const metadata = (await metadataRes.json()) as { sheets?: Array<{ properties?: { title?: string } }> };
    const exists = metadata.sheets?.some((sheet) => sheet.properties?.title === SYSTEM_SHEET_NAME);
    if (!exists) {
      const createRes = await fetch(`${baseUrl}:batchUpdate`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${auth}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ requests: [{ addSheet: { properties: { title: SYSTEM_SHEET_NAME, gridProperties: { frozenRowCount: 1 } } } }] }),
      });
      if (!createRes.ok) throw new Error(`No se pudo crear la pestaña ${SYSTEM_SHEET_NAME} (HTTP ${createRes.status}).`);
      const initRes = await fetch(`${baseUrl}/values/${encodeURIComponent(`'${SYSTEM_SHEET_NAME}'!A1:C1`)}?valueInputOption=RAW`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${auth}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ values: [[...SYSTEM_HEADERS]] }),
      });
      if (!initRes.ok) throw new Error(`No se pudieron crear los encabezados de ${SYSTEM_SHEET_NAME} (HTTP ${initRes.status}).`);
    } else {
      // Ensure headers exist
      const headerRes = await fetch(`${baseUrl}/values/${encodeURIComponent(`'${SYSTEM_SHEET_NAME}'!A1:C1`)}`, {
        headers: { Authorization: `Bearer ${auth}` },
      });
      if (headerRes.ok) {
        const headerBody = (await headerRes.json()) as { values?: string[][] };
        if (!headerBody.values?.[0]?.length) {
          await fetch(`${baseUrl}/values/${encodeURIComponent(`'${SYSTEM_SHEET_NAME}'!A1:C1`)}?valueInputOption=RAW`, {
            method: 'PUT',
            headers: { Authorization: `Bearer ${auth}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ values: [[...SYSTEM_HEADERS]] }),
          });
        }
      }
    }
    this.systemSheetEnsured = true;
    return auth;
  }

  async readSystemJson<T>(key: string): Promise<T | null> {
    if (!this.isSheetsConfigured()) return null;
    const token = await this.ensureSystemSheet();
    const { spreadsheetId } = this.config.googleSheets;
    const range = encodeURIComponent(`'${SYSTEM_SHEET_NAME}'!A2:C1000`);
    const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId!)}/values/${range}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error(`No se pudo leer ${SYSTEM_SHEET_NAME} (HTTP ${res.status}).`);
    const body = (await res.json()) as { values?: string[][] };
    const row = (body.values || []).find((r) => String(r[0] || '').trim() === key);
    if (!row || !row[1]) return null;
    try {
      return JSON.parse(String(row[1])) as T;
    } catch {
      throw new Error('El registro de configuración almacenado contiene JSON inválido.');
    }
  }

  async listSystemJsonByPrefix<T>(prefix: string): Promise<Array<{ key: string; value: T }>> {
    if (!this.isSheetsConfigured()) throw new Error('Google Sheets no está configurado.');
    const token = await this.ensureSystemSheet();
    const { spreadsheetId } = this.config.googleSheets;
    const range = encodeURIComponent("'" + SYSTEM_SHEET_NAME + "'!A2:C");
    const response = await fetch("https://sheets.googleapis.com/v4/spreadsheets/" + encodeURIComponent(spreadsheetId!) + "/values/" + range, {
      headers: { Authorization: "Bearer " + token },
    });
    if (!response.ok) throw new Error("No se pudieron leer los perfiles guardados (HTTP " + response.status + ").");
    const body = await response.json() as { values?: string[][] };
    return (body.values || []).filter((row) => String(row[0] || "").startsWith(prefix)).map((row) => ({
      key: String(row[0]), value: JSON.parse(String(row[1])) as T,
    }));
  }

  async writeSystemJson(key: string, value: unknown): Promise<void> {
    if (!this.isSheetsConfigured()) return;
    const token = await this.ensureSystemSheet();
    const { spreadsheetId } = this.config.googleSheets;
    const baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId!)}`;
    const range = encodeURIComponent(`'${SYSTEM_SHEET_NAME}'!A2:C1000`);
    const res = await fetch(`${baseUrl}/values/${range}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error(`No se pudo leer ${SYSTEM_SHEET_NAME} (HTTP ${res.status}).`);
    const body = (await res.json()) as { values?: string[][] };
    const rows = body.values || [];
    const rowIndex = rows.findIndex((r) => String(r[0] || '').trim() === key);
    const payload = [[key, JSON.stringify(value), new Date().toISOString()]];
    if (rowIndex >= 0) {
      const sheetRow = rowIndex + 2;
      const updateRange = encodeURIComponent(`'${SYSTEM_SHEET_NAME}'!A${sheetRow}:C${sheetRow}`);
      const up = await fetch(`${baseUrl}/values/${updateRange}?valueInputOption=RAW`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ values: payload }),
      });
      if (!up.ok) throw new Error(`No se pudo guardar ${key} en ${SYSTEM_SHEET_NAME} (HTTP ${up.status}).`);
      return;
    }
    const appendRes = await fetch(`${baseUrl}/values/${encodeURIComponent(`'${SYSTEM_SHEET_NAME}'!A:C`)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ values: payload }),
    });
    if (!appendRes.ok) throw new Error(`No se pudo agregar ${key} en ${SYSTEM_SHEET_NAME} (HTTP ${appendRes.status}).`);
  }

  private async loadStoreFromSheets(): Promise<void> {
    if (!this.isSheetsConfigured()) return;
    try {
      const saved = await this.readSystemJson<Partial<LocalStoreData>>('site_store');
      if (!saved) return;
      const current = this.cachedStore || { records: INITIAL_RECORDS, settings: INITIAL_SETTINGS, lastSyncAt: null };
      const merged: LocalStoreData = {
        records: Array.isArray(saved.records) && saved.records.length ? saved.records.map(normalizeStoredRecord) : current.records,
        settings: saved.settings ? { ...INITIAL_SETTINGS, ...saved.settings, christmas: resolveChristmasWindow((saved.settings as SiteSettings).christmas) } : current.settings,
        lastSyncAt: typeof saved.lastSyncAt === 'string' ? saved.lastSyncAt : current.lastSyncAt,
      };
      this.cachedStore = merged;
    } catch (err) {
      this.lastSheetsError = err instanceof Error ? err.message : 'No se pudo cargar la configuración desde Google Sheets.';
    }
  }

  private async persistStoreToSheets(data: LocalStoreData): Promise<void> {
    if (!this.isSheetsConfigured()) return;
    await this.writeSystemJson('site_store', data);
  }

  async uploadImageToDrive(fileName: string, mimeType: string, contentBase64: string): Promise<{ id: string; url: string }> {
    if (!this.isSheetsConfigured()) {
      throw new Error('Google Sheets/Drive no está configurado en este servidor.');
    }
    const token = await this.getServiceAccountAccessToken([
      'https://www.googleapis.com/auth/drive.file',
      'https://www.googleapis.com/auth/drive',
    ]);
    const boundary = 'acv-boundary-' + crypto.randomUUID();
    const metadata = { name: fileName, mimeType };
    const body = Buffer.concat([
      Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n`),
      Buffer.from(`--${boundary}\r\nContent-Type: ${mimeType}\r\nContent-Transfer-Encoding: base64\r\n\r\n`),
      Buffer.from(contentBase64),
      Buffer.from(`\r\n--${boundary}--\r\n`),
    ]);
    const uploadRes = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,webViewLink,webContentLink', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    });
    if (!uploadRes.ok) {
      const detail = await uploadRes.text().catch(() => '');
      throw new Error(`No se pudo subir la imagen a Google Drive (HTTP ${uploadRes.status}). ${detail.slice(0, 180)}`);
    }
    const uploaded = (await uploadRes.json()) as { id?: string };
    if (!uploaded.id) throw new Error('Google Drive no devolvió el identificador del archivo.');

    // Make readable via link so the site can render it (public profile photo).
    await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(uploaded.id)}/permissions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'reader', type: 'anyone' }),
    }).catch(() => undefined);

    const url = `/api/public/drive-image/${encodeURIComponent(uploaded.id)}`;
    return { id: uploaded.id, url };
  }

  async readDriveImage(fileId: string): Promise<{ buffer: Buffer; mimeType: string }> {
    if (!this.isSheetsConfigured()) throw new Error('Google Drive no está configurado.');
    const token = await this.getServiceAccountAccessToken([
      'https://www.googleapis.com/auth/drive.readonly',
      'https://www.googleapis.com/auth/drive',
    ]);
    const metaRes = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=id,mimeType,name`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!metaRes.ok) throw new Error(`No se pudo leer el archivo de Drive (HTTP ${metaRes.status}).`);
    const meta = (await metaRes.json()) as { mimeType?: string };
    const mimeType = String(meta.mimeType || 'application/octet-stream');
    if (!/^image\/(jpeg|png|webp|gif)$/i.test(mimeType)) {
      throw new Error('El archivo solicitado no es una imagen permitida.');
    }
    const fileRes = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!fileRes.ok) throw new Error(`No se pudo descargar la imagen de Drive (HTTP ${fileRes.status}).`);
    const arrayBuffer = await fileRes.arrayBuffer();
    return { buffer: Buffer.from(arrayBuffer), mimeType };
  }

  isSheetsConfigured(): boolean {
    const { spreadsheetId, serviceAccountEmail, privateKey } = this.config.googleSheets;
    return Boolean(spreadsheetId && serviceAccountEmail && privateKey);
  }

  async listSpreadsheetTabs(accessToken?: string): Promise<string[]> {
    if (!this.isSheetsConfigured()) {
      throw new Error('Google Sheets no está configurado en este servidor.');
    }
    const { spreadsheetId } = this.config.googleSheets;
    const token = accessToken ?? await this.getServiceAccountAccessToken();
    const response = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId!)}?fields=sheets.properties.title`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!response.ok) throw new Error(`No se pudieron consultar las pestañas (HTTP ${response.status}).`);
    const body = (await response.json()) as { sheets?: Array<{ properties?: { title?: string } }> };
    return (body.sheets || []).map((sheet) => sheet.properties?.title || '').filter(Boolean);
  }

  async readSpreadsheetTab(title: string): Promise<{ headers: string[]; rows: string[][] }> {
    if (!this.isSheetsConfigured()) {
      throw new Error('Google Sheets no está configurado en este servidor.');
    }
    const tabs = await this.listSpreadsheetTabs();
    if (!tabs.includes(title)) throw new Error('La pestaña seleccionada ya no existe en Google Sheets.');
    const { spreadsheetId } = this.config.googleSheets;
    const token = await this.getServiceAccountAccessToken();
    const escapedTitle = title.replace(/'/g, "''");
    const range = encodeURIComponent(`'${escapedTitle}'!A:ZZ`);
    const response = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId!)}/values/${range}?majorDimension=ROWS`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!response.ok) throw new Error(`No se pudo leer la pestaña seleccionada (HTTP ${response.status}).`);
    const body = (await response.json()) as { values?: unknown[][] };
    const values = (body.values || []).map((row) => row.map((cell) => String(cell ?? '')));
    const headers = values[0] || [];
    const width = Math.max(headers.length, ...values.slice(1).map((row) => row.length), 0);
    while (headers.length < width) headers.push(`Columna ${headers.length + 1}`);
    return { headers, rows: values.slice(1).filter((row) => row.some((cell) => cell !== '')) };
  }

  async getServiceAccountAccessToken(scopes: string[] = ['https://www.googleapis.com/auth/spreadsheets']): Promise<string> {
    const { serviceAccountEmail, privateKey } = this.config.googleSheets;
    if (!serviceAccountEmail || !privateKey) {
      throw new Error('Credenciales de cuenta de servicio de Google no configuradas.');
    }

    const now = Math.floor(Date.now() / 1000);
    const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
    const claimSet = Buffer.from(
      JSON.stringify({
        iss: serviceAccountEmail,
        scope: scopes.join(' '),
        aud: 'https://oauth2.googleapis.com/token',
        exp: now + 3600,
        iat: now,
      })
    ).toString('base64url');

    const signingInput = `${header}.${claimSet}`;
    const signer = crypto.createSign('RSA-SHA256');
    signer.update(signingInput);
    const signature = signer.sign(privateKey, 'base64url');
    const jwt = `${signingInput}.${signature}`;

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion: jwt,
      }),
    });

    if (!tokenRes.ok) {
      const detail = await tokenRes.text();
      throw new Error(`Error autenticando cuenta de servicio (${tokenRes.status}): ${detail.slice(0, 160)}`);
    }
    const json = (await tokenRes.json()) as { access_token?: string };
    if (!json.access_token) {
      throw new Error('Google OAuth2 no devolvió access_token.');
    }
    return json.access_token;
  }

  private async ensureRecordsSheet(token: string): Promise<void> {
    const { spreadsheetId, sheetName } = this.config.googleSheets;
    if (!spreadsheetId) throw new Error('Falta GOOGLE_SHEETS_SPREADSHEET_ID.');
    const baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}`;
    const metadataRes = await fetch(`${baseUrl}?fields=sheets.properties(sheetId,title,gridProperties(columnCount))`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!metadataRes.ok) throw new Error(`No se pudieron consultar las pestañas de Google Sheets (HTTP ${metadataRes.status}).`);
    const metadata = (await metadataRes.json()) as { sheets?: Array<{ properties?: { title?: string } }> };
    const escapedSheetName = sheetName.replace(/'/g, "''");
    const exists = metadata.sheets?.some((sheet) => sheet.properties?.title === sheetName);
    if (!exists) {
      const createRes = await fetch(`${baseUrl}:batchUpdate`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ requests: [{ addSheet: { properties: { title: sheetName, gridProperties: { frozenRowCount: 1 } } } }] }),
      });
      if (!createRes.ok) throw new Error(`No se pudo crear la pestaña ${sheetName} (HTTP ${createRes.status}).`);
      const initRes = await fetch(`${baseUrl}/values/${encodeURIComponent(`'${escapedSheetName}'!A1`)}?valueInputOption=RAW`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ values: [[...SHEET_HEADERS]] }),
      });
      if (!initRes.ok) throw new Error(`No se pudieron crear los encabezados de ${sheetName} (HTTP ${initRes.status}).`);
      return;
    }
    const headerRes = await fetch(`${baseUrl}/values/${encodeURIComponent(`'${escapedSheetName}'!A1:H1`)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!headerRes.ok) throw new Error(`No se pudo leer la hoja ${sheetName} (HTTP ${headerRes.status}).`);
    const headerBody = (await headerRes.json()) as { values?: string[][] };
    if (!headerBody.values?.[0]?.length) {
      const initRes = await fetch(`${baseUrl}/values/${encodeURIComponent(`'${escapedSheetName}'!A1`)}?valueInputOption=RAW`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ values: [[...SHEET_HEADERS]] }),
      });
      if (!initRes.ok) throw new Error(`No se pudieron crear los encabezados de ${sheetName} (HTTP ${initRes.status}).`);
    }
  }

  private async readRecordsFromTab(spreadsheetId: string, tabName: string, token: string): Promise<PoliticalRecord[]> {
    const escapedSheetName = tabName.replace(/'/g, "''");
    const range = encodeURIComponent(`'${escapedSheetName}'!A1:I1000`);
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${range}`;

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      throw new Error(`Google Sheets respondió con código HTTP ${res.status}.`);
    }
    const body = (await res.json()) as { values?: string[][] };
    const rows = body.values || [];
    if (rows.length === 0) {
      throw new Error('La hoja de Google Sheets está vacía; faltan los encabezados requeridos.');
    }
    const headers = rows[0];
    const headerCheck = validateSheetHeaders(headers);
    if (!headerCheck.valid) {
      throw new Error(`Faltan encabezados en Google Sheets: ${headerCheck.missing.join(', ')}`);
    }

    const parsed: PoliticalRecord[] = [];
    for (let i = 1; i < rows.length; i++) {
      const rec = rowArrayToRecord(rows[i], headers);
      if (rec) parsed.push(rec);
    }
    return parsed.sort((a, b) => a.sort_order - b.sort_order);
  }

  private async fetchRecordsFromGoogleSheets(): Promise<PoliticalRecord[]> {
    const { spreadsheetId, sheetName } = this.config.googleSheets;
    if (!spreadsheetId) throw new Error('Falta GOOGLE_SHEETS_SPREADSHEET_ID.');
    const token = await this.getServiceAccountAccessToken();
    await this.ensureRecordsSheet(token);

    const primary = await this.readRecordsFromTab(spreadsheetId, sheetName, token);
    if (primary.length > 0 || sheetName === 'VidaPolitica') {
      this.resolvedRecordsSheetName = sheetName;
      return primary;
    }

    // If the configured sheet tab has only headers and 0 rows, check VidaPolitica tab if present
    const tabs = await this.listSpreadsheetTabs();
    if (tabs.includes('VidaPolitica')) {
      const fallback = await this.readRecordsFromTab(spreadsheetId, 'VidaPolitica', token);
      if (fallback.length > 0) {
        this.resolvedRecordsSheetName = 'VidaPolitica';
        return fallback;
      }
    }

    this.resolvedRecordsSheetName = sheetName;
    return primary;
  }

  private async ensureSocialLinksSheet(token: string): Promise<void> {
    const { spreadsheetId, socialLinksSheetName } = this.config.googleSheets;
    if (!spreadsheetId) return;
    const baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}`;
    const metadataRes = await fetch(`${baseUrl}?fields=sheets.properties(sheetId,title,gridProperties(columnCount))`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!metadataRes.ok) throw new Error(`No se pudieron consultar las pestañas de Google Sheets (HTTP ${metadataRes.status}).`);
    const metadata = (await metadataRes.json()) as { sheets?: Array<{ properties?: { title?: string } }> };
    if (metadata.sheets?.some((sheet) => sheet.properties?.title === socialLinksSheetName)) return;

    const createRes = await fetch(`${baseUrl}:batchUpdate`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ requests: [{ addSheet: { properties: { title: socialLinksSheetName, gridProperties: { frozenRowCount: 1 } } } }] }),
    });
    if (!createRes.ok) throw new Error(`No se pudo crear la pestaña ${socialLinksSheetName} (HTTP ${createRes.status}).`);
    const initRes = await fetch(`${baseUrl}/values/${encodeURIComponent(`'${socialLinksSheetName}'!A1:E1`)}?valueInputOption=RAW`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ values: [['id', 'red', 'nombre', 'url', 'activo']] }),
    });
    if (!initRes.ok) throw new Error(`No se pudieron crear los encabezados de ${socialLinksSheetName} (HTTP ${initRes.status}).`);
  }

  private async fetchSocialLinksFromGoogleSheets(): Promise<SiteSettings['socialLinks']> {
    const { spreadsheetId, socialLinksSheetName } = this.config.googleSheets;
    if (!spreadsheetId) throw new Error('Falta GOOGLE_SHEETS_SPREADSHEET_ID.');
    const token = await this.getServiceAccountAccessToken();
    await this.ensureSocialLinksSheet(token);
    const range = encodeURIComponent(`'${socialLinksSheetName}'!A1:E1000`);
    const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${range}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error(`No se pudo leer ${socialLinksSheetName} (HTTP ${res.status}).`);
    const body = (await res.json()) as { values?: string[][] };
    const rows = body.values || [];
    const headers = (rows[0] || []).map((value) => String(value).trim().toLowerCase());
    const find = (...names: string[]) => headers.findIndex((header) => names.includes(header));
    const idIdx = find('id');
    const networkIdx = find('red', 'network', 'plataforma');
    const labelIdx = find('nombre', 'label', 'perfil');
    const urlIdx = find('url', 'enlace', 'link');
    const enabledIdx = find('activo', 'enabled', 'visible');
    if ([networkIdx, urlIdx].some((index) => index < 0)) {
      throw new Error(`La hoja ${socialLinksSheetName} requiere encabezados "red" y "url"; opcionalmente "id", "nombre" y "activo".`);
    }
    return rows.slice(1).flatMap((row, index) => {
      const network = String(row[networkIdx] || '').trim();
      const url = String(row[urlIdx] || '').trim();
      if (!network || !url) return [];
      const enabledValue = enabledIdx < 0 ? 'true' : String(row[enabledIdx] || '').trim().toLowerCase();
      return [{
        id: String((idIdx >= 0 ? row[idIdx] : '') || `social-${index + 1}`).trim(),
        network,
        label: String((labelIdx >= 0 ? row[labelIdx] : '') || 'Perfil oficial').trim(),
        url,
        enabled: ['true', '1', 'sí', 'si', 'activo', 'publico', 'público'].includes(enabledValue),
      }];
    });
  }

  private async writeSocialLinksToGoogleSheets(links: SiteSettings['socialLinks']): Promise<void> {
    const { spreadsheetId, socialLinksSheetName } = this.config.googleSheets;
    if (!spreadsheetId) return;
    const token = await this.getServiceAccountAccessToken();
    await this.ensureSocialLinksSheet(token);
    const baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}`;
    const clearRes = await fetch(`${baseUrl}/values/${encodeURIComponent(`'${socialLinksSheetName}'!A1:E1000`)}:clear`, {
      method: 'POST', headers: { Authorization: `Bearer ${token}` },
    });
    if (!clearRes.ok) throw new Error(`No se pudo limpiar la hoja ${socialLinksSheetName} (HTTP ${clearRes.status}).`);
    const values = [
      ['id', 'red', 'nombre', 'url', 'activo'],
      ...links.map((item) => [item.id, item.network, item.label, item.url, item.enabled ? 'TRUE' : 'FALSE']),
    ];
    const writeRes = await fetch(`${baseUrl}/values/${encodeURIComponent(`'${socialLinksSheetName}'!A1`)}?valueInputOption=RAW`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ values }),
    });
    if (!writeRes.ok) throw new Error(`No se pudieron guardar las redes en Google Sheets (HTTP ${writeRes.status}).`);
  }

  private async writeAllRecordsToGoogleSheets(records: PoliticalRecord[]): Promise<void> {
    const { spreadsheetId, sheetName } = this.config.googleSheets;
    if (!spreadsheetId) return;
    const token = await this.getServiceAccountAccessToken();
    const activeSheetName = this.resolvedRecordsSheetName || sheetName;
    if (activeSheetName === sheetName) {
      await this.ensureRecordsSheet(token);
    }
    const escapedSheetName = activeSheetName.replace(/'/g, "''");

    const values: string[][] = [
      [...SHEET_HEADERS],
      ...records.slice().sort((a, b) => a.sort_order - b.sort_order).map(recordToRowArray),
    ];

    const clearRange = encodeURIComponent(`'${escapedSheetName}'!A1:H1000`);
    const clearUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${clearRange}:clear`;

    const clearRes = await fetch(clearUrl, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!clearRes.ok) {
      throw new Error(`No se pudo limpiar el rango en Google Sheets (HTTP ${clearRes.status}).`);
    }

    const updateRange = encodeURIComponent(`'${escapedSheetName}'!A1`);
    const updateUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${updateRange}?valueInputOption=RAW`;

    const updateRes = await fetch(updateUrl, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values }),
    });
    if (!updateRes.ok) {
      throw new Error(`No se pudo escribir en Google Sheets (HTTP ${updateRes.status}).`);
    }
    this.lastSheetsSyncAt = Date.now();
    this.lastSheetsError = null;
  }

  async syncFromSheetsIfNeeded(force = false): Promise<void> {
    if (!this.isSheetsConfigured()) return;
    const now = Date.now();
    if (!force && now - this.lastSheetsSyncAt < this.cacheTtlMs) return;

    try {
      const remoteRecords = await this.fetchRecordsFromGoogleSheets();
      const store = this.ensureStoreInitialized();
      this.saveLocalStore({
        ...store,
        records: remoteRecords,
        lastSyncAt: new Date().toISOString(),
      });
      this.lastSheetsSyncAt = now;
      this.lastSheetsError = null;
    } catch (err) {
      this.lastSheetsError =
        err instanceof Error ? err.message : 'Error desconocido consultando Google Sheets.';
    }
  }

  async getAllRecords(forceSync = false): Promise<PoliticalRecord[]> {
    await this.syncFromSheetsIfNeeded(forceSync);
    const store = this.ensureStoreInitialized();
    return store.records.slice().sort((a, b) => a.sort_order - b.sort_order);
  }

  async getPublicRecords(): Promise<PoliticalRecord[]> {
    const all = await this.getAllRecords(false);
    return filterPublicRecords(all);
  }

  async createRecord(input: Omit<PoliticalRecord, 'id'>): Promise<{ record: PoliticalRecord; sheetsWarning?: string }> {
    const store = this.ensureStoreInitialized();
    const greatestNumericId = store.records.reduce((max, item) => {
      const numericId = Number(item.id);
      return Number.isSafeInteger(numericId) && numericId > max ? numericId : max;
    }, store.records.length);
    let nextId = greatestNumericId + 1;
    while (store.records.some((item) => item.id === String(nextId))) nextId += 1;
    const record: PoliticalRecord = {
      ...input,
      id: String(nextId),
    };
    const nextRecords = [...store.records, record].sort((a, b) => a.sort_order - b.sort_order);
    this.saveLocalStore({
      ...store,
      records: nextRecords,
      lastSyncAt: new Date().toISOString(),
    });

    let sheetsWarning: string | undefined;
    if (this.isSheetsConfigured()) {
      try {
        await this.writeAllRecordsToGoogleSheets(nextRecords);
      } catch (err) {
        sheetsWarning =
          err instanceof Error ? err.message : 'No se pudo reflejar el alta en Google Sheets.';
        this.lastSheetsError = sheetsWarning;
      }
    }
    return { record, sheetsWarning };
  }

  async updateRecord(
    id: string,
    input: Omit<PoliticalRecord, 'id'>
  ): Promise<{ record: PoliticalRecord | null; sheetsWarning?: string }> {
    const store = this.ensureStoreInitialized();
    const idx = store.records.findIndex((r) => r.id === id);
    if (idx === -1) return { record: null };

    const updated: PoliticalRecord = { ...input, id };
    const nextRecords = store.records
      .map((r) => (r.id === id ? updated : r))
      .sort((a, b) => a.sort_order - b.sort_order);

    this.saveLocalStore({
      ...store,
      records: nextRecords,
      lastSyncAt: new Date().toISOString(),
    });

    let sheetsWarning: string | undefined;
    if (this.isSheetsConfigured()) {
      try {
        await this.writeAllRecordsToGoogleSheets(nextRecords);
      } catch (err) {
        sheetsWarning =
          err instanceof Error ? err.message : 'No se pudo actualizar la fila en Google Sheets.';
        this.lastSheetsError = sheetsWarning;
      }
    }
    return { record: updated, sheetsWarning };
  }

  async deleteRecord(id: string): Promise<{ deleted: boolean; sheetsWarning?: string }> {
    const store = this.ensureStoreInitialized();
    const exists = store.records.some((r) => r.id === id);
    if (!exists) return { deleted: false };

    const nextRecords = store.records.filter((r) => r.id !== id);
    this.saveLocalStore({
      ...store,
      records: nextRecords,
      lastSyncAt: new Date().toISOString(),
    });

    let sheetsWarning: string | undefined;
    if (this.isSheetsConfigured()) {
      try {
        await this.writeAllRecordsToGoogleSheets(nextRecords);
      } catch (err) {
        sheetsWarning =
          err instanceof Error ? err.message : 'No se pudo eliminar la fila en Google Sheets.';
        this.lastSheetsError = sheetsWarning;
      }
    }
    return { deleted: true, sheetsWarning };
  }

  getSettings(): SiteSettings {
    return this.ensureStoreInitialized().settings;
  }

  async getPublicSettings(forceSync = false): Promise<SiteSettings> {
    if (this.isSheetsConfigured()) {
      const now = Date.now();
      if (forceSync || now - this.lastSocialSyncAt >= this.cacheTtlMs) {
        try {
          const socialLinks = await this.fetchSocialLinksFromGoogleSheets();
          const store = this.ensureStoreInitialized();
          this.saveLocalStore({ ...store, settings: { ...store.settings, socialLinks } });
          this.lastSocialSyncAt = now;
          this.lastSheetsError = null;
        } catch (err) {
          this.lastSheetsError = err instanceof Error ? err.message : 'Error consultando redes sociales en Google Sheets.';
        }
      }
    }
    return this.ensureStoreInitialized().settings;
  }

  async updateProfilePhotoUrlInInformationSheet(photoUrl: string): Promise<string | undefined> {
    if (!this.isSheetsConfigured()) {
      return 'Google Sheets no está configurado en este servidor; la foto quedó guardada localmente.';
    }

    const { spreadsheetId, informationSheetName } = this.config.googleSheets;
    if (!spreadsheetId) return 'Falta configurar el ID de Google Sheets.';

    try {
      const token = await this.getServiceAccountAccessToken();
      const baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}`;
      const metadataRes = await fetch(`${baseUrl}?fields=sheets.properties(sheetId,title)`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!metadataRes.ok) {
        throw new Error(`No se pudo consultar las pestañas de Google Sheets (HTTP ${metadataRes.status}).`);
      }

      const metadata = (await metadataRes.json()) as {
        sheets?: Array<{ properties?: { sheetId?: number; title?: string } }>;
      };
      let infoSheet = metadata.sheets?.find(
        (sheet) => sheet.properties?.title === informationSheetName
      )?.properties;

      if (!infoSheet?.sheetId) {
        const createRes = await fetch(`${baseUrl}:batchUpdate`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            requests: [{ addSheet: { properties: { title: informationSheetName, gridProperties: { frozenRowCount: 1 } } } }],
          }),
        });
        if (!createRes.ok) {
          throw new Error(`No se pudo crear la pestaña ${informationSheetName} (HTTP ${createRes.status}).`);
        }
        const created = (await createRes.json()) as {
          replies?: Array<{ addSheet?: { properties?: { sheetId?: number; title?: string } } }>;
        };
        infoSheet = created.replies?.[0]?.addSheet?.properties;
        if (!infoSheet?.sheetId) throw new Error('Google Sheets no devolvió el identificador de Información.');

        const initializeRes = await fetch(
          `${baseUrl}/values/${encodeURIComponent(`'${informationSheetName}'!A1:B2`)}?valueInputOption=RAW`,
          {
            method: 'PUT',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              values: [
                ['Logo', 'URL de almacenamiento'],
                ['Foto de perfil', photoUrl],
              ],
            }),
          }
        );
        if (!initializeRes.ok) {
          throw new Error(`No se pudo inicializar la tabla de Información (HTTP ${initializeRes.status}).`);
        }
        return undefined;
      }

      const headerRes = await fetch(
        `${baseUrl}/values/${encodeURIComponent(`'${informationSheetName}'!A1:B2`)}?majorDimension=ROWS`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!headerRes.ok) {
        throw new Error(`No se pudo leer la tabla de Información (HTTP ${headerRes.status}).`);
      }
      const headerBody = (await headerRes.json()) as { values?: string[][] };
      const values = headerBody.values || [];
      if (values[0]?.[0] !== 'Logo' || values[0]?.[1] !== 'URL de almacenamiento') {
        return `La pestaña ${informationSheetName} existe, pero sus encabezados no coinciden con “Logo” y “URL de almacenamiento”; no se modificó.`;
      }

      const updateRes = await fetch(
        `${baseUrl}/values/${encodeURIComponent(`'${informationSheetName}'!B2`)}?valueInputOption=RAW`,
        {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ values: [[photoUrl]] }),
        }
      );
      if (!updateRes.ok) {
        throw new Error(`No se pudo guardar la URL en Información (HTTP ${updateRes.status}).`);
      }
      return undefined;
    } catch (err) {
      return err instanceof Error ? err.message : 'No se pudo actualizar la pestaña Información.';
    }
  }

  async updateSettings(next: SiteSettings): Promise<{ settings: SiteSettings; sheetsWarning?: string }> {
    const store = this.ensureStoreInitialized();
    this.saveLocalStore({
      ...store,
      settings: next,
      lastSyncAt: new Date().toISOString(),
    });
    let sheetsWarning: string | undefined;
    if (this.isSheetsConfigured()) {
      try {
        await this.writeSocialLinksToGoogleSheets(next.socialLinks);
        this.lastSocialSyncAt = Date.now();
        this.lastSheetsError = null;
      } catch (err) {
        sheetsWarning = err instanceof Error ? err.message : 'No se pudieron guardar las redes en Google Sheets.';
        this.lastSheetsError = sheetsWarning;
      }
    } else {
      sheetsWarning = 'Google Sheets no está configurado en este servidor; las redes quedaron guardadas localmente.';
    }
    return { settings: next, sheetsWarning };
  }

  private async ensureAcademicSheet(token: string): Promise<void> {
    const { spreadsheetId, academicSheetName } = this.config.googleSheets;
    if (!spreadsheetId) throw new Error('Falta configurar GOOGLE_SHEETS_SPREADSHEET_ID.');
    const baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}`;
    const metadataRes = await fetch(`${baseUrl}?fields=sheets.properties(sheetId,title)`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!metadataRes.ok) throw new Error(`No se pudieron consultar las hojas (HTTP ${metadataRes.status}).`);
    const metadata = (await metadataRes.json()) as { sheets?: Array<{ properties?: { sheetId?: number; title?: string; gridProperties?: { columnCount?: number } } }> };
    const academicSheet = metadata.sheets?.find((sheet) => sheet.properties?.title === academicSheetName);
    const exists = Boolean(academicSheet);
    if (!exists) {
      const createRes = await fetch(`${baseUrl}:batchUpdate`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ requests: [{ addSheet: { properties: { title: academicSheetName, gridProperties: { frozenRowCount: 1 } } } }] }),
      });
      if (!createRes.ok) throw new Error(`No se pudo crear la hoja ${academicSheetName} (HTTP ${createRes.status}).`);
      const seeded: string[][] = [
        [...ACADEMIC_HEADERS],
        ...INITIAL_ACADEMIC_ROWS.map((record, index) => this.academicRecordToRow({ ...record, id: String(index + 1) })),
      ];
      const initRes = await fetch(`${baseUrl}/values/${encodeURIComponent(`'${academicSheetName}'!A1`)}?valueInputOption=RAW`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ values: seeded }),
      });
      if (!initRes.ok) throw new Error(`No se pudieron inicializar los registros académicos (HTTP ${initRes.status}).`);
      return;
    }
    const sheetId = academicSheet?.properties?.sheetId;
    if (sheetId !== undefined && (academicSheet?.properties?.gridProperties?.columnCount ?? 0) < ACADEMIC_HEADERS.length) {
      const resizeRes = await fetch(`${baseUrl}:batchUpdate`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ requests: [{ updateSheetProperties: { properties: { sheetId, gridProperties: { columnCount: ACADEMIC_HEADERS.length } }, fields: 'gridProperties.columnCount' } }] }),
      });
      if (!resizeRes.ok) throw new Error(`No se pudo ampliar la hoja ${academicSheetName} para el enlace de soporte.`);
    }
    const headerRes = await fetch(`${baseUrl}/values/${encodeURIComponent(`'${academicSheetName}'!A1:K1`)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!headerRes.ok) throw new Error(`No se pudo leer la hoja ${academicSheetName} (HTTP ${headerRes.status}).`);
    const headerBody = (await headerRes.json()) as { values?: string[][] };
    if (!headerBody.values?.[0]?.length) {
      const initRes = await fetch(`${baseUrl}/values/${encodeURIComponent(`'${academicSheetName}'!A1`)}?valueInputOption=RAW`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ values: [[...ACADEMIC_HEADERS]] }),
      });
      if (!initRes.ok) throw new Error(`No se pudieron crear los encabezados de ${academicSheetName}.`);
    } else {
      const existingHeaders = headerBody.values[0].map((value) => String(value || '').trim().toLowerCase());
      if (!existingHeaders.includes('url del soporte')) {
        const supportHeaderRes = await fetch(`${baseUrl}/values/${encodeURIComponent(`'${academicSheetName}'!K1`)}?valueInputOption=RAW`, {
          method: 'PUT',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ values: [['URL del soporte']] }),
        });
        if (!supportHeaderRes.ok) throw new Error(`No se pudo añadir la columna de soporte a ${academicSheetName}.`);
      }
    }
  }

  private academicRecordToRow(record: AcademicRecord): string[] {
    return [record.id, record.type, record.title, record.institution, record.chronology_start,
      record.chronology_end, record.status, record.detail, record.visibility, String(record.sort_order), record.support_url];
  }

  private async readAcademicRecords(): Promise<AcademicRecord[]> {
    const { spreadsheetId, academicSheetName } = this.config.googleSheets;
    const token = await this.getServiceAccountAccessToken();
    await this.ensureAcademicSheet(token);
    const range = encodeURIComponent(`'${academicSheetName}'!A1:K1000`);
    const response = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId!)}/values/${range}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) throw new Error(`No se pudieron leer los registros académicos (HTTP ${response.status}).`);
    const body = (await response.json()) as { values?: string[][] };
    const rows = body.values || [];
    const headers = (rows[0] || []).map((value) => value.trim().toLowerCase());
    const index = (name: string) => headers.indexOf(name);
    if (['id', 'type', 'title', 'institution', 'chronology_start', 'chronology_end', 'status', 'detail', 'visibility', 'sort_order'].some((name) => index(name) < 0)) {
      throw new Error(`La hoja ${academicSheetName} requiere las columnas académicas inicializadas por el sitio.`);
    }
    const read = (row: string[], name: string) => String(row[index(name)] ?? '').trim();
    const records = rows.slice(1).flatMap((row) => {
      const id = read(row, 'id');
      const title = read(row, 'title');
      if (!id || !title) return [];
      const rawType = read(row, 'type') as AcademicRecordType;
      const types: AcademicRecordType[] = ['Primaria', 'Bachillerato', 'Pregrado', 'Posgrado', 'Curso', 'Seminario', 'Diplomado', 'Área de conocimiento', 'Otro'];
      const sort = Number(read(row, 'sort_order'));
      const rawSupportUrl = read(row, 'url del soporte') || read(row, 'support_url');
      let supportUrl = '';
      if (rawSupportUrl) {
        try {
          const parsed = new URL(rawSupportUrl);
          if (parsed.protocol === 'https:' && ['drive.google.com', 'docs.google.com'].includes(parsed.hostname)) supportUrl = rawSupportUrl;
        } catch { /* Ignore malformed or non-Drive support URLs. */ }
      }
      return [{
        id, type: types.includes(rawType) ? rawType : 'Otro', title, institution: read(row, 'institution'),
        chronology_start: read(row, 'chronology_start'), chronology_end: read(row, 'chronology_end'),
        status: read(row, 'status') || 'Finalizado', detail: read(row, 'detail'),
        support_url: supportUrl,
        visibility: read(row, 'visibility').toLowerCase() === 'privada' ? 'privada' as const : 'publica' as const,
        sort_order: Number.isFinite(sort) ? sort : 100,
      }];
    }).sort((a, b) => a.sort_order - b.sort_order);
    return records;
  }

  async getAcademicRecords(publicOnly = false): Promise<AcademicRecord[]> {
    const records = await this.readAcademicRecords();
    return publicOnly ? records.filter((record) => record.visibility === 'publica') : records;
  }

  private async writeAcademicRecords(records: AcademicRecord[]): Promise<void> {
    const { spreadsheetId, academicSheetName } = this.config.googleSheets;
    const token = await this.getServiceAccountAccessToken();
    await this.ensureAcademicSheet(token);
    const baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId!)}`;
    const range = encodeURIComponent(`'${academicSheetName}'!A1:K1000`);
    const clearRes = await fetch(`${baseUrl}/values/${range}:clear`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
    if (!clearRes.ok) throw new Error(`No se pudo limpiar la hoja académica (HTTP ${clearRes.status}).`);
    const orderedRecords = records.slice().sort((a, b) => a.sort_order - b.sort_order);
    const values = [[...ACADEMIC_HEADERS], ...orderedRecords.map((record) => this.academicRecordToRow(record))];
    const writeRes = await fetch(`${baseUrl}/values/${encodeURIComponent(`'${academicSheetName}'!A1`)}?valueInputOption=RAW`, {
      method: 'PUT', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ values }),
    });
    if (!writeRes.ok) throw new Error(`No se pudieron guardar los registros académicos (HTTP ${writeRes.status}).`);
    const linkedRows = orderedRecords.flatMap((record, index) => record.support_url ? [{
      updateCells: {
        range: { sheetId: 0, startRowIndex: index + 1, endRowIndex: index + 2, startColumnIndex: 10, endColumnIndex: 11 },
        rows: [{ values: [{ textFormatRuns: [{ startIndex: 0, format: { link: { uri: record.support_url } } }] }] }],
        fields: 'textFormatRuns',
      },
    }] : []);
    if (linkedRows.length) {
      const metadataRes = await fetch(`${baseUrl}?fields=sheets.properties(sheetId,title)`, { headers: { Authorization: `Bearer ${token}` } });
      if (!metadataRes.ok) throw new Error(`No se pudo vincular los soportes académicos (HTTP ${metadataRes.status}).`);
      const metadata = (await metadataRes.json()) as { sheets?: Array<{ properties?: { sheetId?: number; title?: string } }> };
      const sheetId = metadata.sheets?.find((sheet) => sheet.properties?.title === academicSheetName)?.properties?.sheetId;
      if (sheetId === undefined) throw new Error(`No se encontró la hoja ${academicSheetName} para enlazar los soportes.`);
      const linkRequests = linkedRows.map((request) => ({
        ...request,
        updateCells: { ...request.updateCells, range: { ...request.updateCells.range, sheetId } },
      }));
      const linkRes = await fetch(`${baseUrl}:batchUpdate`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ requests: linkRequests }),
      });
      if (!linkRes.ok) throw new Error(`No se pudieron aplicar los enlaces de soporte (HTTP ${linkRes.status}).`);
    }
  }

  async createAcademicRecord(input: Omit<AcademicRecord, 'id'>): Promise<AcademicRecord> {
    const records = await this.readAcademicRecords();
    const nextId = records.reduce((max, item) => Math.max(max, Number(item.id) || 0), records.length) + 1;
    const record = { ...input, id: String(nextId) };
    await this.writeAcademicRecords([...records, record]);
    return record;
  }

  async updateAcademicRecord(id: string, input: Omit<AcademicRecord, 'id'>): Promise<AcademicRecord | null> {
    const records = await this.readAcademicRecords();
    if (!records.some((record) => record.id === id)) return null;
    const updated = { ...input, id };
    await this.writeAcademicRecords(records.map((record) => record.id === id ? updated : record));
    return updated;
  }

  async deleteAcademicRecord(id: string): Promise<boolean> {
    const records = await this.readAcademicRecords();
    if (!records.some((record) => record.id === id)) return false;
    await this.writeAcademicRecords(records.filter((record) => record.id !== id));
    return true;
  }

  private async ensureEmploymentSheet(token: string): Promise<void> {
    const { spreadsheetId, employmentSheetName } = this.config.googleSheets;
    if (!spreadsheetId) throw new Error('Falta configurar GOOGLE_SHEETS_SPREADSHEET_ID.');
    const baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}`;
    const metadataRes = await fetch(`${baseUrl}?fields=sheets.properties(sheetId,title,gridProperties(columnCount))`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!metadataRes.ok) throw new Error(`No se pudieron consultar las hojas (HTTP ${metadataRes.status}).`);
    const metadata = (await metadataRes.json()) as { sheets?: Array<{ properties?: { sheetId?: number; title?: string; gridProperties?: { columnCount?: number } } }> };
    const employmentSheet = metadata.sheets?.find((sheet) => sheet.properties?.title === employmentSheetName);
    const exists = Boolean(employmentSheet);
    if (!exists) {
      const createRes = await fetch(`${baseUrl}:batchUpdate`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ requests: [{ addSheet: { properties: { title: employmentSheetName, gridProperties: { frozenRowCount: 1 } } } }] }),
      });
      if (!createRes.ok) throw new Error(`No se pudo crear la hoja ${employmentSheetName} (HTTP ${createRes.status}).`);
      const initRes = await fetch(`${baseUrl}/values/${encodeURIComponent(`'${employmentSheetName}'!A1`)}?valueInputOption=RAW`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ values: [[...EMPLOYMENT_HEADERS]] }),
      });
      if (!initRes.ok) throw new Error(`No se pudieron crear los encabezados de ${employmentSheetName}.`);
      return;
    }
    const sheetId = employmentSheet?.properties?.sheetId;
    if (sheetId !== undefined && (employmentSheet?.properties?.gridProperties?.columnCount ?? 0) < EMPLOYMENT_HEADERS.length) {
      const resizeRes = await fetch(`${baseUrl}:batchUpdate`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ requests: [{ updateSheetProperties: { properties: { sheetId, gridProperties: { columnCount: EMPLOYMENT_HEADERS.length } }, fields: 'gridProperties.columnCount' } }] }),
      });
      if (!resizeRes.ok) throw new Error(`No se pudo ampliar la hoja ${employmentSheetName} para la columna Sector.`);
    }
    const headerRes = await fetch(`${baseUrl}/values/${encodeURIComponent(`'${employmentSheetName}'!A1:K1`)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!headerRes.ok) throw new Error(`No se pudo leer la hoja ${employmentSheetName} (HTTP ${headerRes.status}).`);
    const headerBody = (await headerRes.json()) as { values?: string[][] };
    if (!headerBody.values?.[0]?.length) {
      const initRes = await fetch(`${baseUrl}/values/${encodeURIComponent(`'${employmentSheetName}'!A1`)}?valueInputOption=RAW`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ values: [[...EMPLOYMENT_HEADERS]] }),
      });
      if (!initRes.ok) throw new Error(`No se pudieron crear los encabezados de ${employmentSheetName}.`);
    } else if (!(headerBody.values[0] || []).some((value) => String(value || '').trim().toLowerCase() === 'sector')) {
      const sectorHeaderRes = await fetch(`${baseUrl}/values/${encodeURIComponent(`'${employmentSheetName}'!K1`)}?valueInputOption=RAW`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ values: [['sector']] }),
      });
      if (!sectorHeaderRes.ok) throw new Error(`No se pudo añadir la columna Sector a ${employmentSheetName}.`);
    }
  }

  private employmentRecordToRow(record: EmploymentRecord): string[] {
    return [record.id, record.type, record.title, record.organization, record.chronology_start,
      record.chronology_end, record.status, record.detail, record.visibility, String(record.sort_order), record.sector];
  }

  private async readEmploymentRecords(): Promise<EmploymentRecord[]> {
    const { spreadsheetId, employmentSheetName } = this.config.googleSheets;
    const token = await this.getServiceAccountAccessToken();
    await this.ensureEmploymentSheet(token);
    const range = encodeURIComponent(`'${employmentSheetName}'!A1:K1000`);
    const response = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId!)}/values/${range}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) throw new Error(`No se pudieron leer los registros laborales (HTTP ${response.status}).`);
    const body = (await response.json()) as { values?: string[][] };
    const rows = body.values || [];
    const headers = (rows[0] || []).map((value) => value.trim().toLowerCase());
    const index = (name: string) => headers.indexOf(name);
    if (['id', 'type', 'title', 'organization', 'chronology_start', 'chronology_end', 'status', 'detail', 'visibility', 'sort_order'].some((name) => index(name) < 0)) {
      throw new Error(`La hoja ${employmentSheetName} requiere las columnas laborales inicializadas por el sitio.`);
    }
    const read = (row: string[], name: string) => String(row[index(name)] ?? '').trim();
    const types: EmploymentRecordType[] = ['Empleado', 'Independiente', 'Contratista', 'Cargo público', 'Emprendimiento', 'Otro'];
    const sectors: EmploymentSector[] = ['Público', 'Privado', 'Comunitario', 'Sin clasificar'];
    const records = rows.slice(1).flatMap((row) => {
      const id = read(row, 'id');
      const title = read(row, 'title');
      if (!id || !title) return [];
      const rawType = read(row, 'type') as EmploymentRecordType;
      const type = types.includes(rawType) ? rawType : 'Otro';
      const organization = read(row, 'organization');
      const rawSector = read(row, 'sector') as EmploymentSector;
      const sort = Number(read(row, 'sort_order'));
      return [{
        id, type, title, organization,
        sector: sectors.includes(rawSector) ? rawSector : inferEmploymentSector({ type, title, organization }),
        chronology_start: read(row, 'chronology_start'), chronology_end: read(row, 'chronology_end'),
        status: read(row, 'status') || 'Finalizado', detail: read(row, 'detail'),
        visibility: read(row, 'visibility').toLowerCase() === 'privada' ? 'privada' as const : 'publica' as const,
        sort_order: Number.isFinite(sort) ? sort : 100,
      }];
    });
    const sectorValues = rows.slice(1).map((row) => {
      const id = read(row, 'id');
      const title = read(row, 'title');
      if (!id || !title) return [read(row, 'sector')];
      return [records.find((record) => record.id === id)?.sector || 'Sin clasificar'];
    });
    const missingSectorValues = rows.slice(1).some((row, offset) => {
      const id = read(row, 'id');
      const title = read(row, 'title');
      return Boolean(id && title && read(row, 'sector') !== sectorValues[offset][0]);
    });
    if (missingSectorValues && sectorValues.length) {
      const sectorRange = encodeURIComponent(`'${employmentSheetName}'!K2:K${sectorValues.length + 1}`);
      await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId!)}/values/${sectorRange}?valueInputOption=RAW`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ values: sectorValues }),
      });
    }
    return records.sort(compareRecordsById);
  }

  async getEmploymentRecords(publicOnly = false): Promise<EmploymentRecord[]> {
    const records = await this.readEmploymentRecords();
    const visibleRecords = publicOnly ? records.filter((record) => record.visibility === 'publica') : records;
    return sortRecordsById(visibleRecords);
  }

  private async writeEmploymentRecords(records: EmploymentRecord[]): Promise<void> {
    const { spreadsheetId, employmentSheetName } = this.config.googleSheets;
    const token = await this.getServiceAccountAccessToken();
    await this.ensureEmploymentSheet(token);
    const baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId!)}`;
    const range = encodeURIComponent(`'${employmentSheetName}'!A1:K1000`);
    const clearRes = await fetch(`${baseUrl}/values/${range}:clear`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
    if (!clearRes.ok) throw new Error(`No se pudo limpiar la hoja laboral (HTTP ${clearRes.status}).`);
    const values = [[...EMPLOYMENT_HEADERS], ...sortRecordsById(records).map((record) => this.employmentRecordToRow(record))];
    const writeRes = await fetch(`${baseUrl}/values/${encodeURIComponent(`'${employmentSheetName}'!A1`)}?valueInputOption=RAW`, {
      method: 'PUT', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ values }),
    });
    if (!writeRes.ok) throw new Error(`No se pudieron guardar los registros laborales (HTTP ${writeRes.status}).`);
  }

  async createEmploymentRecord(input: Omit<EmploymentRecord, 'id'>): Promise<EmploymentRecord> {
    const records = await this.readEmploymentRecords();
    const nextId = records.reduce((max, item) => Math.max(max, Number(item.id) || 0), records.length) + 1;
    const record = { ...input, id: String(nextId) };
    await this.writeEmploymentRecords([...records, record]);
    return record;
  }

  async updateEmploymentRecord(id: string, input: Omit<EmploymentRecord, 'id'>): Promise<EmploymentRecord | null> {
    const records = await this.readEmploymentRecords();
    if (!records.some((record) => record.id === id)) return null;
    const updated = { ...input, id };
    await this.writeEmploymentRecords(records.map((record) => record.id === id ? updated : record));
    return updated;
  }

  async deleteEmploymentRecord(id: string): Promise<boolean> {
    const records = await this.readEmploymentRecords();
    if (!records.some((record) => record.id === id)) return false;
    await this.writeEmploymentRecords(records.filter((record) => record.id !== id));
    return true;
  }

  private async ensureProjectsSheet(token: string): Promise<void> {
    const { spreadsheetId, projectsSheetName } = this.config.googleSheets;
    if (!spreadsheetId) throw new Error('Falta configurar GOOGLE_SHEETS_SPREADSHEET_ID.');
    const baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}`;
    const metadataRes = await fetch(`${baseUrl}?fields=sheets.properties(sheetId,title)`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!metadataRes.ok) throw new Error(`No se pudieron consultar las hojas (HTTP ${metadataRes.status}).`);
    const metadata = (await metadataRes.json()) as { sheets?: Array<{ properties?: { title?: string } }> };
    const exists = metadata.sheets?.some((sheet) => sheet.properties?.title === projectsSheetName);
    if (!exists) {
      const createRes = await fetch(`${baseUrl}:batchUpdate`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ requests: [{ addSheet: { properties: { title: projectsSheetName, gridProperties: { frozenRowCount: 1 } } } }] }),
      });
      if (!createRes.ok) throw new Error(`No se pudo crear la hoja ${projectsSheetName} (HTTP ${createRes.status}).`);
    }

    const headerRes = await fetch(`${baseUrl}/values/${encodeURIComponent(`'${projectsSheetName}'!A1:J1`)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!headerRes.ok) throw new Error(`No se pudo leer la hoja ${projectsSheetName} (HTTP ${headerRes.status}).`);
    const headerBody = (await headerRes.json()) as { values?: string[][] };
    const headers = (headerBody.values?.[0] || []).map((value) => value.trim().toLowerCase());
    if (headers.length === 0) {
      const initRes = await fetch(`${baseUrl}/values/${encodeURIComponent(`'${projectsSheetName}'!A1`)}?valueInputOption=RAW`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ values: [[...PROJECT_HEADERS]] }),
      });
      if (!initRes.ok) throw new Error(`No se pudieron crear los encabezados de ${projectsSheetName}.`);
      return;
    }
    if (PROJECT_HEADERS.some((header) => !headers.includes(header))) {
      throw new Error(`La hoja ${projectsSheetName} debe tener los encabezados: ${PROJECT_HEADERS.join(', ')}.`);
    }
  }

  private projectRecordToRow(record: ProjectRecord): string[] {
    return [record.id, record.type, record.title, record.organization, record.chronology_start,
      record.chronology_end, record.status, record.detail, record.visibility, String(record.sort_order)];
  }

  private async readProjectRecords(): Promise<ProjectRecord[]> {
    const { spreadsheetId, projectsSheetName } = this.config.googleSheets;
    const token = await this.getServiceAccountAccessToken();
    await this.ensureProjectsSheet(token);
    const range = encodeURIComponent(`'${projectsSheetName}'!A1:J1000`);
    const response = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId!)}/values/${range}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) throw new Error(`No se pudieron leer los proyectos (HTTP ${response.status}).`);
    const body = (await response.json()) as { values?: string[][] };
    const rows = body.values || [];
    const headers = (rows[0] || []).map((value) => value.trim().toLowerCase());
    const index = (name: string) => headers.indexOf(name);
    if (PROJECT_HEADERS.some((name) => index(name) < 0)) {
      throw new Error(`La hoja ${projectsSheetName} requiere las columnas de proyectos inicializadas por el sitio.`);
    }
    const read = (row: string[], name: string) => String(row[index(name)] ?? '').trim();
    const types: ProjectRecordType[] = ['Junta de Acción Comunal', 'Nexus Web Studio', 'Proyectos Web', 'Politica', 'Estudios', 'Campaña política como edil', 'Otro'];
    const records = rows.slice(1).flatMap((row) => {
      const id = read(row, 'id');
      const title = read(row, 'title');
      if (!id || !title) return [];
      const rawType = read(row, 'type') as ProjectRecordType;
      const sortOrder = Number(read(row, 'sort_order'));
      return [{
        id, type: types.includes(rawType) ? rawType : 'Otro', title, organization: read(row, 'organization'),
        chronology_start: read(row, 'chronology_start'), chronology_end: read(row, 'chronology_end'),
        status: read(row, 'status') || 'En curso', detail: read(row, 'detail'),
        visibility: read(row, 'visibility').toLowerCase() === 'privada' ? 'privada' as const : 'publica' as const,
        sort_order: Number.isFinite(sortOrder) ? sortOrder : 100,
      }];
    });
    return sortProjectRecords(records);
  }

  async getProjectRecords(publicOnly = false): Promise<ProjectRecord[]> {
    const records = await this.readProjectRecords();
    const filtered = publicOnly ? records.filter((record) => record.visibility === 'publica') : records;
    return sortProjectRecords(withoutEdilProjectRecords(filtered));
  }

  async getCommunityManagementRecords(publicOnly = true): Promise<CommunityManagementRecord[]> {
    const { spreadsheetId, communityManagementsSheetName } = this.config.googleSheets;
    if (!this.isSheetsConfigured() || !spreadsheetId) {
      throw new Error('Google Sheets no está configurado en este servidor.');
    }

    const token = await this.getServiceAccountAccessToken();
    const escapedSheetName = communityManagementsSheetName.replace(/'/g, "''");
    const range = encodeURIComponent(`'${escapedSheetName}'!A1:H1000`);
    const response = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${range}`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    if (!response.ok) {
      throw new Error(`No se pudieron leer las gestiones realizadas (HTTP ${response.status}).`);
    }

    const body = (await response.json()) as { values?: string[][] };
    const rows = body.values || [];
    const headers = (rows[0] || []).map((value) => value.trim().toLowerCase());
    const index = (name: string) => headers.indexOf(name);
    if (COMMUNITY_MANAGEMENT_HEADERS.some((header) => index(header) < 0)) {
      throw new Error(`La hoja ${communityManagementsSheetName} requiere las columnas: ${COMMUNITY_MANAGEMENT_HEADERS.join(', ')}.`);
    }

    const read = (row: string[], name: string) => String(row[index(name)] ?? '').trim();
    const records = rows.slice(1).flatMap((row): CommunityManagementRecord[] => {
      const id = read(row, 'id');
      const title = read(row, 'title');
      if (!id || !title) return [];
      const sortOrder = Number(read(row, 'sort_order'));
      return [{
        id,
        title,
        category: read(row, 'category'),
        chronology: read(row, 'chronology'),
        status: read(row, 'status'),
        detail: read(row, 'detail'),
        visibility: read(row, 'visibility').toLowerCase() === 'privada' ? 'privada' : 'publica',
        sort_order: Number.isFinite(sortOrder) ? sortOrder : 100,
      }];
    });

    return records
      .filter((record) => !publicOnly || record.visibility === 'publica')
      .sort((a, b) => a.sort_order - b.sort_order);
  }

  async getPoliticalManagementRecords(publicOnly = true, scope: ManagementScope | 'all' = 'all'): Promise<PoliticalManagementRecord[]> {
    const { spreadsheetId, communalManagementsSheetName, politicalManagementsSheetName } = this.config.googleSheets;
    if (!this.isSheetsConfigured() || !spreadsheetId) {
      throw new Error('Google Sheets no está configurado en este servidor.');
    }

    const token = await this.getServiceAccountAccessToken();
    const tabs = await this.listSpreadsheetTabs(token);
    const sources: Array<{ title: string; scope?: ManagementScope }> = tabs.includes(communalManagementsSheetName)
      ? [
          { title: communalManagementsSheetName, scope: 'communal' as const },
          { title: politicalManagementsSheetName, scope: 'political' as const },
        ].filter((source) => scope === 'all' || scope === source.scope)
      // Before the split, the political tab contained both lists.
      : [{ title: politicalManagementsSheetName }];
    const ranges = new URLSearchParams();
    for (const { title } of sources) {
      if (!tabs.includes(title)) throw new Error(`No se encontró la hoja ${title}.`);
      ranges.append('ranges', `'${title.replace(/'/g, "''")}'`);
    }
    const response = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values:batchGet?${ranges}`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    if (!response.ok) {
      throw new Error(`No se pudieron leer las gestiones de vida política (HTTP ${response.status}).`);
    }

    const body = (await response.json()) as { valueRanges?: Array<{ values?: string[][] }> };
    const records = sources.flatMap((source, index) => this.parsePoliticalManagements(body.valueRanges?.[index]?.values ?? [], source));
    return records
      .filter((record) => (scope === 'all' || record.scope === scope) && (!publicOnly || record.visibility === 'publica'))
      .sort((a, b) => a.sort_order - b.sort_order);
  }

  private parsePoliticalManagements(rows: string[][], source: { title: string; scope?: ManagementScope }): PoliticalManagementRecord[] {
    const headers = (rows[0] || []).map((value) => String(value).trim().toLowerCase());
    const index = (name: string) => headers.indexOf(name);
    if (POLITICAL_MANAGEMENT_HEADERS.some((header) => index(header) < 0)) {
      throw new Error(`La hoja ${source.title} requiere las columnas: ${POLITICAL_MANAGEMENT_HEADERS.join(', ')}.`);
    }

    const read = (row: string[], name: string) => {
      const i = index(name);
      return i >= 0 ? String(row[i] ?? '').trim() : '';
    };
    return rows.slice(1).flatMap((row): PoliticalManagementRecord[] => {
      const id = read(row, 'id');
      const title = read(row, 'title');
      if (!id || !title) return [];
      const rawImageUrl = read(row, 'image_url');
      const rawSourceUrl = read(row, 'source_url');
      const sortOrder = Number(read(row, 'sort_order'));
      const politicalRecordId = read(row, 'political_record_id');
      return [{
        id,
        scope: source.scope ?? (politicalRecordId ? 'communal' : 'political'),
        political_record_id: politicalRecordId,
        title,
        category: read(row, 'category'),
        chronology: read(row, 'chronology'),
        status: read(row, 'status'),
        detail: read(row, 'detail'),
        city: read(row, 'ciudad'),
        image_url: /^(https?:\/\/|\/uploads\/)/i.test(rawImageUrl) ? rawImageUrl : '',
        source_url: /^https?:\/\//i.test(rawSourceUrl) ? rawSourceUrl : '',
        documentation_urls: parseDocumentationUrls(read(row, 'documentación') || read(row, 'documentacion')),
        partes: read(row, 'partes') || undefined,
        visibility: read(row, 'visibility').toLowerCase() === 'privada' ? 'privada' : 'publica',
        sort_order: Number.isFinite(sortOrder) ? sortOrder : 100,
      }];
    });

  }

  async getManagementParts(publicOnly = true): Promise<ManagementPart[]> {
    const { spreadsheetId, managementPartsSheetName } = this.config.googleSheets;
    if (!this.isSheetsConfigured() || !spreadsheetId) {
      throw new Error('Google Sheets no está configurado en este servidor.');
    }

    let tab: { headers: string[]; rows: string[][] };
    try {
      tab = await this.readSpreadsheetTab(managementPartsSheetName);
    } catch (error) {
      // La pestaña es nueva: si todavía no existe, la web muestra el estado
      // vacío en lugar de fallar.
      if (error instanceof Error && /ya no existe/i.test(error.message)) return [];
      throw error;
    }

    const headers = tab.headers.map((value) => value.trim().toLowerCase());
    const index = (name: string) => headers.indexOf(name);
    if (MANAGEMENT_PART_HEADERS.some((header) => index(header) < 0)) {
      throw new Error(`La hoja ${managementPartsSheetName} requiere las columnas: ${MANAGEMENT_PART_HEADERS.join(', ')}.`);
    }

    const read = (row: string[], name: string) => {
      const position = index(name);
      return position >= 0 ? String(row[position] ?? '').trim() : '';
    };
    const records = tab.rows.flatMap((row): ManagementPart[] => {
      const id = read(row, 'id');
      const managementId = read(row, 'management_id');
      const title = read(row, 'title');
      if (!id || !managementId || !title) return [];
      const sortOrder = Number(read(row, 'sort_order'));
      return [{
        id,
        management_id: managementId,
        title,
        detail: read(row, 'detail'),
        documentation_urls: parseDocumentationUrls(read(row, 'documentation_urls')),
        visibility: read(row, 'visibility').toLowerCase() === 'privada' ? 'privada' : 'publica',
        sort_order: Number.isFinite(sortOrder) ? sortOrder : 100,
      }];
    });

    return records
      .filter((record) => !publicOnly || record.visibility === 'publica')
      .sort((a, b) => a.sort_order - b.sort_order);
  }

  private async writeProjectRecords(records: ProjectRecord[]): Promise<void> {
    const { spreadsheetId, projectsSheetName } = this.config.googleSheets;
    const token = await this.getServiceAccountAccessToken();
    await this.ensureProjectsSheet(token);
    const baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId!)}`;
    const range = encodeURIComponent(`'${projectsSheetName}'!A1:J1000`);
    const clearRes = await fetch(`${baseUrl}/values/${range}:clear`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
    if (!clearRes.ok) throw new Error(`No se pudo limpiar la hoja de proyectos (HTTP ${clearRes.status}).`);
    const values = [[...PROJECT_HEADERS], ...sortProjectRecords(records).map((record) => this.projectRecordToRow(record))];
    const writeRes = await fetch(`${baseUrl}/values/${encodeURIComponent(`'${projectsSheetName}'!A1`)}?valueInputOption=RAW`, {
      method: 'PUT', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ values }),
    });
    if (!writeRes.ok) throw new Error(`No se pudieron guardar los proyectos (HTTP ${writeRes.status}).`);
  }

  async createProjectRecord(input: Omit<ProjectRecord, 'id'>): Promise<ProjectRecord> {
    const records = await this.readProjectRecords();
    const nextId = records.reduce((max, item) => Math.max(max, Number(item.id) || 0), records.length) + 1;
    const record = { ...input, id: String(nextId) };
    await this.writeProjectRecords([...records, record]);
    return record;
  }

  async updateProjectRecord(id: string, input: Omit<ProjectRecord, 'id'>): Promise<ProjectRecord | null> {
    const records = await this.readProjectRecords();
    if (!records.some((record) => record.id === id)) return null;
    const updated = { ...input, id };
    await this.writeProjectRecords(records.map((record) => record.id === id ? updated : record));
    return updated;
  }

  async deleteProjectRecord(id: string): Promise<boolean> {
    const records = await this.readProjectRecords();
    if (!records.some((record) => record.id === id)) return false;
    await this.writeProjectRecords(records.filter((record) => record.id !== id));
    return true;
  }

  private async resolveUsersTabAndHeaders(token: string): Promise<{
    tabName: string;
    headers: string[];
    rows: string[][];
    userIdx: number;
    passIdx: number;
    urlIdx: number;
  }> {
    const { spreadsheetId, usersSheetName } = this.config.googleSheets;
    if (!spreadsheetId) throw new Error('Falta configurar GOOGLE_SHEETS_SPREADSHEET_ID.');

    const baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}`;
    const metadataRes = await fetch(`${baseUrl}?fields=sheets.properties(sheetId,title)`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!metadataRes.ok) throw new Error(`No se pudieron consultar las hojas (HTTP ${metadataRes.status}).`);
    const metadata = (await metadataRes.json()) as { sheets?: Array<{ properties?: { title?: string } }> };
    const allTabs = (metadata.sheets || []).map((s) => s.properties?.title || '').filter(Boolean);
    const matchedTab = allTabs.find((t) => t.toLowerCase() === usersSheetName.toLowerCase()) || usersSheetName;
    const escapedTab = matchedTab.replace(/'/g, "''");

    if (!allTabs.includes(matchedTab)) {
      const createRes = await fetch(`${baseUrl}:batchUpdate`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ requests: [{ addSheet: { properties: { title: matchedTab, gridProperties: { frozenRowCount: 1 } } } }] }),
      });
      if (!createRes.ok) throw new Error(`No se pudo crear la hoja ${matchedTab} (HTTP ${createRes.status}).`);
      const initHeaders = ['Usuario', 'Contraseña', 'Url Perfil'];
      const initRes = await fetch(`${baseUrl}/values/${encodeURIComponent(`'${escapedTab}'!A1`)}?valueInputOption=RAW`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ values: [initHeaders] }),
      });
      if (!initRes.ok) throw new Error(`No se pudieron crear los encabezados de ${matchedTab}.`);
      return { tabName: matchedTab, headers: initHeaders, rows: [], userIdx: 0, passIdx: 1, urlIdx: 2 };
    }

    const range = encodeURIComponent(`'${escapedTab}'!A1:Z1000`);
    const valuesRes = await fetch(`${baseUrl}/values/${range}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!valuesRes.ok) throw new Error(`No se pudo leer la hoja ${matchedTab} (HTTP ${valuesRes.status}).`);
    const body = (await valuesRes.json()) as { values?: string[][] };
    const values = (body.values || []).map((r) => r.map((c) => String(c ?? '')));

    if (values.length === 0 || !values[0]?.some((c) => c.trim())) {
      const initHeaders = ['Usuario', 'Contraseña', 'Url Perfil'];
      await fetch(`${baseUrl}/values/${encodeURIComponent(`'${escapedTab}'!A1`)}?valueInputOption=RAW`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ values: [initHeaders] }),
      });
      return { tabName: matchedTab, headers: initHeaders, rows: [], userIdx: 0, passIdx: 1, urlIdx: 2 };
    }

    const headers = values[0];
    const norm = (s: string) => s.trim().toLowerCase();
    const findIdx = (...candidates: string[]) => headers.findIndex((h) => candidates.includes(norm(h)));
    const userIdx = findIdx('usuario', 'user', 'username');
    const passIdx = findIdx('contraseña', 'contrasena', 'password', 'password_hash');
    const urlIdx = findIdx('url perfil', 'url del perfil', 'url_perfil', 'perfil', 'url');

    if (userIdx < 0 || passIdx < 0) {
      throw new Error(`La hoja ${matchedTab} debe contener los encabezados "Usuario" y "Contraseña".`);
    }

    return {
      tabName: matchedTab,
      headers,
      rows: values.slice(1),
      userIdx,
      passIdx,
      urlIdx,
    };
  }

  private columnIndexToLetter(index: number): string {
    let n = index;
    let letter = '';
    while (n >= 0) {
      letter = String.fromCharCode((n % 26) + 65) + letter;
      n = Math.floor(n / 26) - 1;
    }
    return letter;
  }

  async syncAdminUserToUsersSheet(
    username: string,
    passwordHash: string,
    profileUrl: string
  ): Promise<{ synced: boolean; action: 'created' | 'updated' | 'unchanged' }> {
    if (!this.isSheetsConfigured()) {
      throw new Error('Google Sheets no está configurado.');
    }
    const { spreadsheetId } = this.config.googleSheets;
    const token = await this.getServiceAccountAccessToken();
    const sheet = await this.resolveUsersTabAndHeaders(token);
    const baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId!)}`;
    const escapedTab = sheet.tabName.replace(/'/g, "''");

    const existingIndex = sheet.rows.findIndex(
      (row) => (row[sheet.userIdx] || '').trim() === username.trim()
    );

    const width = Math.max(sheet.headers.length, sheet.userIdx + 1, sheet.passIdx + 1, sheet.urlIdx + 1);

    if (existingIndex === -1) {
      const newRow = new Array<string>(width).fill('');
      newRow[sheet.userIdx] = username.trim();
      newRow[sheet.passIdx] = passwordHash;
      if (sheet.urlIdx >= 0) newRow[sheet.urlIdx] = profileUrl;
      const targetRowNumber = sheet.rows.length + 2;
      const range = encodeURIComponent(`'${escapedTab}'!A${targetRowNumber}`);
      const writeRes = await fetch(`${baseUrl}/values/${range}?valueInputOption=RAW`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ values: [newRow] }),
      });
      if (!writeRes.ok) throw new Error(`No se pudo registrar el usuario en ${sheet.tabName} (HTTP ${writeRes.status}).`);
      return { synced: true, action: 'created' };
    }

    const row = sheet.rows[existingIndex].slice();
    while (row.length < width) row.push('');
    let changed = false;
    if (!row[sheet.passIdx]?.trim()) {
      row[sheet.passIdx] = passwordHash;
      changed = true;
    }
    if (sheet.urlIdx >= 0 && (!row[sheet.urlIdx]?.trim() || row[sheet.urlIdx].includes('localhost:3010')) && profileUrl) {
      row[sheet.urlIdx] = profileUrl;
      changed = true;
    }
    if (!changed) return { synced: true, action: 'unchanged' };

    const targetRowNumber = existingIndex + 2;
    const range = encodeURIComponent(`'${escapedTab}'!A${targetRowNumber}`);
    const writeRes = await fetch(`${baseUrl}/values/${range}?valueInputOption=RAW`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ values: [row] }),
    });
    if (!writeRes.ok) throw new Error(`No se pudo actualizar el usuario en ${sheet.tabName} (HTTP ${writeRes.status}).`);
    return { synced: true, action: 'updated' };
  }

  async updateUserProfileUrlInUsersSheet(username: string, profileUrl: string): Promise<void> {
    if (!this.isSheetsConfigured() || !username.trim()) return;
    const { spreadsheetId } = this.config.googleSheets;
    const token = await this.getServiceAccountAccessToken();
    const sheet = await this.resolveUsersTabAndHeaders(token);
    if (sheet.urlIdx < 0) return;
    const existingIndex = sheet.rows.findIndex(
      (row) => (row[sheet.userIdx] || '').trim() === username.trim()
    );
    if (existingIndex === -1) return;
    const colLetter = this.columnIndexToLetter(sheet.urlIdx);
    const rowNumber = existingIndex + 2;
    const baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId!)}`;
    const escapedTab = sheet.tabName.replace(/'/g, "''");
    const range = encodeURIComponent(`'${escapedTab}'!${colLetter}${rowNumber}`);
    await fetch(`${baseUrl}/values/${range}?valueInputOption=RAW`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ values: [[profileUrl]] }),
    });
  }

  async verifyUserInUsersSheet(
    username: string,
    password: string,
    verifyHashFn: (pw: string, storedHash: string) => boolean,
    hashFn: (pw: string) => string
  ): Promise<'valid' | 'invalid' | 'not_found'> {
    if (!this.isSheetsConfigured()) return 'not_found';
    const { spreadsheetId } = this.config.googleSheets;
    const token = await this.getServiceAccountAccessToken();
    const sheet = await this.resolveUsersTabAndHeaders(token);
    const existingIndex = sheet.rows.findIndex(
      (row) => (row[sheet.userIdx] || '').trim() === username.trim()
    );
    if (existingIndex === -1) return 'not_found';

    const stored = String(sheet.rows[existingIndex][sheet.passIdx] ?? '').trim();
    if (!stored) return 'invalid';

    const isScryptHash = /^[0-9a-f]{32}:[0-9a-f]{128}$/i.test(stored);
    if (isScryptHash) {
      return verifyHashFn(password, stored) ? 'valid' : 'invalid';
    }

    const a = Buffer.from(password, 'utf8');
    const b = Buffer.from(stored, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return 'invalid';
    }

    // Upgrade plaintext entry in sheet to scrypt hash immediately
    try {
      const colLetter = this.columnIndexToLetter(sheet.passIdx);
      const rowNumber = existingIndex + 2;
      const baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId!)}`;
      const escapedTab = sheet.tabName.replace(/'/g, "''");
      const range = encodeURIComponent(`'${escapedTab}'!${colLetter}${rowNumber}`);
      await fetch(`${baseUrl}/values/${range}?valueInputOption=RAW`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ values: [[hashFn(password)]] }),
      });
    } catch {
      // Non-fatal if upgrade write fails
    }
    return 'valid';
  }

  private getTesoreriaHeaders(): string[] {
    return ['ID', 'Fecha de ingreso', 'Descripción', 'Equipo / categoría', 'Tipo de ingreso', 'Monto (COP)', 'Método de pago', 'Responsable', 'Soporte (URL)', 'Observaciones', 'Estado'];
  }

  private tesoreriaIncomeToRow(record: TreasuryIncomeRecord): string[] {
    return [
      record.id,
      record.fecha_ingreso,
      record.descripcion,
      record.equipo_categoria,
      record.tipo_ingreso,
      record.monto,
      record.metodo_pago,
      record.responsable,
      record.soporte_url,
      record.observaciones,
      record.estado,
    ];
  }

  private normalizeHeader(value: string): string {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
  }

  private async ensureIngresosSheet(token: string): Promise<string> {
    const { tesoreriaSpreadsheetId, ingresosSheetName } = this.config.googleSheets;
    if (!tesoreriaSpreadsheetId) throw new Error('Falta configurar GOOGLE_SHEETS_TESORERIA_SPREADSHEET_ID.');
    const baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(tesoreriaSpreadsheetId)}`;
    const metadataRes = await fetch(`${baseUrl}?fields=sheets.properties(sheetId,title)`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!metadataRes.ok) throw new Error(`No se pudieron consultar las hojas de tesorería (HTTP ${metadataRes.status}).`);
    const metadata = (await metadataRes.json()) as { sheets?: Array<{ properties?: { sheetId?: number; title?: string } }> };
    const existing = metadata.sheets?.find((sheet) => sheet.properties?.title === ingresosSheetName);
    if (!existing) {
      const createRes = await fetch(`${baseUrl}:batchUpdate`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ requests: [{ addSheet: { properties: { title: ingresosSheetName, gridProperties: { frozenRowCount: 1 } } } }] }),
      });
      if (!createRes.ok) throw new Error(`No se pudo crear la hoja ${ingresosSheetName} (HTTP ${createRes.status}).`);
    }
    const headerRange = encodeURIComponent(`'${ingresosSheetName.replace(/'/g, "''")}'!A1:K1`);
    const headerRes = await fetch(`${baseUrl}/values/${headerRange}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!headerRes.ok) throw new Error(`No se pudieron leer los encabezados de ${ingresosSheetName} (HTTP ${headerRes.status}).`);
    const headerBody = (await headerRes.json()) as { values?: string[][] };
    const current = (headerBody.values?.[0] || []).map((v) => String(v || '').trim());
    if (current.length === 0) {
      const initRes = await fetch(`${baseUrl}/values/${encodeURIComponent(`'${ingresosSheetName.replace(/'/g, "''")}'!A1`)}?valueInputOption=RAW`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ values: [this.getTesoreriaHeaders()] }),
      });
      if (!initRes.ok) throw new Error(`No se pudieron crear los encabezados de ${ingresosSheetName} (HTTP ${initRes.status}).`);
    }
    return ingresosSheetName;
  }

  private async readIngresosRecords(): Promise<TreasuryIncomeRecord[]> {
    const { tesoreriaSpreadsheetId } = this.config.googleSheets;
    if (!tesoreriaSpreadsheetId) throw new Error('Falta configurar GOOGLE_SHEETS_TESORERIA_SPREADSHEET_ID.');
    const token = await this.getServiceAccountAccessToken();
    const sheetName = await this.ensureIngresosSheet(token);
    const range = encodeURIComponent(`'${sheetName.replace(/'/g, "''")}'!A1:K1000`);
    const response = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(tesoreriaSpreadsheetId)}/values/${range}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) throw new Error(`No se pudieron leer los ingresos (HTTP ${response.status}).`);
    const body = (await response.json()) as { values?: string[][] };
    const rows = body.values || [];
    const headers = (rows[0] || []).map((value) => this.normalizeHeader(String(value || '')));
    const index = (...names: string[]) => {
      for (const name of names) {
        const i = headers.indexOf(this.normalizeHeader(name));
        if (i >= 0) return i;
      }
      return -1;
    };
    const read = (row: string[], ...names: string[]) => {
      const i = index(...names);
      return i >= 0 ? String(row[i] ?? '').trim() : '';
    };
    return rows.slice(1).flatMap((row) => {
      const id = read(row, 'id');
      const fecha = read(row, 'fecha_ingreso', 'fecha de ingreso');
      const descripcion = read(row, 'descripcion', 'descripción');
      if (!id && !fecha && !descripcion) return [];
      return [{
        id: id || crypto.randomUUID(),
        fecha_ingreso: fecha,
        descripcion,
        equipo_categoria: read(row, 'equipo_categoria', 'equipo / categoria', 'equipo / categoría', 'categoria'),
        tipo_ingreso: read(row, 'tipo_ingreso', 'tipo de ingreso'),
        monto: read(row, 'monto', 'monto_cop', 'monto (cop)'),
        metodo_pago: read(row, 'metodo_pago', 'metodo de pago', 'método de pago'),
        responsable: read(row, 'responsable'),
        soporte_url: read(row, 'soporte_url', 'soporte (url)', 'soporte'),
        observaciones: read(row, 'observaciones'),
        estado: read(row, 'estado') || 'Registrado',
      } satisfies TreasuryIncomeRecord];
    });
  }

  async getTreasuryIngresos(): Promise<TreasuryIncomeRecord[]> {
    return this.readIngresosRecords();
  }

  async createTreasuryIngreso(input: Omit<TreasuryIncomeRecord, 'id'>): Promise<TreasuryIncomeRecord> {
    const records = await this.readIngresosRecords();
    const nextNum = records.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
    const record: TreasuryIncomeRecord = { ...input, id: String(nextNum) };
    const { tesoreriaSpreadsheetId } = this.config.googleSheets;
    const token = await this.getServiceAccountAccessToken();
    const sheetName = await this.ensureIngresosSheet(token);
    const baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(tesoreriaSpreadsheetId!)}`;
    // Append row
    const appendRange = encodeURIComponent(`'${sheetName.replace(/'/g, "''")}'!A:K`);
    const appendRes = await fetch(`${baseUrl}/values/${appendRange}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ values: [this.tesoreriaIncomeToRow(record)] }),
    });
    if (!appendRes.ok) {
      const detail = await appendRes.text().catch(() => '');
      throw new Error(`No se pudo guardar el ingreso en Google Sheets (HTTP ${appendRes.status}). ${detail.slice(0, 180)}`);
    }
    return record;
  }

  private getLibroDiarioHeaders(): string[] {
    return ['ID', 'Fecha', 'Comprobante', 'Descripción', 'Código PUC', 'Cuenta contable', 'Detalle', 'Débito (COP)', 'Crédito (COP)', 'Tercero', 'Soporte (URL)', 'Observaciones', 'Estado'];
  }

  private libroDiarioToRow(record: TreasuryLedgerRecord): string[] {
    return [
      record.id,
      record.fecha,
      record.comprobante,
      record.descripcion,
      record.codigo_puc,
      record.cuenta_contable,
      record.detalle,
      record.debito,
      record.credito,
      record.tercero,
      record.soporte_url,
      record.observaciones,
      record.estado || 'Registrado',
    ];
  }

  private async ensureLibroDiarioSheet(token: string): Promise<string> {
    const { tesoreriaSpreadsheetId, libroDiarioSheetName } = this.config.googleSheets;
    if (!tesoreriaSpreadsheetId) throw new Error('Falta configurar GOOGLE_SHEETS_TESORERIA_SPREADSHEET_ID.');
    const baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(tesoreriaSpreadsheetId)}`;
    const metadataRes = await fetch(`${baseUrl}?fields=sheets.properties(sheetId,title)`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!metadataRes.ok) throw new Error(`No se pudieron consultar las hojas de tesorería (HTTP ${metadataRes.status}).`);
    const metadata = (await metadataRes.json()) as { sheets?: Array<{ properties?: { sheetId?: number; title?: string } }> };
    const existing = metadata.sheets?.find((sheet) => sheet.properties?.title === libroDiarioSheetName);
    if (!existing) {
      const createRes = await fetch(`${baseUrl}:batchUpdate`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ requests: [{ addSheet: { properties: { title: libroDiarioSheetName, gridProperties: { frozenRowCount: 1 } } } }] }),
      });
      if (!createRes.ok) throw new Error(`No se pudo crear la hoja ${libroDiarioSheetName} (HTTP ${createRes.status}).`);
    }
    const headerRange = encodeURIComponent(`'${libroDiarioSheetName.replace(/'/g, "''")}'!A1:M1`);
    const headerRes = await fetch(`${baseUrl}/values/${headerRange}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!headerRes.ok) throw new Error(`No se pudieron leer los encabezados de ${libroDiarioSheetName} (HTTP ${headerRes.status}).`);
    const headerBody = (await headerRes.json()) as { values?: string[][] };
    const current = (headerBody.values?.[0] || []).map((v) => String(v || '').trim());
    if (current.length === 0) {
      const initRes = await fetch(`${baseUrl}/values/${encodeURIComponent(`'${libroDiarioSheetName.replace(/'/g, "''")}'!A1`)}?valueInputOption=RAW`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ values: [this.getLibroDiarioHeaders()] }),
      });
      if (!initRes.ok) throw new Error(`No se pudieron crear los encabezados de ${libroDiarioSheetName} (HTTP ${initRes.status}).`);
    }
    return libroDiarioSheetName;
  }

  private async readLibroDiarioRecords(readOnly = false): Promise<TreasuryLedgerRecord[]> {
    const { tesoreriaSpreadsheetId, libroDiarioSheetName } = this.config.googleSheets;
    if (!tesoreriaSpreadsheetId) throw new Error('Falta configurar GOOGLE_SHEETS_TESORERIA_SPREADSHEET_ID.');
    const token = await this.getServiceAccountAccessToken();
    let sheetName: string;
    if (readOnly) {
      const metadata = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(tesoreriaSpreadsheetId)}?fields=sheets.properties(title)`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!metadata.ok) throw new Error(`No se pudieron consultar las hojas de tesorería (HTTP ${metadata.status}).`);
      const body = await metadata.json() as { sheets?: Array<{ properties?: { title?: string } }> };
      if (!body.sheets?.some((sheet) => sheet.properties?.title === libroDiarioSheetName)) return [];
      sheetName = libroDiarioSheetName;
    } else {
      sheetName = await this.ensureLibroDiarioSheet(token);
    }
    const range = encodeURIComponent(`'${sheetName.replace(/'/g, "''")}'!${readOnly ? 'A:M' : 'A1:M2000'}`);
    const response = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(tesoreriaSpreadsheetId)}/values/${range}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) throw new Error(`No se pudo leer el libro diario (HTTP ${response.status}).`);
    const body = (await response.json()) as { values?: string[][] };
    const rows = body.values || [];
    const headers = (rows[0] || []).map((value) => this.normalizeHeader(String(value || '')));
    const index = (...names: string[]) => {
      for (const name of names) {
        const i = headers.indexOf(this.normalizeHeader(name));
        if (i >= 0) return i;
      }
      return -1;
    };
    const read = (row: string[], ...names: string[]) => {
      const i = index(...names);
      return i >= 0 ? String(row[i] ?? '').trim() : '';
    };
    return rows.slice(1).flatMap((row) => {
      const id = read(row, 'id');
      const fecha = read(row, 'fecha');
      const descripcion = read(row, 'descripcion', 'descripción', 'concepto');
      if (!id && !fecha && !descripcion) return [];
      return [{
        id: id || crypto.randomUUID(),
        fecha,
        comprobante: read(row, 'comprobante', 'nro_comprobante', 'numero_comprobante'),
        descripcion,
        tipo: read(row, 'tipo'),
        codigo_puc: read(row, 'codigo_puc', 'codigo puc', 'código puc', 'puc'),
        cuenta_contable: read(row, 'cuenta_contable', 'cuenta contable', 'cuenta'),
        detalle: read(row, 'detalle'),
        debito: read(row, 'debito', 'débito', 'debito_cop', 'débito (cop)'),
        credito: read(row, 'credito', 'crédito', 'credito_cop', 'crédito (cop)'),
        tercero: read(row, 'tercero', 'responsable'),
        soporte_url: read(row, 'soporte_url', 'soporte (url)', 'soporte'),
        observaciones: read(row, 'observaciones'),
        estado: read(row, 'estado') || 'Registrado',
      } satisfies TreasuryLedgerRecord];
    });
  }

  async getTreasuryLibroDiario(): Promise<TreasuryLedgerRecord[]> {
    return this.readLibroDiarioRecords();
  }

  async getTreasuryLibroDiarioReadOnly(): Promise<TreasuryLedgerRecord[]> {
    return this.readLibroDiarioRecords(true);
  }

  async createTreasuryLibroDiario(input: Omit<TreasuryLedgerRecord, 'id'>): Promise<TreasuryLedgerRecord> {
    const records = await this.readLibroDiarioRecords();
    const nextNum = records.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
    const record: TreasuryLedgerRecord = { ...input, id: String(nextNum) };
    const { tesoreriaSpreadsheetId } = this.config.googleSheets;
    const token = await this.getServiceAccountAccessToken();
    const sheetName = await this.ensureLibroDiarioSheet(token);
    const baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(tesoreriaSpreadsheetId!)}`;
    const appendRange = encodeURIComponent(`'${sheetName.replace(/'/g, "''")}'!A:M`);
    const appendRes = await fetch(`${baseUrl}/values/${appendRange}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ values: [this.libroDiarioToRow(record)] }),
    });
    if (!appendRes.ok) {
      const detail = await appendRes.text().catch(() => '');
      throw new Error(`No se pudo guardar en Libro Diario (HTTP ${appendRes.status}). ${detail.slice(0, 180)}`);
    }
    return record;
  }

  private getTesoreriaGastosHeaders(): string[] {
    return ['ID', 'Fecha de gasto', 'Descripción', 'Equipo / categoría', 'Tipo de gasto', 'Monto (COP)', 'Método de pago', 'Responsable', 'Soporte (URL)', 'Observaciones', 'Estado'];
  }

  private tesoreriaGastoToRow(record: TreasuryExpenseRecord): string[] {
    return [
      record.id,
      record.fecha_gasto,
      record.descripcion,
      record.equipo_categoria,
      record.tipo_gasto,
      record.monto,
      record.metodo_pago,
      record.responsable,
      record.soporte_url,
      record.observaciones,
      record.estado,
    ];
  }

  private async ensureGastosSheet(token: string): Promise<string> {
    const { tesoreriaSpreadsheetId, gastosSheetName } = this.config.googleSheets;
    if (!tesoreriaSpreadsheetId) throw new Error('Falta configurar GOOGLE_SHEETS_TESORERIA_SPREADSHEET_ID.');
    const baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(tesoreriaSpreadsheetId)}`;
    const metadataRes = await fetch(`${baseUrl}?fields=sheets.properties(sheetId,title)`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!metadataRes.ok) throw new Error(`No se pudieron consultar las hojas de tesorería (HTTP ${metadataRes.status}).`);
    const metadata = (await metadataRes.json()) as { sheets?: Array<{ properties?: { sheetId?: number; title?: string } }> };
    const existing = metadata.sheets?.find((sheet) => sheet.properties?.title === gastosSheetName);
    if (!existing) {
      const createRes = await fetch(`${baseUrl}:batchUpdate`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ requests: [{ addSheet: { properties: { title: gastosSheetName, gridProperties: { frozenRowCount: 1 } } } }] }),
      });
      if (!createRes.ok) throw new Error(`No se pudo crear la hoja ${gastosSheetName} (HTTP ${createRes.status}).`);
    }
    const headerRange = encodeURIComponent(`'${gastosSheetName.replace(/'/g, "''")}'!A1:K1`);
    const headerRes = await fetch(`${baseUrl}/values/${headerRange}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!headerRes.ok) throw new Error(`No se pudieron leer los encabezados de ${gastosSheetName} (HTTP ${headerRes.status}).`);
    const headerBody = (await headerRes.json()) as { values?: string[][] };
    const current = (headerBody.values?.[0] || []).map((v) => String(v || '').trim());
    if (current.length === 0) {
      const initRes = await fetch(`${baseUrl}/values/${encodeURIComponent(`'${gastosSheetName.replace(/'/g, "''")}'!A1`)}?valueInputOption=RAW`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ values: [this.getTesoreriaGastosHeaders()] }),
      });
      if (!initRes.ok) throw new Error(`No se pudieron crear los encabezados de ${gastosSheetName} (HTTP ${initRes.status}).`);
    }
    return gastosSheetName;
  }

  private async readGastosRecords(): Promise<TreasuryExpenseRecord[]> {
    const { tesoreriaSpreadsheetId } = this.config.googleSheets;
    if (!tesoreriaSpreadsheetId) throw new Error('Falta configurar GOOGLE_SHEETS_TESORERIA_SPREADSHEET_ID.');
    const token = await this.getServiceAccountAccessToken();
    const sheetName = await this.ensureGastosSheet(token);
    const range = encodeURIComponent(`'${sheetName.replace(/'/g, "''")}'!A1:K1000`);
    const response = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(tesoreriaSpreadsheetId)}/values/${range}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) throw new Error(`No se pudieron leer los gastos (HTTP ${response.status}).`);
    const body = (await response.json()) as { values?: string[][] };
    const rows = body.values || [];
    const headers = (rows[0] || []).map((value) => this.normalizeHeader(String(value || '')));
    const index = (...names: string[]) => {
      for (const name of names) {
        const i = headers.indexOf(this.normalizeHeader(name));
        if (i >= 0) return i;
      }
      return -1;
    };
    const read = (row: string[], ...names: string[]) => {
      const i = index(...names);
      return i >= 0 ? String(row[i] ?? '').trim() : '';
    };
    return rows.slice(1).flatMap((row) => {
      const id = read(row, 'id');
      const fecha = read(row, 'fecha_gasto', 'fecha de gasto');
      const descripcion = read(row, 'descripcion', 'descripción');
      if (!id && !fecha && !descripcion) return [];
      return [{
        id: id || crypto.randomUUID(),
        fecha_gasto: fecha,
        descripcion,
        equipo_categoria: read(row, 'equipo_categoria', 'equipo / categoria', 'equipo / categoría', 'categoria'),
        tipo_gasto: read(row, 'tipo_gasto', 'tipo de gasto'),
        monto: read(row, 'monto', 'monto_cop', 'monto (cop)'),
        metodo_pago: read(row, 'metodo_pago', 'metodo de pago', 'método de pago'),
        responsable: read(row, 'responsable'),
        soporte_url: read(row, 'soporte_url', 'soporte (url)', 'soporte'),
        observaciones: read(row, 'observaciones'),
        estado: read(row, 'estado') || 'Registrado',
      } satisfies TreasuryExpenseRecord];
    });
  }

  async getTreasuryGastos(): Promise<TreasuryExpenseRecord[]> {
    return this.readGastosRecords();
  }

  async createTreasuryGasto(input: Omit<TreasuryExpenseRecord, 'id'>): Promise<TreasuryExpenseRecord> {
    const records = await this.readGastosRecords();
    const nextNum = records.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
    const record: TreasuryExpenseRecord = { ...input, id: String(nextNum) };
    const { tesoreriaSpreadsheetId } = this.config.googleSheets;
    const token = await this.getServiceAccountAccessToken();
    const sheetName = await this.ensureGastosSheet(token);
    const baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(tesoreriaSpreadsheetId!)}`;
    const appendRange = encodeURIComponent(`'${sheetName.replace(/'/g, "''")}'!A:K`);
    const appendRes = await fetch(`${baseUrl}/values/${appendRange}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ values: [this.tesoreriaGastoToRow(record)] }),
    });
    if (!appendRes.ok) {
      const detail = await appendRes.text().catch(() => '');
      throw new Error(`No se pudo guardar el gasto en Google Sheets (HTTP ${appendRes.status}). ${detail.slice(0, 180)}`);
    }
    return record;
  }

  private getTreasuryAccountHeaders(kind: 'cobrar' | 'pagar'): string[] {
    return [
      'ID',
      'Fecha de emisión',
      'Fecha de vencimiento',
      kind === 'cobrar' ? 'Deudor / cliente' : 'Acreedor / proveedor',
      'Concepto / descripción',
      'Equipo / categoría',
      'Monto (COP)',
      'Saldo pendiente (COP)',
      'Responsable',
      'Soporte (URL)',
      'Observaciones',
      'Estado',
    ];
  }

  private treasuryAccountToRow(record: TreasuryAccountRecord): string[] {
    return [
      record.id,
      record.fecha_emision,
      record.fecha_vencimiento,
      record.tercero,
      record.descripcion,
      record.equipo_categoria,
      record.monto,
      record.saldo_pendiente,
      record.responsable,
      record.soporte_url,
      record.observaciones,
      record.estado,
    ];
  }

  private getTreasuryAccountSheetName(kind: 'cobrar' | 'pagar'): string {
    return kind === 'cobrar'
      ? this.config.googleSheets.cuentasPorCobrarSheetName
      : this.config.googleSheets.cuentasPorPagarSheetName;
  }

  private async ensureTreasuryAccountSheet(token: string, kind: 'cobrar' | 'pagar'): Promise<string> {
    const { tesoreriaSpreadsheetId } = this.config.googleSheets;
    const sheetName = this.getTreasuryAccountSheetName(kind);
    if (!tesoreriaSpreadsheetId) throw new Error('Falta configurar GOOGLE_SHEETS_TESORERIA_SPREADSHEET_ID.');
    const baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(tesoreriaSpreadsheetId)}`;
    const metadataRes = await fetch(`${baseUrl}?fields=sheets.properties(sheetId,title)`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!metadataRes.ok) throw new Error(`No se pudieron consultar las hojas de tesorería (HTTP ${metadataRes.status}).`);
    const metadata = (await metadataRes.json()) as { sheets?: Array<{ properties?: { sheetId?: number; title?: string } }> };
    const existing = metadata.sheets?.find((sheet) => sheet.properties?.title === sheetName);
    if (!existing) {
      const createRes = await fetch(`${baseUrl}:batchUpdate`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ requests: [{ addSheet: { properties: { title: sheetName, gridProperties: { frozenRowCount: 1 } } } }] }),
      });
      if (!createRes.ok) throw new Error(`No se pudo crear la hoja ${sheetName} (HTTP ${createRes.status}).`);
    }
    const escaped = sheetName.replace(/'/g, "''");
    const headerRange = encodeURIComponent(`'${escaped}'!A1:L1`);
    const headerRes = await fetch(`${baseUrl}/values/${headerRange}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!headerRes.ok) throw new Error(`No se pudieron leer los encabezados de ${sheetName} (HTTP ${headerRes.status}).`);
    const headerBody = (await headerRes.json()) as { values?: string[][] };
    const current = (headerBody.values?.[0] || []).map((v) => String(v || '').trim());
    if (current.length === 0) {
      const initRes = await fetch(`${baseUrl}/values/${encodeURIComponent(`'${escaped}'!A1`)}?valueInputOption=RAW`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ values: [this.getTreasuryAccountHeaders(kind)] }),
      });
      if (!initRes.ok) throw new Error(`No se pudieron crear los encabezados de ${sheetName} (HTTP ${initRes.status}).`);
    }
    return sheetName;
  }

  private async readTreasuryAccountRecords(kind: 'cobrar' | 'pagar'): Promise<TreasuryAccountRecord[]> {
    const { tesoreriaSpreadsheetId } = this.config.googleSheets;
    if (!tesoreriaSpreadsheetId) throw new Error('Falta configurar GOOGLE_SHEETS_TESORERIA_SPREADSHEET_ID.');
    const token = await this.getServiceAccountAccessToken();
    const sheetName = await this.ensureTreasuryAccountSheet(token, kind);
    const range = encodeURIComponent(`'${sheetName.replace(/'/g, "''")}'!A1:L1000`);
    const response = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(tesoreriaSpreadsheetId)}/values/${range}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) throw new Error(`No se pudieron leer los registros de ${sheetName} (HTTP ${response.status}).`);
    const body = (await response.json()) as { values?: string[][] };
    const rows = body.values || [];
    const headers = (rows[0] || []).map((value) => this.normalizeHeader(String(value || '')));
    const index = (...names: string[]) => {
      for (const name of names) {
        const i = headers.indexOf(this.normalizeHeader(name));
        if (i >= 0) return i;
      }
      return -1;
    };
    const read = (row: string[], ...names: string[]) => {
      const i = index(...names);
      return i >= 0 ? String(row[i] ?? '').trim() : '';
    };
    return rows.slice(1).flatMap((row) => {
      const id = read(row, 'id');
      const fechaEmision = read(row, 'fecha_emision', 'fecha de emisión', 'fecha de emision', 'fecha');
      const tercero = read(row, 'deudor_cliente', 'deudor / cliente', 'acreedor_proveedor', 'acreedor / proveedor', 'tercero', 'cliente', 'proveedor');
      const descripcion = read(row, 'concepto_descripcion', 'concepto / descripción', 'concepto / descripcion', 'descripcion', 'descripción', 'concepto');
      if (!id && !fechaEmision && !tercero && !descripcion) return [];
      return [{
        id: id || crypto.randomUUID(),
        fecha_emision: fechaEmision,
        fecha_vencimiento: read(row, 'fecha_vencimiento', 'fecha de vencimiento', 'vencimiento'),
        tercero,
        descripcion,
        equipo_categoria: read(row, 'equipo_categoria', 'equipo / categoria', 'equipo / categoría', 'categoria'),
        monto: read(row, 'monto', 'monto_cop', 'monto (cop)'),
        saldo_pendiente: read(row, 'saldo_pendiente', 'saldo pendiente (cop)', 'saldo pendiente', 'saldo'),
        responsable: read(row, 'responsable'),
        soporte_url: read(row, 'soporte_url', 'soporte (url)', 'soporte'),
        observaciones: read(row, 'observaciones'),
        estado: read(row, 'estado') || 'Pendiente',
      } satisfies TreasuryAccountRecord];
    });
  }

  private async createTreasuryAccountRecord(kind: 'cobrar' | 'pagar', input: Omit<TreasuryAccountRecord, 'id'>): Promise<TreasuryAccountRecord> {
    const records = await this.readTreasuryAccountRecords(kind);
    const nextNum = records.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
    const record: TreasuryAccountRecord = { ...input, id: String(nextNum) };
    const { tesoreriaSpreadsheetId } = this.config.googleSheets;
    const token = await this.getServiceAccountAccessToken();
    const sheetName = await this.ensureTreasuryAccountSheet(token, kind);
    const baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(tesoreriaSpreadsheetId!)}`;
    const appendRange = encodeURIComponent(`'${sheetName.replace(/'/g, "''")}'!A:L`);
    const appendRes = await fetch(`${baseUrl}/values/${appendRange}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ values: [this.treasuryAccountToRow(record)] }),
    });
    if (!appendRes.ok) {
      const detail = await appendRes.text().catch(() => '');
      throw new Error(`No se pudo guardar en ${sheetName} (HTTP ${appendRes.status}). ${detail.slice(0, 180)}`);
    }
    return record;
  }

  async getTreasuryCuentasPorCobrar(): Promise<TreasuryAccountRecord[]> {
    return this.readTreasuryAccountRecords('cobrar');
  }

  async createTreasuryCuentaPorCobrar(input: Omit<TreasuryAccountRecord, 'id'>): Promise<TreasuryAccountRecord> {
    return this.createTreasuryAccountRecord('cobrar', input);
  }

  async getTreasuryCuentasPorPagar(): Promise<TreasuryAccountRecord[]> {
    return this.readTreasuryAccountRecords('pagar');
  }

  async createTreasuryCuentaPorPagar(input: Omit<TreasuryAccountRecord, 'id'>): Promise<TreasuryAccountRecord> {
    return this.createTreasuryAccountRecord('pagar', input);
  }

  getSheetsStatus(): SheetsStatusInfo {
    const configured = this.isSheetsConfigured();
    const rawId = this.config.googleSheets.spreadsheetId;
    const masked =
      rawId && rawId.length > 10 ? `${rawId.slice(0, 5)}...${rawId.slice(-4)}` : rawId ? 'Configurado' : null;
    const store = this.ensureStoreInitialized();

    return {
      configured,
      source: configured && !this.lastSheetsError ? 'google-sheets' : 'local-store',
      spreadsheetIdMasked: masked,
      sheetName: this.resolvedRecordsSheetName || this.config.googleSheets.sheetName,
      lastSyncAt: store.lastSyncAt,
      cacheBehavior: configured
        ? 'Caché en memoria con revalidación cada 60 segundos. Los datos durables se guardan en Google Sheets y los archivos en Google Drive (sin almacenamiento local persistente).'
        : 'Sin credenciales de Google configuradas: los datos no se persisten localmente; configura Google Sheets/Drive para almacenamiento durable.',
      lastError: this.lastSheetsError,
      headers: [...SHEET_HEADERS],
    };
  }

  async listTreasuryRoutingProposals(): Promise<import('../../shared/types').TreasuryRoutingProposal[]> {
    const saved = await this.readSystemJson<import('../../shared/types').TreasuryRoutingProposal[]>('tesoreria_routing_queue');
    return Array.isArray(saved) ? saved : [];
  }

  private async saveTreasuryRoutingProposals(items: import('../../shared/types').TreasuryRoutingProposal[]): Promise<void> {
    await this.writeSystemJson('tesoreria_routing_queue', items);
  }

  async generateTreasuryRoutingProposals(): Promise<{ created: number; total: number; proposals: import('../../shared/types').TreasuryRoutingProposal[] }> {
    const ledger = await this.getTreasuryLibroDiario();
    const existing = await this.listTreasuryRoutingProposals();
    const known = new Set(existing.map((p) => p.ledgerId + '::' + p.suggestedTarget));
    const created: import('../../shared/types').TreasuryRoutingProposal[] = [];
    for (const row of ledger) {
      const tipo = String((row as any).tipo || '').toLowerCase();
      const cuenta = String(row.cuenta_contable || '').toLowerCase();
      const codigo = String(row.codigo_puc || '').trim();
      const debito = Number(String(row.debito || '').replace(/[^0-9.-]/g, '')) || 0;
      const credito = Number(String(row.credito || '').replace(/[^0-9.-]/g, '')) || 0;
      let suggestedTarget: 'ingresos' | 'gastos' | null = null;
      let reason = '';
      if (tipo.includes('ingreso') || cuenta.includes('ingreso') || cuenta.includes('venta') || codigo.startsWith('4')) {
        suggestedTarget = 'ingresos'; reason = 'Clasificado como ingreso por tipo/cuenta/PUC.';
      } else if (tipo.includes('gasto') || cuenta.includes('gasto') || cuenta.includes('costo') || codigo.startsWith('5') || codigo.startsWith('6')) {
        suggestedTarget = 'gastos'; reason = 'Clasificado como gasto/costo por tipo/cuenta/PUC.';
      } else if (debito > 0 && credito === 0) {
        suggestedTarget = 'ingresos'; reason = 'Heurística: movimiento con débito sin crédito (revisar).';
      } else if (credito > 0 && debito === 0) {
        suggestedTarget = 'gastos'; reason = 'Heurística: movimiento con crédito sin débito (revisar).';
      }
      if (!suggestedTarget) continue;
      const key = row.id + '::' + suggestedTarget;
      if (known.has(key)) continue;
      created.push({
        id: 'route-' + crypto.randomUUID().slice(0, 8),
        ledgerId: row.id,
        fecha: row.fecha || '',
        descripcion: row.descripcion || '',
        monto: row.debito || row.credito || '',
        cuenta_contable: row.cuenta_contable || '',
        codigo_puc: row.codigo_puc || '',
        tercero: row.tercero || '',
        soporte_url: row.soporte_url || '',
        observaciones: row.observaciones || '',
        suggestedTarget,
        reason,
        status: 'pendiente',
        createdAt: new Date().toISOString(),
        approvedAt: null,
        approvedBy: null,
        targetRecordId: null,
      });
      known.add(key);
    }
    const next = [...created, ...existing].slice(0, 500);
    if (created.length) await this.saveTreasuryRoutingProposals(next);
    return { created: created.length, total: next.length, proposals: next };
  }

  async approveTreasuryRoutingProposal(id: string, approvedBy: string, target?: 'ingresos' | 'gastos'): Promise<{ ok: boolean; error?: string; proposal?: import('../../shared/types').TreasuryRoutingProposal }> {
    const items = await this.listTreasuryRoutingProposals();
    const idx = items.findIndex((p) => p.id === id);
    if (idx < 0) return { ok: false, error: 'Propuesta no encontrada.' };
    const current = items[idx];
    if (current.status === 'aprobado') return { ok: true, proposal: current };
    const chosen = target || current.suggestedTarget;
    let targetRecordId: string | null = null;
    if (chosen === 'ingresos') {
      const rec = await this.createTreasuryIngreso({
        fecha_ingreso: current.fecha,
        descripcion: current.descripcion,
        equipo_categoria: 'Libro Diario',
        tipo_ingreso: current.cuenta_contable || 'Ingreso',
        monto: current.monto,
        metodo_pago: '',
        responsable: current.tercero,
        soporte_url: current.soporte_url,
        observaciones: [current.observaciones, 'Aprobado desde Libro Diario #' + current.ledgerId].filter(Boolean).join(' | '),
        estado: 'Registrado',
      });
      targetRecordId = rec.id;
    } else {
      const rec = await this.createTreasuryGasto({
        fecha_gasto: current.fecha,
        descripcion: current.descripcion,
        equipo_categoria: 'Libro Diario',
        tipo_gasto: current.cuenta_contable || 'Gasto',
        monto: current.monto,
        metodo_pago: '',
        responsable: current.tercero,
        soporte_url: current.soporte_url,
        observaciones: [current.observaciones, 'Aprobado desde Libro Diario #' + current.ledgerId].filter(Boolean).join(' | '),
        estado: 'Registrado',
      });
      targetRecordId = rec.id;
    }
    const updated = { ...current, status: 'aprobado' as const, approvedAt: new Date().toISOString(), approvedBy, targetRecordId, suggestedTarget: chosen };
    items[idx] = updated;
    await this.saveTreasuryRoutingProposals(items);
    return { ok: true, proposal: updated };
  }

  private treasuryNotificationHeaders() {
    return ['id','fecha_revision','modulo','hoja','fecha_movimiento','detalle','estado','creado_en','resuelto_en'];
  }

  async listTreasuryNotifications(): Promise<import('../../shared/types').TreasuryNotification[]> {
    const { tesoreriaSpreadsheetId, tesoreriaNotificationsSheetName } = this.config.googleSheets;
    if (!tesoreriaSpreadsheetId) return [];
    const token = await this.getServiceAccountAccessToken();
    const range = encodeURIComponent(`'${tesoreriaNotificationsSheetName.replace(/'/g, "''")}'!A1:I1000`);
    const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(tesoreriaSpreadsheetId)}/values/${range}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.status === 400 || res.status === 404) return []; // La hoja aún puede no existir.
    if (!res.ok) throw new Error(`No se pudo leer Notificaciones (HTTP ${res.status}).`);
    const body = (await res.json()) as { values?: string[][] };
    const rows = body.values || [];
    if (rows.length === 0) return [];
    const headers = rows[0].map((h) => String(h || '').trim().toLowerCase());
    const idx = (name: string) => headers.indexOf(name);
    const read = (row: string[], name: string) => { const i = idx(name); return i >= 0 ? String(row[i] ?? '').trim() : ''; };
    return rows.slice(1).flatMap((row) => {
      const id = read(row,'id');
      if (!id) return [];
      const estadoRaw = read(row,'estado').toLowerCase();
      const estado: 'notificacion' | 'aprobado' | 'rechazado' = estadoRaw === 'aprobado' ? 'aprobado' : estadoRaw === 'rechazado' ? 'rechazado' : 'notificacion';
      return [{
        id,
        fecha_revision: read(row,'fecha_revision'),
        modulo: read(row,'modulo'),
        hoja: read(row,'hoja'),
        fecha_movimiento: read(row,'fecha_movimiento'),
        detalle: read(row,'detalle'),
        estado,
        creado_en: read(row,'creado_en'),
        resuelto_en: read(row,'resuelto_en'),
      }];
    }).reverse();
  }

  async appendTreasuryNotification(input: Omit<import('../../shared/types').TreasuryNotification, 'id' | 'creado_en' | 'resuelto_en'> & { estado?: 'notificacion' | 'aprobado' | 'rechazado' }): Promise<import('../../shared/types').TreasuryNotification> {
    const { tesoreriaSpreadsheetId, tesoreriaNotificationsSheetName } = this.config.googleSheets;
    if (!tesoreriaSpreadsheetId) throw new Error('Falta configurar GOOGLE_SHEETS_TESORERIA_SPREADSHEET_ID.');
    const token = await this.getServiceAccountAccessToken();
    const baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(tesoreriaSpreadsheetId)}`;
    // ensure sheet/header
    const metaRes = await fetch(`${baseUrl}?fields=sheets.properties(title)`, { headers: { Authorization: `Bearer ${token}` } });
    if (metaRes.ok) {
      const meta = (await metaRes.json()) as { sheets?: Array<{ properties?: { title?: string } }> };
      const exists = meta.sheets?.some((s) => s.properties?.title === tesoreriaNotificationsSheetName);
      if (!exists) {
        await fetch(`${baseUrl}:batchUpdate`, { method:'POST', headers:{ Authorization:`Bearer ${token}`, 'Content-Type':'application/json' }, body: JSON.stringify({ requests:[{ addSheet:{ properties:{ title: tesoreriaNotificationsSheetName, gridProperties:{ frozenRowCount:1 } } } }] }) });
        await fetch(`${baseUrl}/values/${encodeURIComponent("'" + tesoreriaNotificationsSheetName + "'!A1:I1")}?valueInputOption=RAW`, { method:'PUT', headers:{ Authorization:`Bearer ${token}`, 'Content-Type':'application/json' }, body: JSON.stringify({ values:[this.treasuryNotificationHeaders()] }) });
      }
    }
    const record: import('../../shared/types').TreasuryNotification = {
      id: 'notif-' + crypto.randomUUID().slice(0,8),
      fecha_revision: input.fecha_revision || '',
      modulo: input.modulo || '',
      hoja: input.hoja || '',
      fecha_movimiento: input.fecha_movimiento || '',
      detalle: input.detalle || '',
      estado: input.estado || 'notificacion',
      creado_en: new Date().toISOString(),
      resuelto_en: '',
    };
    const appendRes = await fetch(`${baseUrl}/values/${encodeURIComponent("'" + tesoreriaNotificationsSheetName + "'!A:I")}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, {
      method:'POST', headers:{ Authorization:`Bearer ${token}`, 'Content-Type':'application/json' },
      body: JSON.stringify({ values: [[record.id, record.fecha_revision, record.modulo, record.hoja, record.fecha_movimiento, record.detalle, record.estado, record.creado_en, record.resuelto_en]] }),
    });
    if (!appendRes.ok) throw new Error(`No se pudo guardar la notificación (HTTP ${appendRes.status}).`);
    return record;
  }

  async setTreasuryNotificationStatus(id: string, estado: 'aprobado' | 'rechazado'): Promise<import('../../shared/types').TreasuryNotification | null> {
    const { tesoreriaSpreadsheetId, tesoreriaNotificationsSheetName } = this.config.googleSheets;
    if (!tesoreriaSpreadsheetId) throw new Error('Falta configurar GOOGLE_SHEETS_TESORERIA_SPREADSHEET_ID.');
    const token = await this.getServiceAccountAccessToken();
    const baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(tesoreriaSpreadsheetId)}`;
    const range = encodeURIComponent(`'${tesoreriaNotificationsSheetName.replace(/'/g, "''")}'!A2:I1000`);
    const res = await fetch(`${baseUrl}/values/${range}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error(`No se pudo leer Notificaciones (HTTP ${res.status}).`);
    const body = (await res.json()) as { values?: string[][] };
    const rows = body.values || [];
    const rowIndex = rows.findIndex((r) => String(r[0] || '') === id);
    if (rowIndex < 0) return null;
    const sheetRow = rowIndex + 2;
    const current = rows[rowIndex];
    const resolvedAt = new Date().toISOString();
    const updated: import('../../shared/types').TreasuryNotification = {
      id,
      fecha_revision: String(current[1]||''),
      modulo: String(current[2]||''),
      hoja: String(current[3]||''),
      fecha_movimiento: String(current[4]||''),
      detalle: String(current[5]||''),
      estado,
      creado_en: String(current[7]||''),
      resuelto_en: resolvedAt,
    };
    const updateRes = await fetch(`${baseUrl}/values/${encodeURIComponent("'" + tesoreriaNotificationsSheetName + "'!A"+sheetRow+":I"+sheetRow)}?valueInputOption=RAW`, {
      method:'PUT', headers:{ Authorization:`Bearer ${token}`, 'Content-Type':'application/json' },
      body: JSON.stringify({ values: [[updated.id, updated.fecha_revision, updated.modulo, updated.hoja, updated.fecha_movimiento, updated.detalle, updated.estado, updated.creado_en, updated.resuelto_en]] }),
    });
    if (!updateRes.ok) throw new Error(`No se pudo actualizar la notificación (HTTP ${updateRes.status}).`);
    return updated;
  }

  async runTreasuryDailyVerification(): Promise<{ created: number; checked: string[]; notifications: import('../../shared/types').TreasuryNotification[] }> {
    const config = this.config.googleSheets;
    if (!config.tesoreriaSpreadsheetId) throw new Error('Google Sheets de Tesorería no está configurado.');
    const token = await this.getServiceAccountAccessToken();
    const dateParts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Bogota', year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(new Date());
    const part = (type: string) => dateParts.find((p) => p.type === type)?.value || '';
    const year = part('year'), month = part('month'), day = part('day');
    const today = `${year}-${month}-${day}`;
    const checks = [
      { modulo: 'Tesorería / Libro Diario', hoja: config.libroDiarioSheetName, dateKeys: ['fecha'] },
      { modulo: 'Tesorería / Ingresos', hoja: config.ingresosSheetName, dateKeys: ['fecha_ingreso'] },
      { modulo: 'Tesorería / Gastos', hoja: config.gastosSheetName, dateKeys: ['fecha_gasto'] },
      { modulo: 'Tesorería / Cuentas por cobrar', hoja: config.cuentasPorCobrarSheetName, dateKeys: ['fecha_emision', 'fecha_vencimiento'] },
      { modulo: 'Tesorería / Cuentas por pagar', hoja: config.cuentasPorPagarSheetName, dateKeys: ['fecha_emision', 'fecha_vencimiento'] },
    ];
    const results: Array<{ modulo: string; hoja: string; count: number }> = [];
    for (const check of checks) {
      const range = encodeURIComponent("'" + check.hoja.replace(/'/g, "''") + "'!A1:AZ2000");
      const url = 'https://sheets.googleapis.com/v4/spreadsheets/' + encodeURIComponent(config.tesoreriaSpreadsheetId) + '/values/' + range;
      const response = await fetch(url, { headers: { Authorization: 'Bearer ' + token } });
      if (!response.ok) throw new Error('No se pudo verificar ' + check.hoja + ' (HTTP ' + response.status + ').');
      const body = await response.json() as { values?: string[][] };
      const rows = body.values || [];
      const headers = (rows[0] || []).map((v) => String(v).trim().toLowerCase());
      const indexes = check.dateKeys.map((key) => headers.indexOf(key)).filter((i) => i >= 0);
      if (indexes.length !== check.dateKeys.length) throw new Error('Faltan columnas de fecha en ' + check.hoja + '.');
      const count = rows.slice(1).filter((row) => indexes.some((i) => {
        const date = String(row[i] || '').trim();
        return date.slice(0, 10) === today || date.split(' ')[0] === [day, month, year].join('/') ||
          date.split(' ')[0] === [String(Number(day)), String(Number(month)), year].join('/');
      })).length;
      results.push({ modulo: check.modulo, hoja: check.hoja, count });
    }
    const existing = await this.listTreasuryNotifications();
    const keys = new Set(existing.map((n) => [n.fecha_revision, n.hoja, n.fecha_movimiento, n.detalle].join('|')));
    let created = 0;
    for (const result of results) {
      const detalle = result.count
        ? 'Se detectaron ' + result.count + ' movimiento(s) con fecha de hoy en ' + result.hoja + '.'
        : 'No se detectaron movimientos con fecha de hoy en ' + result.hoja + '.';
      const key = [today, result.hoja, today, detalle].join('|');
      if (keys.has(key)) continue;
      await this.appendTreasuryNotification({
        fecha_revision: today, modulo: result.modulo, hoja: result.hoja,
        fecha_movimiento: today, detalle, estado: 'notificacion',
      });
      keys.add(key);
      created++;
    }
    return { created, checked: results.map((result) => result.hoja), notifications: await this.listTreasuryNotifications() };
  }

  private libroMayorHeaders() {
    return ['fecha', 'periodo', 'codigo_puc', 'cuenta_contable', 'saldo_inicial_debito', 'saldo_inicial_credito', 'movimientos_debito', 'movimientos_credito', 'nuevo_saldo_debito', 'nuevo_saldo_credito'];
  }

  async getTreasuryLibroMayor(): Promise<Array<{ fecha: string; periodo:string; codigo_puc:string; cuenta_contable:string; saldo_inicial_debito:string; saldo_inicial_credito:string; movimientos_debito:string; movimientos_credito:string; nuevo_saldo_debito:string; nuevo_saldo_credito:string }>> {
    const { tesoreriaSpreadsheetId, libroMayorSheetName } = this.config.googleSheets as any;
    if (!tesoreriaSpreadsheetId) return [];
    const token = await this.getServiceAccountAccessToken();
    const range = encodeURIComponent(`'${String(libroMayorSheetName).replace(/'/g, "''")}'!A1:J2000`);
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(tesoreriaSpreadsheetId)}/values/${range}`;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) return [];
    const body = (await res.json()) as { values?: string[][] };
    const rows = body.values || [];
    if (rows.length <= 1) return [];
    const headers = rows[0].map((h) => String(h || '').trim().toLowerCase());
    const idx = (name: string) => headers.indexOf(name);
    const read = (row: string[], name: string) => { const i = idx(name); return i >= 0 ? String(row[i] ?? '').trim() : ''; };
    return rows.slice(1).map((row) => ({
      fecha: read(row, 'fecha'),
      periodo: read(row,'periodo') || read(row,'mes') || (read(row,'fecha') ? String(read(row,'fecha')).slice(0,7) : ''),
      codigo_puc: read(row,'codigo_puc'),
      cuenta_contable: read(row,'cuenta_contable'),
      saldo_inicial_debito: read(row,'saldo_inicial_debito'),
      saldo_inicial_credito: read(row,'saldo_inicial_credito'),
      movimientos_debito: read(row,'movimientos_debito'),
      movimientos_credito: read(row,'movimientos_credito'),
      nuevo_saldo_debito: read(row,'nuevo_saldo_debito'),
      nuevo_saldo_credito: read(row,'nuevo_saldo_credito'),
    })).filter((r) => r.fecha || r.periodo || r.codigo_puc || r.cuenta_contable || r.movimientos_debito || r.movimientos_credito || r.nuevo_saldo_debito || r.nuevo_saldo_credito);
  }

  async generateTreasuryLibroMayor(): Promise<{ rows: number; periods: string[] }> {
    const { tesoreriaSpreadsheetId, libroMayorSheetName } = this.config.googleSheets as any;
    if (!tesoreriaSpreadsheetId) throw new Error('Falta configurar GOOGLE_SHEETS_TESORERIA_SPREADSHEET_ID.');
    const diario = await this.getTreasuryLibroDiario();
    const toNum = (v: string) => { const n = Number(String(v||'').replace(/[^0-9.-]/g,'')); return Number.isFinite(n)?n:0; };
    const normDate = (input: string): string => {
      const raw = String(input||'').trim();
      if (!raw) return '';
      const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
      const dmy = raw.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})/);
      if (dmy) return `${dmy[3]}-${dmy[2].padStart(2,'0')}-${dmy[1].padStart(2,'0')}`;
      const dt = new Date(raw);
      if (!Number.isNaN(dt.getTime())) return `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`;
      return '';
    };
    const monthKey = (d: string) => { const n = normDate(d); return n ? n.slice(0,7) : ''; };
    const periodEndDate = (periodo: string) => {
      const m = String(periodo || '').match(/^(\d{4})-(\d{2})$/);
      if (!m) return '';
      const end = new Date(Number(m[1]), Number(m[2]), 0); // last day of month
      return `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, '0')}-${String(end.getDate()).padStart(2, '0')}`;
    };

    const periodSet = new Set<string>();
    const accountMap = new Map<string, { codigo_puc:string; cuenta_contable:string }>();
    for (const r of diario) {
      const periodo = monthKey(r.fecha);
      if (periodo) periodSet.add(periodo);
      const codigo = String(r.codigo_puc || '').trim();
      const cuenta = String(r.cuenta_contable || '').trim() || 'Sin cuenta';
      const key = `${codigo}__${cuenta}`.toLowerCase();
      if (!accountMap.has(key)) accountMap.set(key, { codigo_puc: codigo, cuenta_contable: cuenta });
    }
    const periods = Array.from(periodSet).sort();
    if (periods.length === 0 && diario.length > 0) periods.push('Sin periodo');

    const movMap = new Map<string, { debito:number; credito:number }>();
    for (const r of diario) {
      const periodo = monthKey(r.fecha) || (periods[0] || 'Sin periodo');
      const codigo = String(r.codigo_puc || '').trim();
      const cuenta = String(r.cuenta_contable || '').trim() || 'Sin cuenta';
      const key = `${periodo}__${codigo}__${cuenta}`.toLowerCase();
      const curr = movMap.get(key) || { debito: 0, credito: 0 };
      curr.debito += toNum(r.debito);
      curr.credito += toNum(r.credito);
      movMap.set(key, curr);
    }

    const accounts = Array.from(accountMap.values()).sort((a,b)=>(a.codigo_puc||a.cuenta_contable).localeCompare(b.codigo_puc||b.cuenta_contable,'es'));
    const prevSaldo = new Map<string, number>();
    for (const a of accounts) prevSaldo.set(`${a.codigo_puc}__${a.cuenta_contable}`.toLowerCase(), 0);

    const rows: Array<{fecha:string; periodo:string; codigo_puc:string; cuenta_contable:string; saldo_inicial_debito:string; saldo_inicial_credito:string; movimientos_debito:string; movimientos_credito:string; nuevo_saldo_debito:string; nuevo_saldo_credito:string;}> = [];
    for (const periodo of periods) {
      const fecha = periodEndDate(periodo);
      for (const a of accounts) {
        const accKey = `${a.codigo_puc}__${a.cuenta_contable}`.toLowerCase();
        const movKey = `${periodo}__${a.codigo_puc}__${a.cuenta_contable}`.toLowerCase();
        const mov = movMap.get(movKey) || { debito: 0, credito: 0 };
        const saldoInicial = prevSaldo.get(accKey) || 0;
        const nuevoSaldo = saldoInicial + mov.debito - mov.credito;
        if (saldoInicial !== 0 || mov.debito !== 0 || mov.credito !== 0 || nuevoSaldo !== 0) {
          rows.push({
            fecha,
            periodo,
            codigo_puc: a.codigo_puc,
            cuenta_contable: a.cuenta_contable,
            saldo_inicial_debito: saldoInicial > 0 ? String(saldoInicial) : '',
            saldo_inicial_credito: saldoInicial < 0 ? String(Math.abs(saldoInicial)) : '',
            movimientos_debito: mov.debito ? String(mov.debito) : '',
            movimientos_credito: mov.credito ? String(mov.credito) : '',
            nuevo_saldo_debito: nuevoSaldo > 0 ? String(nuevoSaldo) : '',
            nuevo_saldo_credito: nuevoSaldo < 0 ? String(Math.abs(nuevoSaldo)) : '',
          });
        }
        prevSaldo.set(accKey, nuevoSaldo);
      }
    }

    const token = await this.getServiceAccountAccessToken();
    const baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(tesoreriaSpreadsheetId)}`;
    const metaRes = await fetch(`${baseUrl}?fields=sheets.properties(title)`, { headers: { Authorization: `Bearer ${token}` } });
    if (metaRes.ok) {
      const meta = (await metaRes.json()) as { sheets?: Array<{ properties?: { title?: string } }> };
      const exists = meta.sheets?.some((sh) => sh.properties?.title === libroMayorSheetName);
      if (!exists) {
        await fetch(`${baseUrl}:batchUpdate`, { method:'POST', headers:{ Authorization:`Bearer ${token}`, 'Content-Type':'application/json' }, body: JSON.stringify({ requests:[{ addSheet:{ properties:{ title: libroMayorSheetName, gridProperties:{ frozenRowCount:1 } } } }] }) });
      }
    }
    const clearRange = encodeURIComponent(`'${String(libroMayorSheetName).replace(/'/g, "''")}'!A1:J5000`);
    await fetch(`${baseUrl}/values/${clearRange}:clear`, { method:'POST', headers:{ Authorization:`Bearer ${token}`, 'Content-Type':'application/json' }, body: '{}' });
    const values = [this.libroMayorHeaders(), ...rows.map((r) => [r.fecha,r.periodo,r.codigo_puc,r.cuenta_contable,r.saldo_inicial_debito,r.saldo_inicial_credito,r.movimientos_debito,r.movimientos_credito,r.nuevo_saldo_debito,r.nuevo_saldo_credito])];
    const putRange = encodeURIComponent(`'${String(libroMayorSheetName).replace(/'/g, "''")}'!A1:J${values.length}`);
    const putRes = await fetch(`${baseUrl}/values/${putRange}?valueInputOption=RAW`, { method:'PUT', headers:{ Authorization:`Bearer ${token}`, 'Content-Type':'application/json' }, body: JSON.stringify({ values }) });
    if (!putRes.ok) throw new Error(`No se pudo escribir Libro Mayor (HTTP ${putRes.status}).`);
    return { rows: rows.length, periods };
  }
  async getPucAccounts(): Promise<Array<{ codigo: string; nombre: string; nivel: 'clase' | 'grupo' | 'cuenta' | 'subcuenta' }>> {
    const { spreadsheetId, pucSheetName } = this.config.googleSheets;
    if (!spreadsheetId) throw new Error('Falta configurar GOOGLE_SHEETS_SPREADSHEET_ID.');
    const token = await this.getServiceAccountAccessToken();
    const range = encodeURIComponent(`'${pucSheetName.replace(/'/g, "''")}'!A1:D5000`);
    const response = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${range}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) throw new Error(`No se pudo leer la hoja PUC (HTTP ${response.status}).`);
    const body = (await response.json()) as { values?: string[][] };
    const rows = body.values || [];
    const headers = (rows[0] || []).map((value) => this.normalizeHeader(String(value || '')));
    const index = (...names: string[]) => {
      for (const name of names) { const i = headers.indexOf(this.normalizeHeader(name)); if (i >= 0) return i; }
      return -1;
    };
    const read = (row: string[], ...names: string[]) => { const i = index(...names); return i >= 0 ? String(row[i] ?? '').trim() : ''; };
    const out: Array<{ codigo: string; nombre: string; nivel: 'clase' | 'grupo' | 'cuenta' | 'subcuenta' }> = [];
    for (const row of rows.slice(1)) {
      const codigo = read(row, 'codigo', 'código', 'code').replace(/s+/g, '');
      const nombre = read(row, 'nombre', 'denominacion', 'denominación', 'cuenta contable', 'descripcion', 'descripción', 'name');
      const nivelRaw = read(row, 'nivel', 'tipo', 'level').toLowerCase();
      if (!codigo || !nombre) continue;
      let nivel: 'clase' | 'grupo' | 'cuenta' | 'subcuenta' =
        nivelRaw.includes('clase') ? 'clase'
        : nivelRaw.includes('grupo') ? 'grupo'
        : nivelRaw.includes('sub') ? 'subcuenta'
        : nivelRaw.includes('cuenta') ? 'cuenta'
        : (codigo.length === 1 ? 'clase' : codigo.length === 2 ? 'grupo' : codigo.length <= 4 ? 'cuenta' : 'subcuenta');
      out.push({ codigo, nombre, nivel });
    }
    return out;
  }

}
