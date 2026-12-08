import type { ProjectRecord } from './types';

export function sortProjectRecords(records: ProjectRecord[]): ProjectRecord[] {
  return [...records].sort((a, b) => {
    const byOrder = a.sort_order - b.sort_order;
    if (byOrder !== 0) return byOrder;
    return (Number(a.id) || 0) - (Number(b.id) || 0);
  });
}

export function projectSlug(record: Pick<ProjectRecord, 'id' | 'title'>): string {
  const base = record.title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .trim();
  return base || `proyecto-${record.id}`;
}

export function matchesProjectSlug(record: Pick<ProjectRecord, 'id' | 'title'>, slug: string): boolean {
  const normalized = slug.trim().toLowerCase();
  return normalized === record.id.toLowerCase() || normalized === projectSlug(record);
}
