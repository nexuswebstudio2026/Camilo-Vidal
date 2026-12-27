import { BookA, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PUC_CUENTAS } from './pucCuentas';

const NIVEL_LABEL: Record<string, string> = {
  clase: 'Clase',
  grupo: 'Grupo',
  cuenta: 'Cuenta',
  subcuenta: 'Subcuenta',
};

export function AdminTesoreriaCuentasContablesTab() {
  const [query, setQuery] = useState('');
  const [nivel, setNivel] = useState('');
  const [clase, setClase] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PUC_CUENTAS.filter((c) => {
      if (nivel && c.nivel !== nivel) return false;
      if (clase && !c.codigo.startsWith(clase)) return false;
      if (!q) return true;
      return c.codigo.toLowerCase().includes(q) || c.nombre.toLowerCase().includes(q);
    });
  }, [query, nivel, clase]);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-md bg-[var(--brand-green-soft)] flex items-center justify-center text-[var(--brand-green)] border border-[var(--brand-green)]/20">
          <BookA className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-xl font-semibold text-[var(--text-ink)] tracking-tight">Cuentas contables (PUC)</h2>
          <p className="text-sm text-[var(--text-muted)]">Plan Único de Cuentas. El catálogo se gestiona en la hoja de cálculo.</p>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <label className="block">
            <span className="text-xs font-medium text-[var(--text-muted)]">Buscar</span>
            <div className="relative mt-1">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Código o nombre (ej. 111001, Banco, Salario...)"
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--text-ink)]"
              />
            </div>
          </label>
          <label className="block">
            <span className="text-xs font-medium text-[var(--text-muted)]">Clase</span>
            <select value={clase} onChange={(e) => setClase(e.target.value)} className="mt-1 w-full px-3 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--text-ink)]">
              <option value="">Todas</option>
              <option value="1">1 Activo</option>
              <option value="2">2 Pasivo</option>
              <option value="3">3 Patrimonio</option>
              <option value="4">4 Ingresos</option>
              <option value="5">5 Gastos</option>
              <option value="6">6 Costos de ventas</option>
              <option value="7">7 Costos de producción</option>
              <option value="8">8 Cuentas de orden deudoras</option>
              <option value="9">9 Cuentas de orden acreedoras</option>
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-medium text-[var(--text-muted)]">Nivel</span>
            <select value={nivel} onChange={(e) => setNivel(e.target.value)} className="mt-1 w-full px-3 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--text-ink)]">
              <option value="">Todos</option>
              <option value="clase">Clase</option>
              <option value="grupo">Grupo</option>
              <option value="cuenta">Cuenta</option>
              <option value="subcuenta">Subcuenta</option>
            </select>
          </label>
        </div>
        <p className="text-xs text-[var(--text-muted)]">Mostrando {filtered.length} de {PUC_CUENTAS.length} cuentas.</p>
      </div>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] overflow-hidden">
        <div className="overflow-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-[var(--bg-canvas)] text-[var(--text-muted)]">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Código</th>
                <th className="text-left px-4 py-3 font-medium">Cuenta contable</th>
                <th className="text-left px-4 py-3 font-medium">Nivel</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={`${c.codigo}-${c.nombre}`} className="border-t border-[var(--border-hairline)]">
                  <td className="px-4 py-2.5 font-mono text-[var(--text-ink)] whitespace-nowrap">{c.codigo}</td>
                  <td className={`px-4 py-2.5 text-[var(--text-ink)] ${c.nivel === 'clase' ? 'font-bold uppercase underline' : c.nivel === 'grupo' ? 'font-bold' : ''}`}>
                    <span style={{ paddingLeft: c.nivel === 'grupo' ? 12 : c.nivel === 'cuenta' ? 24 : c.nivel === 'subcuenta' ? 36 : 0 }}>
                      {c.nombre}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-[var(--text-muted)]">{NIVEL_LABEL[c.nivel] || c.nivel}</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td className="px-4 py-4 text-[var(--text-muted)]" colSpan={3}>No hay cuentas cargadas en la app. El PUC se gestiona en la hoja de cálculo.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
