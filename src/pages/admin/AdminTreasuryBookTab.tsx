import { BookOpen, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { TreasuryBookKind, TreasuryBookReport, TreasuryMajorRow } from '../../../shared/types';
import { useAuth } from '../../context/AuthContext';

const panel = 'rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)]';
const control = 'rounded-md border border-[var(--border-hairline)] px-3 py-2 text-sm text-[var(--text-ink)]';
const money = (value: number) => value.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 2 });
const net = (debit: number, credit: number) => Math.round((debit - credit) * 100) / 100;

function periodLabel(period: string) {
  const [year, month] = period.split('-').map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString('es-CO', { month: 'long', year: 'numeric' });
}

function supportLink(raw?: string): string | undefined {
  try {
    const url = new URL(raw || '');
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : undefined;
  } catch { return undefined; }
}

function BookDetails({ row }: { row: TreasuryMajorRow }) {
  if (!row.comprobantes.length) return <span>Sin movimientos del mes</span>;
  return <details>
    <summary className="cursor-pointer text-[var(--brand-green)]">Ver ({row.comprobantes.length})</summary>
    <ul className="mt-2 min-w-[220px] space-y-3">
      {row.comprobantes.map((item, index) => {
        const support = supportLink(item.soporte_url);
        return <li key={item.id + '-' + index} className="border-t border-[var(--border-hairline)] pt-2">
          <Link className="underline" to={'/dashboard/equipos/contable-financiero/libros-contables/libro-diario?comprobante=' + encodeURIComponent(item.comprobante)}>{item.comprobante}</Link>
          <div>{item.fecha} · {item.descripcion}{item.inicial ? ' · Apertura' : ''}</div>
          <div>Débito {money(item.debito)} · Crédito {money(item.credito)}</div>
          {support ? <a className="underline" href={support} target="_blank" rel="noopener noreferrer">Ver soporte</a> : <span>Sin enlace de soporte</span>}
        </li>;
      })}
    </ul>
  </details>;
}

export function AdminTreasuryBookTab({ tipo }: { tipo: TreasuryBookKind }) {
  const { authFetch } = useAuth();
  const [report, setReport] = useState<TreasuryBookReport | null>(null);
  const [period, setPeriod] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await authFetch('/api/admin/tesoreria/libros/' + tipo, { cache: 'no-store' });
      const data = await response.json() as TreasuryBookReport & { error?: string };
      if (!response.ok) throw new Error(data.error || 'No se pudo consultar el libro.');
      if (data.tipo !== tipo || !Array.isArray(data.rows) || !Array.isArray(data.periods) ||
          !Array.isArray(data.issues) || !Array.isArray(data.pendingClassification)) throw new Error('Respuesta del libro inválida.');
      setReport(data);
      setPeriod(previous => data.periods.includes(previous) ? previous : data.periods.at(-1) || '');
    } catch (err) {
      setReport(null);
      setError(err instanceof Error ? err.message : 'No se pudo consultar el libro.');
    } finally { setLoading(false); }
  }, [authFetch, tipo]);
  useEffect(() => { void load(); }, [load]);
  const rows = useMemo(() => report?.rows.filter(row => row.periodo === period) || [], [report, period]);
  const totals = useMemo(() => rows.reduce((sum, row) => ({
    initial: sum.initial + Math.round(net(row.saldo_inicial_debito, row.saldo_inicial_credito) * 100),
    debit: sum.debit + Math.round(row.movimientos_debito * 100),
    credit: sum.credit + Math.round(row.movimientos_credito * 100),
    final: sum.final + Math.round(net(row.nuevo_saldo_debito, row.nuevo_saldo_credito) * 100),
  }), { initial: 0, debit: 0, credit: 0, final: 0 }), [rows]);
  const cash = tipo === 'caja';
  const labels = ['Saldo inicial', cash ? 'Entradas' : 'Débitos', cash ? 'Salidas' : 'Créditos', 'Saldo final'];

  return <div className="space-y-6">
    <header className={panel + ' p-4 sm:p-5'}>
      <h2 className="font-editorial text-2xl font-semibold text-[var(--text-ink)] flex items-center gap-2">
        <BookOpen className="w-6 h-6 text-[var(--brand-green)]" aria-hidden="true" /> {cash ? 'Libro de caja' : 'Libro de inventarios'}
      </h2>
      <p className="mt-1 text-sm text-[var(--text-muted)]">{cash
        ? 'Movimientos de las cuentas de caja PUC 1105, derivados del Libro Diario.'
        : 'Movimientos monetarios de las cuentas de inventarios PUC 14, derivados del Libro Diario.'}</p>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <label className="text-sm text-[var(--text-ink)]">Período
          <select className={control + ' block mt-1 bg-[var(--bg-canvas)]'} value={period} disabled={!report?.periods.length} onChange={e => setPeriod(e.target.value)}>
            {!report?.periods.length && <option value="">Sin períodos</option>}
            {[...(report?.periods || [])].reverse().map(p => <option key={p} value={p}>{periodLabel(p)}</option>)}
          </select>
        </label>
        <button className={control} type="button" disabled={loading} onClick={() => void load()}><RefreshCw className="inline w-4 h-4 mr-1" />Actualizar</button>
      </div>
    </header>
    {error && <p role="alert" className="text-[var(--status-error)]">{error}</p>}
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {[totals.initial, totals.debit, totals.credit, totals.final].map((value, index) => <div key={labels[index]} className={panel + ' p-4'}>
        <p className="text-xs text-[var(--text-muted)]">{labels[index]}</p>
        <p className="text-xl font-semibold text-[var(--text-ink)]">{loading || error || !rows.length ? '—' : money(value / 100)}</p>
      </div>)}
    </div>
    <section className={panel + ' overflow-hidden'}>
      <h3 className="px-4 py-3 font-semibold text-[var(--text-ink)]">Detalle por cuenta PUC · COP</h3>
      <div className="overflow-auto"><table className="min-w-full text-sm text-[var(--text-ink)]">
        <thead className="bg-[var(--bg-canvas)] text-[var(--text-muted)]"><tr>
          <th className="px-3 py-2 text-left">Cuenta</th>
          {labels.map(label => <th key={label} className="px-3 py-2 text-right">{label}</th>)}
          <th className="px-3 py-2 text-left">Comprobantes y soportes</th>
        </tr></thead>
        <tbody>{loading || !rows.length ? <tr><td colSpan={6} className="p-4">{loading ? 'Cargando…' : 'No hay cuentas para este período.'}</td></tr> :
          rows.map(row => <tr key={row.codigo_puc} className="border-t border-[var(--border-hairline)] align-top">
            <th scope="row" className="px-3 py-3 text-left min-w-[150px]">{row.codigo_puc} · {row.cuenta_contable}</th>
            {[net(row.saldo_inicial_debito, row.saldo_inicial_credito), row.movimientos_debito, row.movimientos_credito,
              net(row.nuevo_saldo_debito, row.nuevo_saldo_credito)].map((value, index) => <td key={index} className="px-3 py-3 text-right whitespace-nowrap">{money(value)}</td>)}
            <td className="px-3 py-3"><BookDetails row={row} /></td>
          </tr>)}</tbody>
      </table></div>
    </section>
    {report && [ { title: 'Códigos pendientes de clasificación', items: report.pendingClassification },
      { title: 'Hallazgos del libro', items: report.issues } ].map(group => group.items.length > 0 && <section key={group.title} className={panel + ' p-4'}>
        <h3 className="font-semibold text-[var(--text-ink)]">{group.title} ({group.items.length})</h3>
        <ul className="mt-2 space-y-2 text-sm text-[var(--text-muted)]">{group.items.map((item, index) => <li key={index}>
          {[item.codigo_puc, item.fecha, item.comprobante || item.id, item.motivo].filter(Boolean).join(' · ')}
        </li>)}</ul>
      </section>)}
    <p className="text-sm text-[var(--text-muted)]">{cash
      ? 'Caja incluye el grupo 1105. Bancos (1110) se consulta por separado. Los saldos negativos requieren revisión.'
      : 'Esta vista presenta valores contables del grupo 14. El Diario no permite determinar existencias físicas ni costos unitarios. Los soportes disponibles se enlazan en cada comprobante.'}
      {' '}Los saldos se arrastran desde el Diario. Los registros pendientes o anulados quedan excluidos.</p>
  </div>;
}
