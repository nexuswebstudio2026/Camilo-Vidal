import { Plus, RefreshCw, Wallet } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { TreasuryExpenseRecord } from '../../../shared/types';
import { useAuth } from '../../context/AuthContext';

const TEAM_OPTIONS = [
  'Junta Directiva - Camilo Vidal',
  'Desarrollo Web',
  'Comunicaciones',
  'Equipo Comunal - Camilo Vidal',
  'Finanzas y Contabilidad / Tesorería',
  'Área Jurídica',
  'Equipo de Marketing, Ventas y Publicidad - Camilo Vidal',
  'Equipo de Inversión - Camilo Vidal',
  'Tradiciones y Lecturas - Camilo Vidal',
  'Campaña - Camilo Vidal',
  'Nexus Web Studio - Formalización',
  'Asesoría Escolar Ankamo S.A.S. - Formalización',
  'Otro',
];

const EMPTY = {
  fecha_gasto: '',
  descripcion: '',
  equipo_categoria: '',
  tipo_gasto: '',
  monto: '',
  metodo_pago: '',
  responsable: '',
  soporte_url: '',
  observaciones: '',
  estado: 'Registrado',
};

const INPUT = 'w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2.5 text-sm text-[var(--text-ink)]';
const LABEL = 'block space-y-1.5 text-sm font-medium text-[var(--text-ink)]';

function parseCopAmount(raw: string): number {
  const cleaned = String(raw || '').trim().replace(/[^\d.,-]/g, '');
  if (!cleaned) return 0;
  // Treat dots as thousands separators when formatted like 150.000 or 1.250.000
  const normalized = /^\-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(cleaned)
    ? cleaned.replace(/\./g, '').replace(',', '.')
    : cleaned.replace(/,/g, '');
  const n = Number(normalized);
  return Number.isFinite(n) ? n : 0;
}

export function AdminTesoreriaGastosTab() {
  const { authFetch } = useAuth();
  const [records, setRecords] = useState<TreasuryExpenseRecord[]>([]);
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await authFetch('/api/admin/tesoreria/gastos');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudieron cargar los gastos.');
      setRecords(Array.isArray(data.records) ? data.records : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error cargando gastos.');
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => { void load(); }, [load]);

  const onChange = (key: keyof typeof EMPTY, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const res = await authFetch('/api/admin/tesoreria/gastos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo guardar el gasto.');
      setRecords((prev) => [data.record as TreasuryExpenseRecord, ...prev]);
      setForm(EMPTY);
      setMessage('Gasto guardado en Google Sheets.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar el gasto.');
    } finally {
      setSaving(false);
    }
  };

  const total = records.reduce((sum, r) => sum + parseCopAmount(r.monto), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-editorial text-2xl font-semibold text-[var(--text-ink)]">Gastos</h2>
          <p className="text-sm text-[var(--text-muted)]">Registro de gastos y obligaciones de tesorería. Los datos se guardan en la hoja Gastos.</p>
        </div>
        <button type="button" onClick={() => void load()} className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-[var(--border-hairline)] text-sm text-[var(--text-ink)] hover:bg-[var(--bg-elevated)] cursor-pointer">
          <RefreshCw className="w-4 h-4" aria-hidden="true" /> Actualizar
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
          <p className="text-xs text-[var(--text-muted)]">Registros</p>
          <p className="text-2xl font-semibold text-[var(--text-ink)]">{records.length}</p>
        </div>
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 sm:col-span-2">
          <p className="text-xs text-[var(--text-muted)]">Total registrado (suma de montos)</p>
          <p className="text-2xl font-semibold text-[var(--text-ink)]">{total.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })}</p>
        </div>
      </div>

      <form onSubmit={submit} className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Wallet className="w-4 h-4 text-[var(--brand-green)]" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-[var(--text-ink)]">Nuevo gasto</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className={LABEL}>Fecha de gasto *
            <input className={INPUT} type="date" required value={form.fecha_gasto} onChange={(e) => onChange('fecha_gasto', e.target.value)} />
          </label>
          <label className={LABEL}>Monto (COP) *
            <input className={INPUT} type="text" inputMode="numeric" required placeholder="Ej: 150000" value={form.monto} onChange={(e) => onChange('monto', e.target.value)} />
          </label>
          <label className={`${LABEL} md:col-span-2`}>Descripción *
            <textarea className={INPUT} required rows={2} placeholder="Describe el gasto" value={form.descripcion} onChange={(e) => onChange('descripcion', e.target.value)} />
          </label>
          <label className={LABEL}>Equipo / categoría
            <select className={INPUT} value={form.equipo_categoria} onChange={(e) => onChange('equipo_categoria', e.target.value)}>
              <option value="">Selecciona un equipo</option>
              {TEAM_OPTIONS.map((team) => <option key={team} value={team}>{team}</option>)}
            </select>
          </label>
          <label className={LABEL}>Tipo de gasto
            <input className={INPUT} type="text" placeholder="Ej: Compra, Servicio, Transporte, Papelería" value={form.tipo_gasto} onChange={(e) => onChange('tipo_gasto', e.target.value)} />
          </label>
          <label className={LABEL}>Método de pago
            <input className={INPUT} type="text" placeholder="Ej: Transferencia, Efectivo, Nequi" value={form.metodo_pago} onChange={(e) => onChange('metodo_pago', e.target.value)} />
          </label>
          <label className={LABEL}>Responsable
            <input className={INPUT} type="text" placeholder="Nombre de quien registra/paga" value={form.responsable} onChange={(e) => onChange('responsable', e.target.value)} />
          </label>
          <label className={LABEL}>Soporte (URL)
            <input className={INPUT} type="url" placeholder="https://..." value={form.soporte_url} onChange={(e) => onChange('soporte_url', e.target.value)} />
          </label>
          <label className={LABEL}>Estado
            <select className={INPUT} value={form.estado} onChange={(e) => onChange('estado', e.target.value)}>
              <option value="Registrado">Registrado</option>
              <option value="Pagado">Pagado</option>
              <option value="Pendiente">Pendiente</option>
              <option value="Anulado">Anulado</option>
            </select>
          </label>
          <label className={`${LABEL} md:col-span-2`}>Observaciones
            <textarea className={INPUT} rows={2} placeholder="Notas adicionales (opcional)" value={form.observaciones} onChange={(e) => onChange('observaciones', e.target.value)} />
          </label>
        </div>

        {error && <p role="alert" className="text-sm text-[var(--status-error)]">{error}</p>}
        {message && <p role="status" className="text-sm text-[var(--brand-green)]">{message}</p>}

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[var(--brand-green)] text-white text-sm font-medium hover:bg-[var(--brand-green-hover)] disabled:opacity-50 cursor-pointer">
            <Plus className="w-4 h-4" aria-hidden="true" />
            {saving ? 'Guardando...' : 'Guardar gasto'}
          </button>
        </div>
      </form>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--border-hairline)]">
          <h3 className="text-sm font-semibold text-[var(--text-ink)]">Gastos registrados</h3>
        </div>
        {loading ? (
          <p className="p-4 text-sm text-[var(--text-muted)]">Cargando gastos...</p>
        ) : records.length === 0 ? (
          <p className="p-4 text-sm text-[var(--text-muted)]">No hay gastos registrados todavía.</p>
        ) : (
          <div className="overflow-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-[var(--bg-canvas)] text-[var(--text-muted)]">
                <tr>
                  <th className="text-left px-4 py-3 font-medium">Fecha</th>
                  <th className="text-left px-4 py-3 font-medium">Descripción</th>
                  <th className="text-left px-4 py-3 font-medium">Equipo / categoría</th>
                  <th className="text-left px-4 py-3 font-medium">Monto</th>
                  <th className="text-left px-4 py-3 font-medium">Estado</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r.id} className="border-t border-[var(--border-hairline)]">
                    <td className="px-4 py-3 text-[var(--text-ink)] whitespace-nowrap">{r.fecha_gasto || '—'}</td>
                    <td className="px-4 py-3 text-[var(--text-ink)] min-w-[240px]">
                      <div>{r.descripcion || '—'}</div>
                      <div className="text-xs text-[var(--text-muted)] mt-0.5">{[r.tipo_gasto, r.metodo_pago, r.responsable].filter(Boolean).join(' · ')}</div>
                    </td>
                    <td className="px-4 py-3 text-[var(--text-muted)]">{r.equipo_categoria || '—'}</td>
                    <td className="px-4 py-3 text-[var(--text-ink)] whitespace-nowrap">{r.monto || '—'}</td>
                    <td className="px-4 py-3 text-[var(--text-muted)]">{r.estado || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
