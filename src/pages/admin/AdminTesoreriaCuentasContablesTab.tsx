import { BookA, Search, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';

interface PucAccount {
  codigo: string;
  nombre: string;
  nivel: 'clase' | 'grupo' | 'cuenta' | 'subcuenta';
}

const NIVEL_LABEL: Record<string, string> = {
  clase: 'Clase',
  grupo: 'Grupo',
  cuenta: 'Cuenta',
  subcuenta: 'Subcuenta',
};

function nivelFromCodigo(codigo: string): PucAccount['nivel'] {
  const c = (codigo || '').replace(/[^0-9]/g, '');
  if (c.length <= 1) return 'clase';
  if (c.length === 2) return 'grupo';
  if (c.length <= 4) return 'cuenta';
  return 'subcuenta';
}

export function AdminTesoreriaCuentasContablesTab() {
  const { authFetch } = useAuth();
  const [records, setRecords] = useState<PucAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [nivel, setNivel] = useState('');
  const [clase, setClase] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await authFetch('/api/admin/tesoreria/puc');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo cargar el PUC.');
      setRecords(Array.isArray(data.records) ? data.records : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error cargando el PUC.');
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return records
      .map((c) => ({ ...c, nivel: nivelFromCodigo(c.codigo) }))
      .filter((c) => {
        if (nivel && c.nivel !== nivel) return false;
        if (clase && !c.codigo.startsWith(clase)) return false;
        if (!q) return true;
        return c.codigo.toLowerCase().includes(q) || c.nombre.toLowerCase().includes(q);
      });
  }, [records, query, nivel, clase]);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-md bg-[var(--brand-green-soft)] flex items-center justify-center text-[var(--brand-green)] border border-[var(--brand-green)]/20">
            <BookA className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-[var(--text-ink)] tracking-tight">Cuentas contables (PUC)</h2>
            <p className="text-sm text-[var(--text-muted)]">Plan Único de Cuentas cargado desde la hoja de cálculo.</p>
          </div>
        </div>
        <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[var(--border-hairline)] text-sm text-[var(--text-ink)] hover:bg-[var(--bg-canvas)] disabled:opacity-60">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Actualizar
        </button>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <label className="block">
            <span className="text-xs font-medium text-[var(--text-muted)]">Buscar</span>
            <div className="relative mt-1">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Código o nombre..." className="w-full pl-9 pr-3 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--text-ink)]" />
            </div>
          </label>
          <label className="block">
            <span className="text-xs font-medium text-[var(--text-muted)]">Clase</span>
            <select value={clase} onChange={(e) => setClase(e.target.value)} className="mt-1 w-full px-3 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--text-ink)]">
              <option value="">Todas</option>
              <option value="1">1 Activo</option><option value="2">2 Pasivo</option><option value="3">3 Patrimonio</option><option value="4">4 Ingresos</option><option value="5">5 Gastos</option><option value="6">6 Costos de ventas</option><option value="7">7 Costos de producción</option><option value="8">8 Cuentas de orden deudoras</option><option value="9">9 Cuentas de orden acreedoras</option>
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-medium text-[var(--text-muted)]">Nivel</span>
            <select value={nivel} onChange={(e) => setNivel(e.target.value)} className="mt-1 w-full px-3 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--text-ink)]">
              <option value="">Todos</option><option value="clase">Clase</option><option value="grupo">Grupo</option><option value="cuenta">Cuenta</option><option value="subcuenta">Subcuenta</option>
            </select>
          </label>
        </div>
        <p className="text-xs text-[var(--text-muted)]">Mostrando {filtered.length} de {records.length} cuentas.</p>
      </div>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] overflow-hidden">
        <div className="overflow-x-auto p-2">
          <table className="text-sm w-auto border-collapse">
            <thead className="bg-[var(--bg-canvas)] text-[var(--text-muted)]">
              <tr>
                <th className="text-left pl-1 pr-2 py-1 font-medium whitespace-nowrap">Código</th>
                <th className="text-left pl-1 pr-2 py-1 font-medium whitespace-nowrap">Nombre / Cuenta contable</th>
                <th className="text-left pl-1 pr-2 py-1 font-medium whitespace-nowrap">Nivel</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td className="pl-1 pr-2 py-1 text-[var(--text-muted)] whitespace-nowrap" colSpan={3}>Cargando PUC...</td></tr>
              ) : filtered.map((c) => (
                <tr key={`${c.codigo}-${c.nombre}`} className="border-t border-[var(--border-hairline)]">
                  <td className="pl-1 pr-2 py-1 font-mono whitespace-nowrap text-[var(--text-ink)] whitespace-nowrap">{c.codigo}</td>
                  <td className={`pl-1 pr-2 py-1 text-[var(--text-ink)] ${c.nivel === 'clase' ? 'font-bold uppercase underline' : c.nivel === 'grupo' ? 'font-bold' : ''}`}>
                    <span style={{ paddingLeft: c.nivel === 'grupo' ? 12 : c.nivel === 'cuenta' ? 24 : c.nivel === 'subcuenta' ? 36 : 0 }}>{c.nombre}</span>
                  </td>
                  <td className="pl-1 pr-2 py-1 text-[var(--text-muted)] whitespace-nowrap">{NIVEL_LABEL[c.nivel] || c.nivel}</td>
                </tr>
              ))}
              {!loading && filtered.length === 0 && (
                <tr><td className="pl-1 pr-2 py-1 text-[var(--text-muted)] whitespace-nowrap" colSpan={3}>No hay cuentas cargadas. Verifica la hoja “PUC” en Google Sheets.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
