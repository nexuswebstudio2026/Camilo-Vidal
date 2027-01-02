import { BookOpen, RefreshCw, Wand2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { TreasuryMajorReport, TreasuryMajorRow } from '../../../shared/types';
import { useAuth } from '../../context/AuthContext';

const money = (n: number) => n === 0 ? '—' : n.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 2 });
const fields = ['saldo_inicial_debito', 'saldo_inicial_credito', 'movimientos_debito', 'movimientos_credito', 'nuevo_saldo_debito', 'nuevo_saldo_credito'] as const;
const panel = 'rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)]';
const button = 'rounded-md border border-[var(--border-hairline)] px-3 py-2 text-sm text-[var(--text-ink)] disabled:opacity-50';
const empty: TreasuryMajorReport = { rows: [], periods: [], issues: [] };

function periodLabel(period: string) {
  const [year, month] = period.split('-').map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString('es-CO', { month: 'long', year: 'numeric' });
}

function Detail({ row }: { row: TreasuryMajorRow }) {
  return row.comprobantes.length ? (
    <details>
      <summary className="cursor-pointer text-[var(--brand-green)]">Ver ({row.comprobantes.length})</summary>
      <ul className="mt-2 space-y-2 min-w-[220px]">
        {row.comprobantes.map((item, index) => (
          <li key={item.id + '-' + index} className="border-t border-[var(--border-hairline)] pt-2">
            <Link className="underline" to={'/dashboard/equipos/contable-financiero/libros-contables/libro-diario?comprobante=' + encodeURIComponent(item.comprobante)}>{item.comprobante}</Link>
            <div>{item.fecha} · {item.descripcion}{item.inicial ? ' · Apertura' : ''}</div>
            <div>Débito {money(item.debito)} · Crédito {money(item.credito)}</div>
          </li>
        ))}
      </ul>
    </details>
  ) : <>—</>;
}

export function AdminTesoreriaLibroMayorTab() {
  const { authFetch } = useAuth();
  const [report, setReport] = useState<TreasuryMajorReport>(empty);
  const [period, setPeriod] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const accept = useCallback((data: TreasuryMajorReport) => {
    if (!Array.isArray(data.rows) || !Array.isArray(data.periods) || !Array.isArray(data.issues)) throw new Error('Respuesta del mayor inválida.');
    setReport(data);
    setPeriod(previous => data.periods.includes(previous) ? previous : data.periods.at(-1) || '');
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const response = await authFetch('/api/admin/tesoreria/libro-mayor');
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No se pudo consultar el mayor.');
      accept(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo consultar el mayor.');
    } finally { setLoading(false); }
  }, [authFetch, accept]);

  useEffect(() => { void load(); }, [load]);

  async function generate() {
    if (!window.confirm('Se actualizará la hoja del mayor y se creará un respaldo de su contenido anterior. ¿Continuar?')) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const response = await authFetch('/api/admin/tesoreria/libro-mayor/generate', { method: 'POST' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No se pudo generar la hoja.');
      accept(data);
      setMessage(data.respaldo ? 'Hoja actualizada. Respaldo creado en Sheets.' : 'Hoja del mayor creada.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo generar la hoja.');
    } finally { setBusy(false); }
  }

  const rows = useMemo(() => report.rows.filter(row => row.periodo === period), [report.rows, period]);
  const totals = useMemo(() => fields.map(field => Math.round(rows.reduce((sum, row) => sum + Math.round(row[field] * 100), 0)) / 100), [rows]);
  const difference = Math.round((totals[4] - totals[5]) * 100) / 100;

  return (
    <div className="space-y-6">
      <div className={panel + ' p-4 sm:p-5'}>
        <h2 className="font-editorial text-2xl font-semibold text-[var(--text-ink)] flex items-center gap-2">
          <BookOpen className="w-6 h-6 text-[var(--brand-green)]" aria-hidden="true" /> Libro mayor y de balances
        </h2>
        <p className="text-sm text-[var(--text-muted)] mt-1">Consulta por cuenta PUC a partir del Libro Diario. Los saldos se arrastran entre meses.</p>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="text-sm text-[var(--text-ink)]">Período
            <select className={button + ' block mt-1 bg-[var(--bg-canvas)]'} value={period} onChange={e => setPeriod(e.target.value)} disabled={!report.periods.length}>
              {!report.periods.length && <option value="">Sin períodos</option>}
              {[...report.periods].reverse().map(p => <option key={p} value={p}>{periodLabel(p)}</option>)}
            </select>
          </label>
          <button className={button} type="button" onClick={() => void load()} disabled={loading || busy}><RefreshCw className="inline w-4 h-4 mr-1" />Actualizar</button>
          <button className={button} type="button" onClick={() => void generate()} disabled={loading || busy || !report.rows.length}><Wand2 className="inline w-4 h-4 mr-1" />{busy ? 'Generando…' : 'Generar hoja en Sheets'}</button>
        </div>
      </div>
      {error && <p role="alert" className="text-sm text-[var(--status-error)]">{error}</p>}
      {message && <p role="status" className="text-sm text-[var(--brand-green)]">{message}</p>}
      <div className="grid gap-3 sm:grid-cols-3">
        {[['Saldo final débito', totals[4]], ['Saldo final crédito', totals[5]], ['Diferencia débito − crédito', difference]].map(([label, value]) => (
          <div className={panel + ' p-4'} key={String(label)}>
            <p className="text-xs text-[var(--text-muted)]">{label}</p>
            <p className="text-xl font-semibold text-[var(--text-ink)]">{Number(value) === 0 ? '$ 0' : money(Number(value))}</p>
          </div>
        ))}
      </div>
      <div className={panel + ' overflow-hidden'}>
        <h3 className="px-4 py-3 text-sm font-semibold text-[var(--text-ink)]">Balance de comprobación · COP</h3>
        <div className="overflow-auto">
          <table className="min-w-full text-sm text-[var(--text-ink)]">
            <thead className="bg-[var(--bg-canvas)] text-[var(--text-muted)]">
              <tr>
                <th rowSpan={2} className="px-3 py-2 text-left">PUC / Cuenta</th>
                {['Saldo inicial', 'Movimientos', 'Saldo final'].map(label => <th key={label} colSpan={2} className="px-3 py-2 text-center">{label}</th>)}
                <th rowSpan={2} className="px-3 py-2">Comprobantes</th>
              </tr>
              <tr>{['Débito', 'Crédito', 'Débito', 'Crédito', 'Débito', 'Crédito'].map((label, i) => <th key={i} className="px-3 py-2 text-right">{label}</th>)}</tr>
            </thead>
            <tbody>
              {loading ? <tr><td colSpan={8} className="p-4">Cargando…</td></tr> : !rows.length ? <tr><td colSpan={8} className="p-4">No hay movimientos válidos para este período.</td></tr> :
                rows.map(row => <tr key={row.codigo_puc} className="border-t border-[var(--border-hairline)] align-top">
                  <th scope="row" className="px-3 py-3 text-left min-w-[160px]">{row.codigo_puc} · {row.cuenta_contable}</th>
                  {fields.map(field => <td key={field} className="px-3 py-3 text-right whitespace-nowrap">{money(row[field])}</td>)}
                  <td className="px-3 py-3"><Detail row={row} /></td>
                </tr>)}
            </tbody>
            {!loading && rows.length > 0 && <tfoot className="bg-[var(--bg-canvas)] font-semibold">
              <tr><th className="px-3 py-3 text-left">Totales</th>{totals.map((n, i) => <td key={i} className="px-3 py-3 text-right whitespace-nowrap">{money(n)}</td>)}<td /></tr>
              <tr><th className="px-3 py-3 text-left">Diferencia débito − crédito</th>{[0, 2, 4].map(i => <td colSpan={2} key={i} className="px-3 py-3 text-right">{money(Math.round((totals[i] - totals[i + 1]) * 100) / 100)}</td>)}<td /></tr>
            </tfoot>}
          </table>
        </div>
      </div>
      {report.issues.length > 0 && <section className={panel + ' p-4'}>
        <h3 className="font-semibold text-[var(--text-ink)]">Hallazgos del Diario ({report.issues.length})</h3>
        <ul className="mt-2 space-y-2 text-sm text-[var(--text-muted)]">{report.issues.map((issue, i) => <li key={i}>{[issue.fecha, issue.comprobante || issue.id].filter(Boolean).join(' · ')} · {issue.motivo}</li>)}</ul>
      </section>}
      <p className="text-sm text-[var(--text-muted)]">La apertura se documenta en el primer período con un comprobante que comienza por SALDO INICIAL, fecha del primer día del mes y enlace de soporte. Los estados pendientes y anulados quedan fuera del cálculo. Los comprobantes desbalanceados se señalan para revisión.</p>
    </div>
  );
}
