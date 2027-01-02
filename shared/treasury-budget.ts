export interface TreasuryBudget {
  year: string;
  income: number;
  expenses: number;
}

export interface TreasuryBudgetView {
  budget: TreasuryBudget | null;
  actual: { income: number; expenses: number } | null;
  warning?: string;
}

export function validBudget(value: unknown): value is TreasuryBudget {
  if (!value || typeof value !== 'object') return false;
  const budget = value as TreasuryBudget;
  return typeof budget.year === 'string' && /^(19|20|21)\d{2}$/.test(budget.year) &&
    [budget.income, budget.expenses].every((amount) =>
      typeof amount === 'number' && Number.isFinite(amount) && amount >= 0 && amount <= 1e12);
}
