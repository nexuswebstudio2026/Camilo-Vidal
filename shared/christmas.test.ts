import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CHRISTMAS_WINDOW, isChristmasWindowActive, resolveChristmasWindow } from './christmas';

test('la ventana por defecto cubre del 25 de noviembre al 6 de enero', () => {
  assert.equal(isChristmasWindowActive(undefined, new Date('2026-11-24T12:00:00')), false);
  assert.equal(isChristmasWindowActive(undefined, new Date('2026-11-25T12:00:00')), true);
  assert.equal(isChristmasWindowActive(undefined, new Date('2026-12-25T12:00:00')), true);
  assert.equal(isChristmasWindowActive(undefined, new Date('2027-01-06T12:00:00')), true);
  assert.equal(isChristmasWindowActive(undefined, new Date('2027-01-07T12:00:00')), false);
});

test('una fecha final anterior a la inicial se trata como periodo anual', () => {
  const window = { enabled: true, start: '2026-11-25', end: '2026-01-06' };
  assert.equal(isChristmasWindowActive(window, new Date('2026-11-29T12:00:00')), true);
  assert.equal(isChristmasWindowActive(window, new Date('2027-01-02T12:00:00')), true);
  assert.equal(isChristmasWindowActive(window, new Date('2026-11-24T12:00:00')), false);
  assert.equal(isChristmasWindowActive(window, new Date('2027-01-07T12:00:00')), false);
});

test('la animación puede desactivarse sin borrar las fechas', () => {
  assert.equal(
    isChristmasWindowActive({ ...DEFAULT_CHRISTMAS_WINDOW, enabled: false }, new Date('2026-12-25T12:00:00')),
    false,
  );
});

test('los valores ausentes o inválidos usan la configuración por defecto', () => {
  assert.deepEqual(resolveChristmasWindow(null), DEFAULT_CHRISTMAS_WINDOW);
  assert.deepEqual(resolveChristmasWindow({ start: '25/11/2026', end: 'no-fecha' }), DEFAULT_CHRISTMAS_WINDOW);
});
