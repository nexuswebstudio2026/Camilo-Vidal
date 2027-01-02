import { useEffect, useState } from 'react';
import { FileText, RefreshCw } from 'lucide-react';
import type { TreasuryReport, TreasuryReportType } from '../../../shared/treasury-reports';
import { useAuth } from '../../context/AuthContext';

const formatCop = (amount: number) => amount.toLocaleString('es-CO', {
  style: 'currency', currency: 'COP', maximumFractionDigits: 2,
});

export function AdminTesoreriaInformeTab({ tipo, titulo }: { tipo: TreasuryReportType; titulo: string }) {
  const { authFetch } = useAuth();
  const [report, setReport] = useState<TreasuryReport | null>(null);
  const [year, setYear] = useState('');
  const [years, setYears] = useState<string[]>([]);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setReport(null);
    const query = new URLSearchParams({ tipo });
    if (year) query.set('anio', year);
    void (async () => {
      try {
        const response = await authFetch(`/api/admin/tesoreria/informes?${query}`);
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'No se pudo consultar el informe.');
        if (active) {
          setReport(data as TreasuryReport);
          setYears(Array.isArray(data.years) ? data.years : []);
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Error consultando el informe.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [authFetch, tipo, year, refresh]);

  return (
    <section className="space-y-5" aria-label={titulo}>
      <header className="space-y-2">
        <h1 className="font-editorial text-3xl font-semibold text-[var(--text-ink)] flex items-center gap-3">
          <FileText className="h-7 w-7 shrink-0 text-[var(--brand-green)]" aria-hidden="true" />{titulo}
        </h1>
        <p className="text-sm text-[var(--text-muted)]">Consulta de movimientos registrados en el libro diario. Valores en pesos colombianos.</p>
      </header>
      <div className="flex flex-wrap items-end gap-3">
        <label className="space-y-1 text-sm text-[var(--text-ink)]">
          <span className="block">Año</span>
          <select value={year} onChange={(event) => setYear(event.target.value)} className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2">
            <option value="">Todos los años</option>
            {years.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
        <button type="button" onClick={() => setRefresh((value) => value + 1)} disabled={loading}
          className="inline-flex items-center gap-2 rounded-md border border-[var(--border-hairline)] px-3 py-2 text-sm text-[var(--text-ink)] disabled:opacity-60">
          <RefreshCw className="h-4 w-4" aria-hidden="true" />Actualizar
        </button>
      </div>
      {loading && <p role="status" className="text-sm text-[var(--text-muted)]">Consultando movimientos…</p>}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      {report && <>
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 space-y-1 text-sm text-[var(--text-muted)]">
          <h2 className="font-medium text-[var(--text-ink)]">Alcance de la consulta</h2>
          {report.warnings.map((warning) => <p key={warning}>{warning}</p>)}
        </div>
        {report.totals.length > 0 && <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {report.totals.map((total) => <div key={total.label} className="rounded-lg border border-[var(--border-hairline)] p-4">
            <dt className="text-sm text-[var(--text-muted)]">{total.label}</dt>
            <dd className="mt-1 text-lg font-semibold text-[var(--text-ink)]">{formatCop(total.value)}</dd>
          </div>)}
        </dl>}
        {report.rows.length ? <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)]">
          <table className="w-full text-left text-sm text-[var(--text-ink)]">
            <caption className="sr-only">{titulo}</caption>
            <thead className="bg-[var(--bg-elevated)]"><tr>
              {report.columns.map((column) => <th key={column.key} scope="col" className={`px-4 py-3 font-medium ${column.money ? 'text-right' : ''}`}>{column.label}</th>)}
            </tr></thead>
            <tbody>{report.rows.map((row, index) => <tr key={index} className="border-t border-[var(--border-hairline)]">
              {report.columns.map((column) => <td key={column.key} className={`px-4 py-3 ${column.money ? 'text-right whitespace-nowrap tabular-nums' : ''}`}>
                {column.money && typeof row[column.key] === 'number' ? formatCop(row[column.key] as number) : String(row[column.key] ?? '') || '—'}
              </td>)}
            </tr>)}</tbody>
          </table>
        </div> : <p className="text-sm text-[var(--text-muted)]">
          {tipo === 'auditoria' ? 'No se encontraron hallazgos en los registros consultados.' : 'No hay movimientos válidos para esta consulta.'}
        </p>}
      </>}
    </section>
  );
}
