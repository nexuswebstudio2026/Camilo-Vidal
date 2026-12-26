import { Plus, RefreshCw, Wallet } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { TreasuryAccountRecord } from '../../../shared/types';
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
  fecha_emision: '',
  fecha_vencimiento: '',
  tercero: '',
  descripcion: '',
  equipo_categoria: '',
  monto: '',
  saldo_pendiente: '',
  responsable: '',
  soporte_url: '',
  observaciones: '',
  estado: 'Pendiente',
};

const INPUT = 'w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2.5 text-sm text-[var(--text-ink)]';
const LABEL = 'block space-y-1.5 text-sm font-medium text-[var(--text-ink)]';

function parseCopAmount(raw: string): number {
  const cleaned = String(raw || '').trim().replace(/[^\d.,-]/g, '');
  if (!cleaned) return 0;
  const normalized = /^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(cleaned)
    ? cleaned.replace(/\./g, '').replace(',', '.')
    : cleaned.replace(/,/g, '');
  const n = Number(normalized);
  return Number.isFinite(n) ? n : 0;
}

interface Props {
  kind: 'cobrar' | 'pagar';
}

export function AdminTesoreriaCuentasTab({ kind }: Props) {
  const { authFetch } = useAuth();
  const isCobrar = kind === 'cobrar';
  const title = isCobrar ? 'Cuentas por Cobrar' : 'Cuentas por Pagar';
  const sheetName = isCobrar ? 'Cuentas por Cobrar' : 'Cuentas por Pagar';
  const endpoint = isCobrar ? '/api/admin/tesoreria/cuentas-por-cobrar' : '/api/admin/tesoreria/cuentas-por-pagar';
  const terceroLabel = isCobrar ? 'Deudor / cliente' : 'Acreedor / proveedor';
  const settledStatus = isCobrar ? 'Cobrada' : 'Pagada';

  const [records, setRecords] = useState<TreasuryAccountRecord[]>([]);
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await authFetch(endpoint);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `No se pudieron cargar las ${title.toLowerCase()}.`);
      setRecords(Array.isArray(data.records) ? data.records : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Error cargando ${title.toLowerCase()}.`);
    } finally {
      setLoading(false);
    }
  }, [authFetch, endpoint, title]);

  useEffect(() => {
    setForm(EMPTY);
    setMessage('');
    void load();
  }, [load]);

  const onChange = (key: keyof typeof EMPTY, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const res = await authFetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo guardar el registro.');
      setRecords((prev) => [data.record as TreasuryAccountRecord, ...prev]);
      setForm(EMPTY);
      setMessage(`Registro guardado en la hoja ${sheetName}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar el registro.');
    } finally {
      setSaving(false);
    }
  };

  const totalMonto = records.reduce((sum, r) => sum + parseCopAmount(r.monto), 0);
  const totalSaldo = records.reduce((sum, r) => sum + parseCopAmount(r.saldo_pendiente || r.monto), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-editorial text-2xl font-semibold text-[var(--text-ink)]">{title}</h2>
          <p className="text-sm text-[var(--text-muted)]">
            {isCobrar
              ? 'Seguimiento de valores pendientes por cobrar. Los datos se guardan en la hoja Cuentas por Cobrar.'
              : 'Seguimiento de obligaciones pendientes por pagar. Los datos se guardan en la hoja Cuentas por Pagar.'}
          </p>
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
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
          <p className="text-xs text-[var(--text-muted)]">Total monto</p>
          <p className="text-2xl font-semibold text-[var(--text-ink)]">{totalMonto.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })}</p>
        </div>
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
          <p className="text-xs text-[var(--text-muted)]">Saldo pendiente</p>
          <p className="text-2xl font-semibold text-[var(--text-ink)]">{totalSaldo.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })}</p>
        </div>
      </div>

      <form onSubmit={submit} className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Wallet className="w-4 h-4 text-[var(--brand-green)]" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-[var(--text-ink)]">
            {isCobrar ? 'Nueva cuenta por cobrar' : 'Nueva cuenta por pagar'}
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className={LABEL}>Fecha de emisión *
            <input className={INPUT} type="date" required value={form.fecha_emision} onChange={(e) => onChange('fecha_emision', e.target.value)} />
          </label>
          <label className={LABEL}>Fecha de vencimiento
            <input className={INPUT} type="date" value={form.fecha_vencimiento} onChange={(e) => onChange('fecha_vencimiento', e.target.value)} />
          </label>
          <label className={LABEL}>{terceroLabel} *
            <input className={INPUT} type="text" required placeholder={isCobrar ? 'Nombre del cliente o deudor' : 'Nombre del proveedor o acreedor'} value={form.tercero} onChange={(e) => onChange('tercero', e.target.value)} />
          </label>
          <label className={LABEL}>Equipo / categoría
            <select className={INPUT} value={form.equipo_categoria} onChange={(e) => onChange('equipo_categoria', e.target.value)}>
              <option value="">Selecciona un equipo</option>
              {TEAM_OPTIONS.map((team) => <option key={team} value={team}>{team}</option>)}
            </select>
          </label>
          <label className={LABEL}>Monto (COP) *
            <input className={INPUT} type="text" inputMode="numeric" required placeholder="Ej: 150000" value={form.monto} onChange={(e) => onChange('monto', e.target.value)} />
          </label>
          <label className={LABEL}>Saldo pendiente (COP)
            <input className={INPUT} type="text" inputMode="numeric" placeholder="Si se deja vacío, toma el monto" value={form.saldo_pendiente} onChange={(e) => onChange('saldo_pendiente', e.target.value)} />
          </label>
          <label className={`${LABEL} md:col-span-2`}>Concepto / descripción *
            <textarea className={INPUT} required rows={2} placeholder={isCobrar ? 'Describe el concepto por cobrar' : 'Describe la obligación por pagar'} value={form.descripcion} onChange={(e) => onChange('descripcion', e.target.value)} />
          </label>
          <label className={LABEL}>Responsable
            <input className={INPUT} type="text" placeholder="Nombre de quien gestiona" value={form.responsable} onChange={(e) => onChange('responsable', e.target.value)} />
          </label>
          <label className={LABEL}>Estado
            <select className={INPUT} value={form.estado} onChange={(e) => onChange('estado', e.target.value)}>
              <option value="Pendiente">Pendiente</option>
              <option value="Parcial">Parcial</option>
              <option value={settledStatus}>{settledStatus}</option>
              <option value="Vencida">Vencida</option>
              <option value="Anulada">Anulada</option>
            </select>
          </label>
          <label className={`${LABEL} md:col-span-2`}>Soporte (URL)
            <input className={INPUT} type="url" placeholder="https://..." value={form.soporte_url} onChange={(e) => onChange('soporte_url', e.target.value)} />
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
            {saving ? 'Guardando...' : isCobrar ? 'Guardar cuenta por cobrar' : 'Guardar cuenta por pagar'}
          </button>
        </div>
      </form>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--border-hairline)]">
          <h3 className="text-sm font-semibold text-[var(--text-ink)]">{title} registradas</h3>
        </div>
        {loading ? (
          <p className="p-4 text-sm text-[var(--text-muted)]">Cargando {title.toLowerCase()}...</p>
        ) : records.length === 0 ? (
          <p className="p-4 text-sm text-[var(--text-muted)]">No hay {title.toLowerCase()} registradas todavía.</p>
        ) : (
          <div className="overflow-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-[var(--bg-canvas)] text-[var(--text-muted)]">
                <tr>
                  <th className="text-left px-4 py-3 font-medium">Emisión / Vence</th>
                  <th className="text-left px-4 py-3 font-medium">{terceroLabel} / Concepto</th>
                  <th className="text-left px-4 py-3 font-medium">Monto</th>
                  <th className="text-left px-4 py-3 font-medium">Saldo</th>
                  <th className="text-left px-4 py-3 font-medium">Estado</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r.id} className="border-t border-[var(--border-hairline)]">
                    <td className="px-4 py-3 text-[var(--text-ink)] whitespace-nowrap">
                      <div>{r.fecha_emision || '—'}</div>
                      {r.fecha_vencimiento && (
                        <div className="text-xs text-[var(--text-muted)] mt-0.5">Vence: {r.fecha_vencimiento}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[var(--text-ink)] min-w-[240px]">
                      <div className="font-medium">{r.tercero || '—'}</div>
                      <div className="text-xs text-[var(--text-muted)] mt-0.5">
                        {[r.descripcion, r.equipo_categoria, r.responsable].filter(Boolean).join(' · ')}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[var(--text-ink)] whitespace-nowrap">{r.monto || '—'}</td>
                    <td className="px-4 py-3 text-[var(--text-ink)] whitespace-nowrap">{r.saldo_pendiente || r.monto || '—'}</td>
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
