import test from 'node:test';
import assert from 'node:assert/strict';
import { validBudget } from './treasury-budget.js';

test('presupuesto requiere año válido e importes finitos no negativos', () => {
  assert.equal(validBudget({ year: '2026', income: 0, expenses: 1200 }), true);
  assert.equal(validBudget({ year: '2026', income: -1, expenses: 0 }), false);
  assert.equal(validBudget({ year: '2026', income: Infinity, expenses: 0 }), false);
  assert.equal(validBudget({ year: 2026, income: 0, expenses: 0 }), false);
  assert.equal(validBudget({ year: 'abc', income: 0, expenses: 0 }), false);
});
