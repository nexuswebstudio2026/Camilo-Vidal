import { BookOpen, Plus, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { TreasuryLedgerRecord } from '../../../shared/types';
import { useAuth } from '../../context/AuthContext';

const EMPTY = {
  fecha: '',
  comprobante: '',
  descripcion: '',
  tipo: '',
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

export function AdminTesoreriaLibroDiarioTab() {
  const { authFetch } = useAuth();
  const [records, setRecords] = useState<TreasuryLedgerRecord[]>([]);
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [filterMes, setFilterMes] = useState('');
  const [filterTipo, setFilterTipo] = useState('');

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

  useEffect(() => { void load(); }, [load]);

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
    if (filterMes) {
      const [y, m] = filterMes.split('-');
      const raw = String(r.fecha || '').trim().toLowerCase();
      const iso = raw.startsWith(filterMes);
      const dmy = raw.includes('/' + m + '/' + y) || raw.startsWith(m + '/' + y) || raw.endsWith('/' + m + '/' + y);
      const es = raw.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);
      const esMatch = es ? (es[3] === y && es[2].padStart(2,'0') === m) : false;
      const meses = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
      const mesNombre = meses[Number(m) - 1] || '';
      const textoMatch = mesNombre ? (raw.includes(mesNombre) && raw.includes(y)) : false;
      if (!iso && !dmy && !esMatch && !textoMatch) return false;
    }
    if (filterTipo && !String(r.tipo||'').toLowerCase().includes(filterTipo.toLowerCase())) return false;
    return true;
  }), [records, filterMes, filterTipo]);

  const totalDebito = filtered.reduce((s, r) => s + (Number(String(r.debito || '').replace(/[^0-9.-]/g, '')) || 0), 0);
  const totalCredito = filtered.reduce((s, r) => s + (Number(String(r.credito || '').replace(/[^0-9.-]/g, '')) || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-editorial text-2xl font-semibold text-[var(--text-ink)]">Libro Diario</h2>
          <p className="text-sm text-[var(--text-muted)] mt-1">Registro de movimientos diarios con cuentas contables y montos (vinculado a Google Sheets).</p>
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
          <label className={LABEL}>Tipo
            <input className={INPUT} placeholder="Ingreso / Gasto / Traslado..." value={form.tipo} onChange={(e) => onChange('tipo', e.target.value)} />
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
        <div className="px-4 py-3 border-b border-[var(--border-hairline)]">
          <h3 className="text-sm font-semibold text-[var(--text-ink)]">Libro Diario — movimientos registrados</h3>
          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-ink)]">Movimientos</h3>
              <p className="text-xs text-[var(--text-muted)] mt-1">Filtra por fecha y tipo.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <label className="block">
                <span className="text-xs text-[var(--text-muted)]">Mes y año</span>
                <input className={INPUT} type="month" value={filterMes} onChange={(e)=>setFilterMes(e.target.value)} />
              </label>
              <label className="block">
                <span className="text-xs text-[var(--text-muted)]">Tipo</span>
                <input className={INPUT} placeholder="Filtrar por tipo" value={filterTipo} onChange={(e)=>setFilterTipo(e.target.value)} />
              </label>
            </div>
          </div>
        </div>
        {loading ? (
          <p className="p-4 text-sm text-[var(--text-muted)]">Cargando libro diario...</p>
        ) : (
          <div className="overflow-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-[var(--bg-canvas)] text-[var(--text-muted)]">
                <tr>
                  <th className="text-left px-4 py-3 font-medium">Fecha</th>
                  <th className="text-left px-4 py-3 font-medium">Comprobante</th>
                  <th className="text-left px-4 py-3 font-medium">Descripción</th>
                  <th className="text-left px-4 py-3 font-medium">Tipo</th>
                  <th className="text-left px-4 py-3 font-medium">Código PUC</th>
                  <th className="text-left px-4 py-3 font-medium">Cuenta contable</th>
                  <th className="text-right px-4 py-3 font-medium">Débito</th>
                  <th className="text-right px-4 py-3 font-medium">Crédito</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td className="px-4 py-4 text-[var(--text-muted)]" colSpan={8}>{(filterMes || filterTipo) ? 'No hay movimientos para ese filtro.' : 'No hay movimientos registrados todav?a.'}</td>
                  </tr>
                ) : (
                  filtered.map((r) => (
                    <tr key={r.id} className="border-t border-[var(--border-hairline)] align-top">
                      <td className="px-4 py-3 text-[var(--text-ink)] whitespace-nowrap">{r.fecha || '—'}</td>
                      <td className="px-4 py-3 text-[var(--text-muted)] whitespace-nowrap">{r.comprobante || '—'}</td>
                      <td className="px-4 py-3 text-[var(--text-ink)] min-w-[220px]">
                        <div>{r.descripcion || '—'}</div>
                        <div className="text-xs text-[var(--text-muted)] mt-0.5">{[r.tercero, r.detalle].filter(Boolean).join(' · ')}</div>
                      </td>
                      <td className="px-4 py-3 text-[var(--text-muted)] whitespace-nowrap">{r.tipo || '—'}</td>
                      <td className="px-4 py-3 text-[var(--text-ink)] whitespace-nowrap">{r.codigo_puc || '—'}</td>
                      <td className="px-4 py-3 text-[var(--text-muted)] min-w-[180px]">{r.cuenta_contable || '—'}</td>
                      <td className="px-4 py-3 text-right text-[var(--text-ink)] whitespace-nowrap">{money(r.debito)}</td>
                      <td className="px-4 py-3 text-right text-[var(--text-ink)] whitespace-nowrap">{money(r.credito)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
