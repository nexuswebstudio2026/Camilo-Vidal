import { randomInt } from 'node:crypto';

type Cell = string | null;
type RowValues = Record<string, string>;

const normalizeHeader = (value: unknown) => String(value ?? '').trim().toLowerCase();

const sheetRange = (sheet: string, address?: string) =>
  `'${sheet.replace(/'/g, "''")}'${address ? `!${address}` : ''}`;

function columnName(index: number): string {
  let result = '';
  for (let number = index + 1; number > 0; number = Math.floor((number - 1) / 26)) {
    result = String.fromCharCode(65 + (number - 1) % 26) + result;
  }
  return result;
}

export class SheetRequestError extends Error {
  constructor(readonly status: number, message: string) {
    super(`${message} (HTTP ${status}).`);
  }
}

/** Only transport failures can reuse a previously approved public snapshot. */
export function isTemporarySheetFailure(error: unknown): boolean {
  return error instanceof SheetRequestError
    ? [408, 429].includes(error.status) || error.status >= 500
    : (error instanceof TypeError && error.cause !== undefined)
      || (error instanceof DOMException && error.name === 'TimeoutError');
}

export class SheetTable {
  private readonly baseUrl: string;

  constructor(spreadsheetId: string, private readonly token: string) {
    this.baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}`;
  }

  private headers(json = false): Record<string, string> {
    return {
      Authorization: `Bearer ${this.token}`,
      ...(json ? { 'Content-Type': 'application/json' } : {}),
    };
  }

  private async request(path: string, message: string, body?: object): Promise<Response> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      method: body ? 'POST' : 'GET',
      headers: this.headers(Boolean(body)),
      ...(body ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new SheetRequestError(response.status, message);
    return response;
  }

  async read(title: string): Promise<string[][] | null> {
    const response = await fetch(
      `${this.baseUrl}/values/${encodeURIComponent(sheetRange(title))}?majorDimension=ROWS`,
      { headers: this.headers(), signal: AbortSignal.timeout(10_000) },
    );
    if (response.status === 400) {
      const body = await response.json().catch(() => null) as { error?: { message?: string } } | null;
      if (/unable to parse range|no se puede analizar el intervalo/i.test(body?.error?.message ?? '')) {
        return null;
      }
    }
    if (!response.ok) throw new SheetRequestError(response.status, `No se pudo leer la hoja “${title}”`);
    const payload = await response.json() as { values?: unknown[][] };
    return (payload.values ?? []).map((row) => row.map((cell) => String(cell ?? '')));
  }

  private async updateValues(data: { range: string; values: Cell[][] }[], message: string) {
    await this.request('/values:batchUpdate', message, { valueInputOption: 'RAW', data });
  }

  private async prepare(
    title: string,
    mandatory: readonly string[],
    optional: readonly string[],
    aliases: Record<string, string>,
  ): Promise<{ headers: string[]; rows: string[][] }> {
    const rows = await this.read(title);
    const headers = [...(rows?.[0] ?? [])].map((header) => aliases[normalizeHeader(header)] ?? normalizeHeader(header));
    const missingMandatory = mandatory.filter((header) => !headers.includes(normalizeHeader(header)));
    if (headers.length && missingMandatory.length) {
      throw new Error(`La hoja “${title}” requiere las columnas ${missingMandatory.join(', ')}.`);
    }
    const missingOptional = optional.filter((header) => !headers.includes(normalizeHeader(header)));
    const missing = [...missingMandatory, ...missingOptional];
    if (!missing.length) return { headers, rows: rows ?? [] };

    // Leave existing cells, including values under unlabelled columns, untouched.
    const width = (rows ?? []).reduce((length, row) => Math.max(length, row.length), headers.length);
    const metadataResponse = await this.request(
      '?fields=sheets.properties(sheetId,title,gridProperties(columnCount))',
      'No se pudieron consultar las pestañas',
    );
    const metadata = await metadataResponse.json() as {
      sheets?: { properties?: { title: string; sheetId: number; gridProperties?: { columnCount: number } } }[];
    };
    const sheet = metadata.sheets?.find((item) => item.properties?.title === title)?.properties;
    if (rows === null && sheet) {
      throw new Error(`La estructura de “${title}” cambió durante el guardado. Actualiza la lista antes de reintentar.`);
    }
    if (!sheet) {
      await this.request(':batchUpdate', `No se pudo crear la hoja “${title}”`, {
        requests: [{ addSheet: { properties: { title, gridProperties: { frozenRowCount: 1 } } } }],
      });
    } else if (width + missing.length > (sheet.gridProperties?.columnCount ?? 0)) {
      await this.request(':batchUpdate', `No se pudo ampliar la hoja “${title}”`, {
        requests: [{ appendDimension: {
          sheetId: sheet.sheetId,
          dimension: 'COLUMNS',
          length: width + missing.length - (sheet.gridProperties?.columnCount ?? 0),
        } }],
      });
    }

    await this.updateValues(
      [{ range: sheetRange(title, `${columnName(width)}1`), values: [missing] }],
      `No se pudieron guardar los encabezados de “${title}”`,
    );
    while (headers.length < width) headers.push('');
    headers.push(...missing.map(normalizeHeader));
    return { headers, rows: rows ?? [headers] };
  }

  async write(
    title: string,
    mandatory: readonly string[],
    optional: readonly string[],
    operation:
      | { kind: 'insert'; values: (id: string) => RowValues; sequentialId?: boolean }
      | { kind: 'update'; id: string; values: RowValues }
      | { kind: 'delete'; id: string },
    aliases: Record<string, string> = {},
  ): Promise<string | null> {
    const { headers, rows } = await this.prepare(title, mandatory, optional, aliases);
    const idIndex = headers.indexOf('id');
    if (operation.kind === 'insert') {
      const existing = new Set(rows.slice(1).map((row) => String(row[idIndex] ?? '').trim()));
      // Time-based numeric IDs keep chronological ordering in the work history.
      // Civic stages retain their existing small, sequential IDs.
      let id = operation.sequentialId
        ? String(Math.max(0, ...[...existing].map((value) => Number(value) || 0)) + 1)
        : (BigInt(Date.now()) * 1_000_000n + BigInt(randomInt(1_000_000))).toString();
      while (existing.has(id)) id = (BigInt(id) + 1n).toString();
      const values = operation.values(id);
      const range = encodeURIComponent(sheetRange(title, `A:${columnName(headers.length - 1)}`));
      await this.request(
        `/values/${range}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
        `No se pudo añadir el registro a “${title}”`,
        { values: [headers.map((header) => values[header] ?? null)] },
      );
      return id;
    }

    const rowOffsets = rows.flatMap((row, index) =>
      index > 0 && String(row[idIndex] ?? '').trim() === operation.id ? [index] : [],
    );
    if (rowOffsets.length === 0) return null;
    if (rowOffsets.length > 1) throw new Error(`Hay más de un registro con el mismo ID en “${title}”.`);
    const recordRow = rowOffsets[0] + 1;
    const values = operation.kind === 'update'
      ? operation.values
      : Object.fromEntries([...mandatory, ...optional].map((key) => [normalizeHeader(key), '']));
    const cells = Object.entries(values).flatMap(([key, value]) => {
      const index = headers.indexOf(key);
      if (index < 0) throw new Error(`Falta la columna ${key} en “${title}”.`);
      if ((rows[recordRow - 1][index] ?? '') === value) return [];
      return [{ range: sheetRange(title, `${columnName(index)}${recordRow}`), values: [[value]] }];
    });
    if (cells.length) await this.updateValues(cells, `No se pudo guardar el registro en “${title}”`);
    return operation.id;
  }
}
