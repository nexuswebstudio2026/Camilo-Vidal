import { useEffect, useState, type FormEvent } from 'react';
import type { TreasuryBudgetView } from '../../../shared/treasury-budget';
import { useAuth } from '../../context/AuthContext';

const cop = (amount: number) => amount.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 2 });

export function AdminTesoreriaPresupuestoTab() {
  const { authFetch, session } = useAuth();
  const canEdit = session.kind !== 'tesoreria' || session.permissions?.canUpdate === true;
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [income, setIncome] = useState('');
  const [expenses, setExpenses] = useState('');
  const [view, setView] = useState<TreasuryBudgetView | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    setView(null); setIncome(''); setExpenses(''); setError(''); setMessage('');
    if (!/^(19|20|21)\d{2}$/.test(year)) return;
    void (async () => {
      try {
        const response = await authFetch(`/api/admin/tesoreria/presupuesto?anio=${year}`);
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'No se pudo consultar el presupuesto.');
        if (active) {
          const next = data as TreasuryBudgetView;
          setView(next);
          if (next.budget) { setIncome(String(next.budget.income)); setExpenses(String(next.budget.expenses)); }
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Error de conexión.');
      }
    })();
    return () => { active = false; };
  }, [authFetch, year]);

  async function save(event: FormEvent) {
    event.preventDefault();
    setError(''); setMessage('');
    const budget = { year, income: Number(income), expenses: Number(expenses) };
    if (!income || !expenses || !Number.isFinite(budget.income) || !Number.isFinite(budget.expenses) ||
      budget.income < 0 || budget.expenses < 0) { setError('Ingresa valores válidos.'); return; }
    setSaving(true);
    try {
      const response = await authFetch('/api/admin/tesoreria/presupuesto', {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(budget),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No se pudo guardar.');
      setView((previous) => previous ? { ...previous, budget } : previous);
      setMessage('Presupuesto guardado.');
    } catch (err) { setError(err instanceof Error ? err.message : 'Error de conexión.'); }
    finally { setSaving(false); }
  }

  return <section className="space-y-5">
    <h1 className="font-editorial text-3xl font-semibold text-[var(--text-ink)]">Presupuesto anual</h1>
    <label className="block text-sm text-[var(--text-ink)]">Año
      <input type="number" min="1900" max="2199" value={year} onChange={(event) => setYear(event.target.value)}
        className="ml-3 w-24 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2" disabled={saving} />
    </label>
    {error && <p role="alert" className="text-sm text-[var(--status-error)]">{error}</p>}
    {message && <p role="status" className="text-sm text-[var(--status-success)]">{message}</p>}
    {view && <>
      <form onSubmit={save} className="space-y-3 rounded-lg border border-[var(--border-hairline)] p-4">
        <p className="text-sm text-[var(--text-muted)]">Valores presupuestados en pesos colombianos.</p>
        <label className="block text-sm">Ingresos previstos
          <input type="number" min="0" max="1000000000000" step="0.01" required disabled={!canEdit} value={income} onChange={(e) => setIncome(e.target.value)}
            className="mt-1 block rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2" />
        </label>
        <label className="block text-sm">Gastos y costos previstos
          <input type="number" min="0" max="1000000000000" step="0.01" required disabled={!canEdit} value={expenses} onChange={(e) => setExpenses(e.target.value)}
            className="mt-1 block rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2" />
        </label>
        {canEdit && <button type="submit" disabled={saving} className="rounded border border-[var(--border-hairline)] px-4 py-2 text-sm">
          {saving ? 'Guardando…' : 'Guardar presupuesto'}
        </button>}
      </form>
      <div className="space-y-2 text-sm text-[var(--text-muted)]">
        <h2 className="font-semibold text-[var(--text-ink)]">Ejecución registrada</h2>
        {view.actual ? <>
          <p>Ingresos contables {cop(view.actual.income)}{view.budget && ` · Diferencia ${cop(view.actual.income - view.budget.income)}`}</p>
          <p>Gastos y costos contables {cop(view.actual.expenses)}{view.budget && ` · Diferencia ${cop(view.actual.expenses - view.budget.expenses)}`}</p>
        </> : <p>No hay movimientos válidos para calcular la ejecución.</p>}
        {view.warning && <p>{view.warning}</p>}
      </div>
    </>}
  </section>;
}
