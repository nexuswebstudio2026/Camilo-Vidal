import { BookOpen, RefreshCw, Wand2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';

interface LibroMayorRow {
  fecha: string;
  periodo: string;
  codigo_puc: string;
  cuenta_contable: string;
  saldo_inicial_debito: string;
  saldo_inicial_credito: string;
  movimientos_debito: string;
  movimientos_credito: string;
  nuevo_saldo_debito: string;
  nuevo_saldo_credito: string;
}

function toNumber(value: string): number {
  const n = Number(String(value || '').replace(/[^0-9.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
}
function money(v: string | number): string {
  const n = typeof v === 'number' ? v : toNumber(v);
  if (!n) return '—';
  return n.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
}
function periodLabel(key: string): string {
  const m = key.match(/^(\d{4})-(\d{2})$/);
  if (!m) return key || 'Sin período';
  const dt = new Date(Number(m[1]), Number(m[2]) - 1, 1);
  return dt.toLocaleDateString('es-CO', { month: 'long', year: 'numeric' });
}

export function AdminTesoreriaLibroMayorTab() {
  const { authFetch } = useAuth();
  const [rows, setRows] = useState<LibroMayorRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [filtroPeriodo, setFiltroPeriodo] = useState('all');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await authFetch('/api/admin/tesoreria/libro-mayor');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo cargar el libro mayor.');
      const nextRows: LibroMayorRow[] = Array.isArray(data.rows) ? data.rows : [];
      setRows(nextRows);
      const periods = Array.from(new Set(nextRows.map((r) => String(r.periodo || '')).filter(Boolean))).sort();
      if (periods.length > 0) {
        setFiltroPeriodo((prev) => {
          if (prev !== 'all' && periods.includes(prev)) return prev;
          return periods[periods.length - 1] || 'all';
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error cargando libro mayor.');
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => { void load(); }, [load]);

  const generate = async () => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const res = await authFetch('/api/admin/tesoreria/libro-mayor/generate', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo generar el libro mayor.');
      const nextRows: LibroMayorRow[] = Array.isArray(data.rows) ? data.rows : [];
      setRows(nextRows);
      const periods = Array.from(new Set(nextRows.map((r) => String(r.periodo || '')).filter(Boolean))).sort();
      if (periods.length > 0) setFiltroPeriodo(periods[periods.length - 1] || 'all');
      setMessage(`Libro mayor generado desde el Libro Diario (${data.rows ?? 0} filas, ${periods.length} período(s)).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error generando libro mayor.');
    } finally {
      setBusy(false);
    }
  };

  const periodOptions = useMemo(() => {
    return Array.from(new Set(rows.map((r) => String(r.periodo || '')).filter(Boolean))).sort();
  }, [rows]);

  const filtered = useMemo(() => {
    if (filtroPeriodo === 'all') return rows;
    return rows.filter((r) => String(r.periodo || '') === filtroPeriodo);
  }, [rows, filtroPeriodo]);

  const totals = useMemo(() => filtered.reduce((acc, r) => {
    acc.sid += toNumber(r.saldo_inicial_debito);
    acc.sic += toNumber(r.saldo_inicial_credito);
    acc.md += toNumber(r.movimientos_debito);
    acc.mc += toNumber(r.movimientos_credito);
    acc.nsd += toNumber(r.nuevo_saldo_debito);
    acc.nsc += toNumber(r.nuevo_saldo_credito);
    return acc;
  }, { sid: 0, sic: 0, md: 0, mc: 0, nsd: 0, nsc: 0 }), [filtered]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-editorial text-2xl font-semibold text-[var(--text-ink)] flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-[var(--brand-green)]" aria-hidden="true" />
            Libro mayor y de balances
          </h2>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Conectado a la hoja <span className="font-medium">Libro Mayor y de Balances</span>. Se genera desde el Libro Diario.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select value={filtroPeriodo} onChange={(e) => setFiltroPeriodo(e.target.value)} className="px-3 py-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-sm text-[var(--text-ink)]">
            <option value="all">Todos los períodos</option>
            {periodOptions.map((p) => <option key={p} value={p}>{periodLabel(p)}</option>)}
          </select>
          <button type="button" onClick={() => void generate()} disabled={busy || loading} className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-[var(--border-hairline)] text-sm text-[var(--text-ink)] hover:bg-[var(--bg-elevated)] disabled:opacity-50">
            <Wand2 className="w-4 h-4" aria-hidden="true" /> {busy ? 'Generando...' : 'Generar desde Libro Diario'}
          </button>
          <button type="button" onClick={() => void load()} disabled={loading || busy} className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-[var(--border-hairline)] text-sm text-[var(--text-ink)] hover:bg-[var(--bg-elevated)] disabled:opacity-50">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" /> Actualizar
          </button>
        </div>
      </div>

      {error && <p className="text-sm text-[var(--status-error)]">{error}</p>}
      {message && <p className="text-sm text-[var(--brand-green)]">{message}</p>}

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--border-hairline)] flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-ink)]">Mayorización / Balance de comprobación</h3>
            <p className="text-xs text-[var(--text-muted)] mt-1">Estructura: Saldo inicial, Movimientos del mes, Nuevo saldo (débitos/créditos).</p>
          </div>
          <p className="text-xs text-[var(--text-muted)]">{filtroPeriodo === 'all' ? 'Todos los períodos' : periodLabel(filtroPeriodo)}</p>
        </div>
        <div className="overflow-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-[var(--bg-canvas)] text-[var(--text-muted)]">
              <tr>
                <th className="text-left px-4 py-3 font-medium" rowSpan={2}>Fecha</th>
                <th className="text-left px-4 py-3 font-medium" rowSpan={2}>Período</th>
                <th className="text-left px-4 py-3 font-medium" rowSpan={2}>Código</th>
                <th className="text-left px-4 py-3 font-medium" rowSpan={2}>Cuenta contable</th>
                <th className="text-center px-3 py-2 font-medium border-l border-[var(--border-hairline)]" colSpan={2}>Saldo inicial</th>
                <th className="text-center px-3 py-2 font-medium border-l border-[var(--border-hairline)]" colSpan={2}>Movimientos del mes</th>
                <th className="text-center px-3 py-2 font-medium border-l border-[var(--border-hairline)]" colSpan={2}>Nuevo saldo</th>
              </tr>
              <tr>
                <th className="text-right px-3 py-2 font-medium border-l border-[var(--border-hairline)]">Débitos</th>
                <th className="text-right px-3 py-2 font-medium">Créditos</th>
                <th className="text-right px-3 py-2 font-medium border-l border-[var(--border-hairline)]">Débitos</th>
                <th className="text-right px-3 py-2 font-medium">Créditos</th>
                <th className="text-right px-3 py-2 font-medium border-l border-[var(--border-hairline)]">Débitos</th>
                <th className="text-right px-3 py-2 font-medium">Créditos</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td className="px-4 py-4 text-[var(--text-muted)]" colSpan={10}>Cargando...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td className="px-4 py-4 text-[var(--text-muted)]" colSpan={10}>No hay datos para el período seleccionado. Usa "Generar desde Libro Diario".</td></tr>
              ) : filtered.map((r, idx) => (
                <tr key={`${r.periodo}-${r.codigo_puc}-${r.cuenta_contable}-${idx}`} className="border-t border-[var(--border-hairline)]">
                  <td className="px-4 py-3 text-[var(--text-muted)] whitespace-nowrap">{r.fecha || '-'}</td>
                  <td className="px-4 py-3 text-[var(--text-muted)] whitespace-nowrap">{periodLabel(r.periodo)}</td>
                  <td className="px-4 py-3 text-[var(--text-muted)] whitespace-nowrap">{r.codigo_puc || '-'}</td>
                  <td className="px-4 py-3 text-[var(--text-ink)] min-w-[180px]">{r.cuenta_contable || '-'}</td>
                  <td className="px-3 py-3 text-right text-[var(--text-ink)] whitespace-nowrap border-l border-[var(--border-hairline)]">{money(r.saldo_inicial_debito)}</td>
                  <td className="px-3 py-3 text-right text-[var(--text-ink)] whitespace-nowrap">{money(r.saldo_inicial_credito)}</td>
                  <td className="px-3 py-3 text-right text-[var(--text-ink)] whitespace-nowrap border-l border-[var(--border-hairline)]">{money(r.movimientos_debito)}</td>
                  <td className="px-3 py-3 text-right text-[var(--text-ink)] whitespace-nowrap">{money(r.movimientos_credito)}</td>
                  <td className="px-3 py-3 text-right text-[var(--text-ink)] whitespace-nowrap border-l border-[var(--border-hairline)]">{money(r.nuevo_saldo_debito)}</td>
                  <td className="px-3 py-3 text-right text-[var(--text-ink)] whitespace-nowrap">{money(r.nuevo_saldo_credito)}</td>
                </tr>
              ))}
            </tbody>
            {!loading && filtered.length > 0 && (
              <tfoot className="bg-[var(--bg-canvas)] border-t border-[var(--border-hairline)] font-medium">
                <tr>
                  <td className="px-4 py-3 text-[var(--text-ink)]" colSpan={4}>Totales</td>
                  <td className="px-3 py-3 text-right whitespace-nowrap border-l border-[var(--border-hairline)]">{money(totals.sid)}</td>
                  <td className="px-3 py-3 text-right whitespace-nowrap">{money(totals.sic)}</td>
                  <td className="px-3 py-3 text-right whitespace-nowrap border-l border-[var(--border-hairline)]">{money(totals.md)}</td>
                  <td className="px-3 py-3 text-right whitespace-nowrap">{money(totals.mc)}</td>
                  <td className="px-3 py-3 text-right whitespace-nowrap border-l border-[var(--border-hairline)]">{money(totals.nsd)}</td>
                  <td className="px-3 py-3 text-right whitespace-nowrap">{money(totals.nsc)}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 text-sm text-[var(--text-muted)] space-y-1">
        <p className="font-medium text-[var(--text-ink)]">Funcionamiento</p>
        <p>1) Se toman los movimientos del Libro Diario y se ordenan por mes (columna período/fecha).</p>
        <p>2) Se agrupan por cuenta contable (y código PUC).</p>
        <p>3) <span className="text-[var(--text-ink)]">Saldo inicial</span>: es el nuevo saldo del mes anterior (en el primer mes puede quedar en cero).</p>
        <p>4) <span className="text-[var(--text-ink)]">Movimientos del mes</span>: suma de débitos y créditos del Libro Diario del mes.</p>
        <p>5) <span className="text-[var(--text-ink)]">Nuevo saldo</span>: Saldo inicial + Débitos − Créditos (positivo = saldo deudor; negativo = saldo acreedor).</p>
      </div>
    </div>
  );
}
