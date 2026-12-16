import type { ManagementPart, PoliticalManagementRecord } from './types';

const URL_PATTERN = /^https?:\/\//i;

/**
 * Acepta enlaces separados por salto de línea o punto y coma, o un arreglo
 * JSON. Descarta valores que no sean http(s) para no renderizar esquemas
 * inesperados.
 */
export function parseDocumentationUrls(raw: string): string[] {
  const text = String(raw ?? '').trim();
  if (!text) return [];

  let candidates: string[] = [];
  if (text.startsWith('[')) {
    try {
      const parsed: unknown = JSON.parse(text);
      if (Array.isArray(parsed)) candidates = parsed.map((value) => String(value));
    } catch {
      // Si no es JSON válido, se intenta con el separador de texto.
    }
  }
  if (candidates.length === 0) candidates = text.split(/[\n;]+/);

  const urls = candidates
    .map((value) => value.trim().replace(/^["'[\]]+|["'[\]]+$/g, '').trim())
    .filter((value) => {
      if (!URL_PATTERN.test(value)) return false;
      try {
        const url = new URL(value);
        return !url.username && !url.password;
      } catch {
        return false;
      }
    });

  return [...new Set(urls)];
}

export function isVisibleManagementPart(part: ManagementPart): boolean {
  return part.visibility === 'publica' && part.title.trim().length > 0;
}

/** Solo partes públicas cuyo `management_id` pertenece a una gestión visible. */
export function filterVisibleManagementParts(
  parts: ManagementPart[],
  managements: PoliticalManagementRecord[],
): ManagementPart[] {
  const allowed = new Set(managements.map((item) => item.id));
  return parts
    .filter((part) => isVisibleManagementPart(part) && allowed.has(part.management_id))
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order);
}
