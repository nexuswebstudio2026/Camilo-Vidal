import { BookOpen, Plus, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { TreasuryLedgerRecord, TreasuryRoutingProposal } from '../../../shared/types';
import { useAuth } from '../../context/AuthContext';

const EMPTY = {
  fecha: '',
  comprobante: '',
  descripcion: '',
  codigo_puc: '',
  cuenta_contable: '',
  detalle: '',
  debito: '',
  credito: '',
  tercero: '',
  soporte_url: '',
  observaciones: '',
  estado: 'Registrado',
};

const INPUT = 'w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2.5 text-sm text-[var(--text-ink)]';
const LABEL = 'block space-y-1.5 text-sm font-medium text-[var(--text-ink)]';

function money(value: string): string {
  const n = Number(String(value || '').replace(/[^0-9.-]/g, ''));
  if (!Number.isFinite(n) || n === 0) return value || '—';
  return n.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
}

function FragmentCols() {
  return (
    <>
      <th className="text-right px-3 py-2 font-medium border-l border-[var(--border-hairline)]">Débito</th>
      <th className="text-right px-3 py-2 font-medium">Crédito</th>
    </>
  );
}

export function AdminTesoreriaLibroDiarioTab() {
  const { authFetch } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const voucher = searchParams.get('comprobante') || '';
  const [records, setRecords] = useState<TreasuryLedgerRecord[]>([]);
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [filterMode, setFilterMode] = useState<'mes' | 'anio'>('mes');
  const [filterMes, setFilterMes] = useState('');
  const [filterAnio, setFilterAnio] = useState(String(new Date().getFullYear()));
  const [vista, setVista] = useState<'diario' | 'columnario'>('columnario');
  const [proposals, setProposals] = useState<TreasuryRoutingProposal[]>([]);
  const [routingLoading, setRoutingLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await authFetch('/api/admin/tesoreria/libro-diario');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo cargar el libro diario.');
      setRecords(Array.isArray(data.records) ? data.records : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error cargando libro diario.');
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  const loadProposals = useCallback(async () => {
    try {
      const res = await authFetch('/api/admin/tesoreria/routing-proposals');
      const data = await res.json();
      if (res.ok && Array.isArray(data.proposals)) setProposals(data.proposals);
    } catch {
      // no-op
    }
  }, [authFetch]);

  useEffect(() => { void load(); void loadProposals(); }, [load, loadProposals]);

  const generateProposals = async () => {
    setRoutingLoading(true);
    setError('');
    setMessage('');
    try {
      const res = await authFetch('/api/admin/tesoreria/routing-proposals/generate', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo revisar el Libro Diario.');
      setProposals(Array.isArray(data.proposals) ? data.proposals : []);
      setMessage(`Revisión completada: ${data.created || 0} propuesta(s) nueva(s).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al revisar el Libro Diario.');
    } finally {
      setRoutingLoading(false);
    }
  };

  const approveProposal = async (id: string, target: 'ingresos' | 'gastos') => {
    setRoutingLoading(true);
    setError('');
    setMessage('');
    try {
      const res = await authFetch(`/api/admin/tesoreria/routing-proposals/${encodeURIComponent(id)}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo aprobar la propuesta.');
      setProposals((prev) => prev.map((p) => p.id === id ? (data.proposal || p) : p));
      setMessage(`Movimiento aprobado y enviado a ${target === 'ingresos' ? 'Ingresos' : 'Gastos'}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al aprobar la propuesta.');
    } finally {
      setRoutingLoading(false);
    }
  };

  const onChange = (key: keyof typeof EMPTY, value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const res = await authFetch('/api/admin/tesoreria/libro-diario', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo guardar el movimiento.');
      setRecords((prev) => [data.record as TreasuryLedgerRecord, ...prev]);
      setForm(EMPTY);
      setMessage('Movimiento guardado en Libro Diario.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar el movimiento.');
    } finally {
      setSaving(false);
    }
  };

  const filtered = useMemo(() => records.filter((r) => {
    if (voucher) return r.comprobante === voucher;
    const raw = String(r.fecha || '').trim().toLowerCase();
    if (filterMode === 'anio') {
      const y = filterAnio.trim();
      if (!y) return true;
      const iso = raw.startsWith(y + '-');
      const dmy = raw.includes('/' + y) || raw.endsWith(y);
      const es = raw.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);
      const esMatch = es ? es[3] === y : false;
      const textoMatch = raw.includes(y);
      return iso || dmy || esMatch || textoMatch;
    }

    if (filterMes) {
      const [y, m] = filterMes.split('-');
      const iso = raw.startsWith(filterMes);
      const dmy = raw.includes('/' + m + '/' + y) || raw.startsWith(m + '/' + y) || raw.endsWith('/' + m + '/' + y);
      const es = raw.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);
      const esMatch = es ? (es[3] === y && es[2].padStart(2, '0') === m) : false;
      const meses = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
      const mesNombre = meses[Number(m) - 1] || '';
      const textoMatch = mesNombre ? (raw.includes(mesNombre) && raw.includes(y)) : false;
      if (!iso && !dmy && !esMatch && !textoMatch) return false;
    }
    return true;
  }), [records, filterMes, filterMode, filterAnio, voucher]);

  const totalDebito = filtered.reduce((s, r) => s + (Number(String(r.debito || '').replace(/[^0-9.-]/g, '')) || 0), 0);
  const totalCredito = filtered.reduce((s, r) => s + (Number(String(r.credito || '').replace(/[^0-9.-]/g, '')) || 0), 0);

  const accountColumns = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of filtered) {
      const code = String(r.codigo_puc || '').trim();
      const name = String(r.cuenta_contable || '').trim();
      const key = code || name || 'Sin cuenta';
      const label = [code, name].filter(Boolean).join(' - ') || 'Sin cuenta';
      if (!map.has(key)) map.set(key, label);
    }
    return Array.from(map.entries()).map(([key, label]) => ({ key, label }));
  }, [filtered]);

  return (
    <div className="space-y-6">
      {voucher && <div className="flex items-center gap-3 text-sm text-[var(--text-ink)]">
        <span>Comprobante seleccionado · {voucher}</span>
        <button type="button" className="underline" onClick={() => {
          const next = new URLSearchParams(searchParams);
          next.delete('comprobante');
          setSearchParams(next);
        }}>Ver todo el Diario</button>
      </div>}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-[0.12em] uppercase text-[var(--text-muted)]">Filtro</p>
            <p className="text-sm text-[var(--text-muted)] mt-1">Elige un mes o un año para ver los movimientos y totales.</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <label className="block">
              <span className="text-xs text-[var(--text-muted)]">Ver por</span>
              <select className={INPUT} value={filterMode} onChange={(e) => setFilterMode(e.target.value as 'mes' | 'anio')}>
                <option value="mes">Mes</option>
                <option value="anio">Año</option>
              </select>
            </label>
            {filterMode === 'mes' ? (
              <label className="block">
                <span className="text-xs text-[var(--text-muted)]">Mes y año</span>
                <input className={INPUT} type="month" value={filterMes} onChange={(e) => setFilterMes(e.target.value)} />
              </label>
            ) : (
              <label className="block">
                <span className="text-xs text-[var(--text-muted)]">Año</span>
                <input className={INPUT} type="number" min="2000" max="2100" value={filterAnio} onChange={(e) => setFilterAnio(e.target.value)} />
              </label>
            )}
            <div className="flex items-end">
              <button type="button" onClick={() => { setFilterMes(''); setFilterAnio(String(new Date().getFullYear())); }} className="px-3 py-2.5 rounded-md border border-[var(--border-hairline)] text-sm text-[var(--text-ink)] hover:bg-[var(--bg-canvas)]">
                Limpiar
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-editorial text-2xl font-semibold text-[var(--text-ink)]">Libro Diario</h2>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Registro de movimientos diarios con cuentas contables y montos (vinculado a Google Sheets).
            {filterMode === 'mes' && filterMes ? ` Mostrando: ${filterMes}.` : ''}
            {filterMode === 'anio' && filterAnio ? ` Mostrando año: ${filterAnio}.` : ''}
          </p>
        </div>
        <button type="button" onClick={() => void load()} className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-[var(--border-hairline)] text-sm text-[var(--text-ink)] hover:bg-[var(--bg-elevated)]">
          <RefreshCw className="w-4 h-4" aria-hidden="true" /> Actualizar
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
          <p className="text-xs text-[var(--text-muted)]">Movimientos</p>
          <p className="text-2xl font-semibold text-[var(--text-ink)]">{filtered.length}</p>
        </div>
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
          <p className="text-xs text-[var(--text-muted)]">Total débito</p>
          <p className="text-2xl font-semibold text-[var(--text-ink)]">{money(String(totalDebito))}</p>
        </div>
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
          <p className="text-xs text-[var(--text-muted)]">Total crédito</p>
          <p className="text-2xl font-semibold text-[var(--text-ink)]">{money(String(totalCredito))}</p>
        </div>
      </div>

      <form onSubmit={submit} className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-[var(--brand-green)]" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-[var(--text-ink)]">Nuevo movimiento</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className={LABEL}>Fecha *
            <input className={INPUT} type="date" required value={form.fecha} onChange={(e) => onChange('fecha', e.target.value)} />
          </label>
          <label className={LABEL}>Comprobante
            <input className={INPUT} type="text" placeholder="Ej: CE-001, CI-001, Factura 123" value={form.comprobante} onChange={(e) => onChange('comprobante', e.target.value)} />
          </label>
          <label className={`${LABEL} md:col-span-2`}>Descripción / concepto *
            <textarea className={INPUT} required rows={2} placeholder="Describe el movimiento" value={form.descripcion} onChange={(e) => onChange('descripcion', e.target.value)} />
          </label>
          <label className={LABEL}>Código PUC
            <input className={INPUT} type="text" placeholder="Ej: 1105, 4135, 2205" value={form.codigo_puc} onChange={(e) => onChange('codigo_puc', e.target.value)} />
          </label>
          <label className={LABEL}>Cuenta contable
            <input className={INPUT} type="text" placeholder="Ej: Caja, Ingresos, Proveedores" value={form.cuenta_contable} onChange={(e) => onChange('cuenta_contable', e.target.value)} />
          </label>
          <label className={LABEL}>Débito (COP)
            <input className={INPUT} type="text" inputMode="numeric" placeholder="0" value={form.debito} onChange={(e) => onChange('debito', e.target.value)} />
          </label>
          <label className={LABEL}>Crédito (COP)
            <input className={INPUT} type="text" inputMode="numeric" placeholder="0" value={form.credito} onChange={(e) => onChange('credito', e.target.value)} />
          </label>
          <label className={LABEL}>Tercero / responsable
            <input className={INPUT} type="text" placeholder="Nombre" value={form.tercero} onChange={(e) => onChange('tercero', e.target.value)} />
          </label>
          <label className={LABEL}>Detalle
            <input className={INPUT} type="text" placeholder="Detalle adicional" value={form.detalle} onChange={(e) => onChange('detalle', e.target.value)} />
          </label>
          <label className={LABEL}>Soporte (URL)
            <input className={INPUT} type="url" placeholder="https://..." value={form.soporte_url} onChange={(e) => onChange('soporte_url', e.target.value)} />
          </label>
          <label className={LABEL}>Estado
            <select className={INPUT} value={form.estado} onChange={(e) => onChange('estado', e.target.value)}>
              <option value="Registrado">Registrado</option>
              <option value="Confirmado">Confirmado</option>
              <option value="Pendiente">Pendiente</option>
              <option value="Anulado">Anulado</option>
            </select>
          </label>
          <label className={`${LABEL} md:col-span-2`}>Observaciones
            <textarea className={INPUT} rows={2} placeholder="Notas adicionales (opcional)" value={form.observaciones} onChange={(e) => onChange('observaciones', e.target.value)} />
          </label>
        </div>

        {error && <p className="text-sm text-[var(--status-error)]">{error}</p>}
        {message && <p className="text-sm text-[var(--brand-green)]">{message}</p>}

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[var(--brand-green)] text-white text-sm font-medium hover:bg-[var(--brand-green-hover)] disabled:opacity-50">
            <Plus className="w-4 h-4" aria-hidden="true" />
            {saving ? 'Guardando...' : 'Guardar movimiento'}
          </button>
        </div>
      </form>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--border-hairline)] flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-ink)]">Movimientos registrados</h3>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              {filterMode === 'mes'
                ? (filterMes ? `Mostrando movimientos de ${filterMes}.` : 'Mostrando todos los movimientos (sin filtro de mes).')
                : (filterAnio ? `Mostrando movimientos del año ${filterAnio}.` : 'Mostrando todos los movimientos (sin filtro de año).')}
            </p>
          </div>
          <label className="block">
            <span className="text-xs text-[var(--text-muted)]">Vista</span>
            <select className={INPUT} value={vista} onChange={(e) => setVista(e.target.value as 'diario' | 'columnario')}>
              <option value="columnario">Libro diario columnario</option>
              <option value="diario">Libro diario simple</option>
            </select>
          </label>
        </div>
        {loading ? (
          <p className="p-4 text-sm text-[var(--text-muted)]">Cargando libro diario...</p>
        ) : vista === 'diario' ? (
          <div className="overflow-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-[var(--bg-canvas)] text-[var(--text-muted)]">
                <tr>
                  <th className="text-left px-4 py-3 font-medium">Fecha</th>
                  <th className="text-left px-4 py-3 font-medium">Comprobante</th>
                  <th className="text-left px-4 py-3 font-medium">Descripción</th>
                  <th className="text-left px-4 py-3 font-medium">Código PUC</th>
                  <th className="text-left px-4 py-3 font-medium">Cuenta contable</th>
                  <th className="text-right px-4 py-3 font-medium">Débito</th>
                  <th className="text-right px-4 py-3 font-medium">Crédito</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td className="px-4 py-4 text-[var(--text-muted)]" colSpan={7}>{'No hay movimientos para ese filtro.'}</td>
                  </tr>
                ) : (
                  filtered.map((r, idx) => (
                    <tr key={`${r.id}-${idx}`} className="border-t border-[var(--border-hairline)] align-top">
                      <td className="px-4 py-3 text-[var(--text-ink)] whitespace-nowrap">{r.fecha || '—'}</td>
                      <td className="px-4 py-3 text-[var(--text-muted)] whitespace-nowrap">{r.comprobante || '—'}</td>
                      <td className="px-4 py-3 text-[var(--text-ink)] min-w-[220px]">
                        <div>{r.descripcion || '—'}</div>
                        <div className="text-xs text-[var(--text-muted)] mt-0.5">{[r.tercero, r.detalle].filter(Boolean).join(' · ')}</div>
                      </td>
                      <td className="px-4 py-3 text-[var(--text-ink)] whitespace-nowrap">{r.codigo_puc || '—'}</td>
                      <td className="px-4 py-3 text-[var(--text-muted)] min-w-[180px]">{r.cuenta_contable || '—'}</td>
                      <td className="px-4 py-3 text-right text-[var(--text-ink)] whitespace-nowrap">{money(r.debito)}</td>
                      <td className="px-4 py-3 text-right text-[var(--text-ink)] whitespace-nowrap">{money(r.credito)}</td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot>
                <tr className="border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-semibold">
                  <td className="px-4 py-3 text-[var(--text-ink)]" colSpan={5}>Totales</td>
                  <td className="px-4 py-3 text-right text-[var(--text-ink)] whitespace-nowrap">{money(String(totalDebito))}</td>
                  <td className="px-4 py-3 text-right text-[var(--text-ink)] whitespace-nowrap">{money(String(totalCredito))}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        ) : (
          <div className="overflow-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-[var(--bg-canvas)] text-[var(--text-muted)]">
                <tr>
                  <th className="text-left px-4 py-3 font-medium" rowSpan={2}>Fecha</th>
                  <th className="text-left px-4 py-3 font-medium" rowSpan={2}>Comprobante</th>
                  <th className="text-left px-4 py-3 font-medium" rowSpan={2}>Concepto / Detalle</th>
                  {accountColumns.map((col) => (
                    <th key={col.key} className="text-center px-4 py-2 font-medium border-l border-[var(--border-hairline)]" colSpan={2}>{col.label}</th>
                  ))}
                  <th className="text-right px-4 py-2 font-medium border-l border-[var(--border-hairline)]" colSpan={2}>Total movimiento</th>
                </tr>
                <tr>
                  {accountColumns.map((col) => (
                    <FragmentCols key={col.key} />
                  ))}
                  <th className="text-right px-3 py-2 font-medium border-l border-[var(--border-hairline)]">Débito</th>
                  <th className="text-right px-3 py-2 font-medium">Crédito</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td className="px-4 py-4 text-[var(--text-muted)]" colSpan={3 + accountColumns.length * 2 + 2}>{'No hay movimientos para ese filtro.'}</td>
                  </tr>
                ) : (
                  filtered.map((r, idx) => {
                    const rowKey = String(r.codigo_puc || '').trim() || String(r.cuenta_contable || '').trim() || 'Sin cuenta';
                    return (
                      <tr key={`${r.id}-${idx}`} className="border-t border-[var(--border-hairline)] align-top">
                        <td className="px-4 py-3 text-[var(--text-ink)] whitespace-nowrap">{r.fecha || '—'}</td>
                        <td className="px-4 py-3 text-[var(--text-muted)] whitespace-nowrap">{r.comprobante || '—'}</td>
                        <td className="px-4 py-3 text-[var(--text-ink)] min-w-[220px]">
                          <div>{r.descripcion || '—'}</div>
                          <div className="text-xs text-[var(--text-muted)] mt-0.5">{[r.tercero, r.detalle].filter(Boolean).join(' · ')}</div>
                        </td>
                        {accountColumns.flatMap((col) => {
                          const isMatch = col.key === rowKey;
                          const deb = isMatch ? (Number(String(r.debito || '').replace(/[^0-9.-]/g, '')) || 0) : 0;
                          const cre = isMatch ? (Number(String(r.credito || '').replace(/[^0-9.-]/g, '')) || 0) : 0;
                          return [
                            <td key={col.key + '-d'} className="px-3 py-3 text-right text-[var(--text-ink)] whitespace-nowrap border-l border-[var(--border-hairline)]">{deb ? money(String(deb)) : ''}</td>,
                            <td key={col.key + '-c'} className="px-3 py-3 text-right text-[var(--text-ink)] whitespace-nowrap">{cre ? money(String(cre)) : ''}</td>,
                          ];
                        })}
                        <td className="px-3 py-3 text-right text-[var(--text-ink)] whitespace-nowrap border-l border-[var(--border-hairline)] font-medium">{money(r.debito)}</td>
                        <td className="px-3 py-3 text-right text-[var(--text-ink)] whitespace-nowrap font-medium">{money(r.credito)}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              <tfoot>
                <tr className="border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-semibold">
                  <td className="px-4 py-3 text-[var(--text-ink)]" colSpan={3}>Totales</td>
                  {accountColumns.map((col) => {
                    const deb = filtered.reduce((s, r) => {
                      const rowKey = String(r.codigo_puc || '').trim() || String(r.cuenta_contable || '').trim() || 'Sin cuenta';
                      return s + (rowKey === col.key ? (Number(String(r.debito || '').replace(/[^0-9.-]/g, '')) || 0) : 0);
                    }, 0);
                    const cre = filtered.reduce((s, r) => {
                      const rowKey = String(r.codigo_puc || '').trim() || String(r.cuenta_contable || '').trim() || 'Sin cuenta';
                      return s + (rowKey === col.key ? (Number(String(r.credito || '').replace(/[^0-9.-]/g, '')) || 0) : 0);
                    }, 0);
                    return [
                      <td key={col.key + '-td'} className="px-3 py-3 text-right text-[var(--text-ink)] whitespace-nowrap border-l border-[var(--border-hairline)]">{deb ? money(String(deb)) : ''}</td>,
                      <td key={col.key + '-tc'} className="px-3 py-3 text-right text-[var(--text-ink)] whitespace-nowrap">{cre ? money(String(cre)) : ''}</td>,
                    ];
                  }).flat()}
                  <td className="px-3 py-3 text-right text-[var(--text-ink)] whitespace-nowrap border-l border-[var(--border-hairline)]">{money(String(totalDebito))}</td>
                  <td className="px-3 py-3 text-right text-[var(--text-ink)] whitespace-nowrap">{money(String(totalCredito))}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--border-hairline)] flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-ink)]">Revisión del Auxiliar Contable (Libro Diario → Ingresos/Gastos)</h3>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              Revisa movimientos del Libro Diario y aprueba su envío a la hoja de cálculo correspondiente. Tarea programada sugerida: diaria 7:00 p. m.
            </p>
          </div>
          <button type="button" onClick={() => void generateProposals()} disabled={routingLoading} className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-[var(--border-hairline)] text-sm text-[var(--text-ink)] hover:bg-[var(--bg-canvas)] disabled:opacity-50">
            <RefreshCw className="w-4 h-4" aria-hidden="true" /> {routingLoading ? 'Revisando...' : 'Revisar Libro Diario'}
          </button>
        </div>
        <div className="overflow-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-[var(--bg-canvas)] text-[var(--text-muted)]">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Fecha</th>
                <th className="text-left px-4 py-3 font-medium">Descripción</th>
                <th className="text-left px-4 py-3 font-medium">Monto</th>
                <th className="text-left px-4 py-3 font-medium">Destino sugerido</th>
                <th className="text-left px-4 py-3 font-medium">Estado</th>
                <th className="text-right px-4 py-3 font-medium">Acción</th>
              </tr>
            </thead>
            <tbody>
              {proposals.length === 0 ? (
                <tr>
                  <td className="px-4 py-4 text-[var(--text-muted)]" colSpan={6}>No hay propuestas. Pulsa “Revisar Libro Diario”.</td>
                </tr>
              ) : proposals.map((p) => (
                <tr key={p.id} className="border-t border-[var(--border-hairline)] align-top">
                  <td className="px-4 py-3 text-[var(--text-ink)] whitespace-nowrap">{p.fecha || '—'}</td>
                  <td className="px-4 py-3 text-[var(--text-ink)] min-w-[220px]">
                    <div>{p.descripcion || '—'}</div>
                    <div className="text-xs text-[var(--text-muted)] mt-0.5">{p.reason}</div>
                  </td>
                  <td className="px-4 py-3 text-[var(--text-ink)] whitespace-nowrap">{money(p.monto)}</td>
                  <td className="px-4 py-3 text-[var(--text-ink)]">{p.suggestedTarget === 'ingresos' ? 'Ingresos' : 'Gastos'}</td>
                  <td className="px-4 py-3 text-[var(--text-muted)]">{p.status === 'aprobado' ? `Aprobado (${p.targetRecordId || ''})` : 'Pendiente'}</td>
                  <td className="px-4 py-3 text-right">
                    {p.status === 'aprobado' ? (
                      <span className="text-xs text-[var(--brand-green)]">Enviado</span>
                    ) : (
                      <div className="inline-flex gap-2">
                        <button type="button" disabled={routingLoading} onClick={() => void approveProposal(p.id, 'ingresos')} className="px-2.5 py-1.5 rounded-md border border-[var(--border-hairline)] text-xs hover:bg-[var(--bg-canvas)] disabled:opacity-50">Aprobar → Ingresos</button>
                        <button type="button" disabled={routingLoading} onClick={() => void approveProposal(p.id, 'gastos')} className="px-2.5 py-1.5 rounded-md border border-[var(--border-hairline)] text-xs hover:bg-[var(--bg-canvas)] disabled:opacity-50">Aprobar → Gastos</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
