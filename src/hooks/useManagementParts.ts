import { useEffect, useState } from 'react';
import type { ManagementPart, ManagementScope } from '../../shared/types';

export function useManagementParts(managementId: string, scope: ManagementScope = 'communal') {
  const [records, setRecords] = useState<ManagementPart[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!managementId) {
      setRecords([]);
      setLoading(false);
      setError('');
      return;
    }

    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await fetch(
          `/api/public/management-parts?management_id=${encodeURIComponent(managementId)}&scope=${scope}`,
          { headers: { Accept: 'application/json' } },
        );
        if (!response.headers.get('content-type')?.toLowerCase().includes('application/json')) {
          throw new Error('El servidor no devolvió las partes de la gestión.');
        }
        const data = (await response.json()) as { records?: ManagementPart[]; error?: string };
        if (!response.ok) throw new Error(data.error || 'No fue posible cargar las partes de la gestión.');
        if (active) setRecords(Array.isArray(data.records) ? data.records : []);
      } catch (reason) {
        if (active) {
          setError(reason instanceof Error ? reason.message : 'No fue posible cargar las partes de la gestión.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
    return () => { active = false; };
  }, [managementId, scope]);

  return { records, loading, error };
}
