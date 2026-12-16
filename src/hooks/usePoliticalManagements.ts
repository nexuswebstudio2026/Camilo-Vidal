import { useEffect, useState } from 'react';
import type { ManagementScope, PoliticalManagementRecord } from '../../shared/types';

export function usePoliticalManagements(scope?: ManagementScope) {
  const [records, setRecords] = useState<PoliticalManagementRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      setRecords([]);
      try {
        const query = scope ? `?scope=${scope}` : '';
        const response = await fetch(`/api/public/political-managements${query}`, {
          headers: { Accept: 'application/json' },
        });
        if (!response.headers.get('content-type')?.toLowerCase().includes('application/json')) {
          throw new Error('El servidor no devolvió las gestiones de Google Sheets.');
        }
        const data = (await response.json()) as { records?: PoliticalManagementRecord[]; error?: string };
        if (!response.ok) throw new Error(data.error || 'No fue posible cargar las gestiones realizadas.');
        if (active) setRecords(Array.isArray(data.records) ? data.records : []);
      } catch (reason) {
        if (active) {
          setError(reason instanceof Error ? reason.message : 'No fue posible cargar las gestiones realizadas.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [scope]);

  return { records, loading, error };
}
