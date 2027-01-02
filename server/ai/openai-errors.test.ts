import test from 'node:test';
import assert from 'node:assert/strict';
import { openAiError } from './openai-errors.js';

test('distingue límites temporales de facturación', () => {
  assert.match(openAiError(429, '', 'rate_limit_exceeded', 'requests', '681').message, /temporal.*12 minutos/);
  assert.match(openAiError(429, '', 'credit_balance_exhausted', 'insufficient_quota').message, /saldo o gasto/);
  assert.match(openAiError(429, '', 'project_spend_limit_exceeded').message, /saldo o gasto/);
  assert.match(openAiError(429, '').message, /HTTP 429/);
});
