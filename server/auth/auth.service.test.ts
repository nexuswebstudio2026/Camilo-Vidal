import test from 'node:test';
import assert from 'node:assert/strict';
import type { Request, Response, NextFunction } from 'express';
import { AuthService } from './auth.service';
import { signSessionToken } from './session-token';
import { loadServerConfig } from '../config/env';

const secret = 'test-only-session-secret-32-characters';
const denied = { canCreate: false, canRead: false, canUpdate: false, canDelete: false };

function createService() {
  return new AuthService({ ...loadServerConfig(), sessionSecret: secret, adminPasswordPlainEnv: null });
}

function requestWithToken(token: string): Request {
  return { headers: { authorization: `Bearer ${token}` } } as Request;
}

function treasuryToken(role: string) {
  return signSessionToken(role, secret, undefined, undefined, { kind: 'tesoreria', role });
}

test('Tesorería deniega permisos ausentes y respeta únicamente los concedidos', () => {
  const service = createService();
  assert.deepEqual(service.getTesoreriaPermissions('tesorero'), denied);
  assert.deepEqual(service.getTesoreriaPermissions('constructor'), denied);
  service.setTesoreriaPermissions({
    tesorero: { canCreate: true, canRead: true, canUpdate: false, canDelete: false },
  });
  assert.deepEqual(service.getTesoreriaPermissions('tesorero'), {
    canCreate: true, canRead: true, canUpdate: false, canDelete: false,
  });
  assert.deepEqual(service.getTesoreriaPermissions('auxiliar'), denied);
});

test('rechaza roles reservados y valores de permisos que no sean booleanos', () => {
  const service = createService();
  assert.equal(service.upsertTesoreriaUser({ role: '__proto__', password: 'password123' }).ok, false);
  service.setTesoreriaPermissions({
    auxiliar: { canCreate: 'true', canRead: true, canUpdate: 1, canDelete: false },
  } as unknown as Parameters<typeof service.setTesoreriaPermissions>[0]);
  assert.deepEqual(service.getTesoreriaPermissions('auxiliar'), { ...denied, canRead: true });
});

test('deshabilitar un miembro invalida su sesión existente sin afectar al administrador', () => {
  const service = createService();
  assert.equal(service.upsertTesoreriaUser({ role: 'tesorero', password: 'password123' }).ok, true);
  const token = treasuryToken('tesorero');
  assert.equal(service.getSessionState(requestWithToken(token)).authenticated, true);
  assert.equal(service.upsertTesoreriaUser({ role: 'tesorero', enabled: false }).ok, true);
  assert.equal(service.getSessionState(requestWithToken(token)).authenticated, false);
  assert.equal(service.verifyTesoreriaMember('tesorero', 'password123').ok, false);
  let status = 0;
  let nextCalled = false;
  const response = {
    status(code: number) { status = code; return this; },
    json() { return this; },
  } as unknown as Response;
  service.requireAuth(requestWithToken(token), response, (() => { nextCalled = true; }) as NextFunction);
  assert.equal(status, 401);
  assert.equal(nextCalled, false);
  const adminToken = signSessionToken('admin', secret);
  assert.equal(service.getSessionState(requestWithToken(adminToken)).authenticated, true);
});

test('no permite configurar accesos mientras se leen los datos existentes', async () => {
  let release!: () => void;
  const ready = new Promise<void>((resolve) => { release = resolve; });
  let writes = 0;
  const service = new AuthService({ ...loadServerConfig(), sessionSecret: secret,
    adminUsername: null, adminPasswordHash: null, adminPasswordPlainEnv: null }, {
    async readSystemJson<T>(key: string): Promise<T | null> {
      await ready;
      return (key === 'admin_auth' ? { username: 'existing', passwordHash: 'stored', createdAt: '' } : null) as T | null;
    },
    async writeSystemJson() { writes++; },
  });
  assert.equal(service.needsInitialSetup(), false);
  assert.equal(service.setupInitialAdmin('new-admin', 'password123').ok, false);
  assert.equal(service.upsertTesoreriaUser({ role: 'tesorero', password: 'password123' }).ok, false);
  release();
  await new Promise<void>((resolve) => setImmediate(resolve));
  assert.equal(service.setupInitialAdmin('new-admin', 'password123').ok, false);
  assert.equal(writes, 0);
});

test('un fallo de lectura no se interpreta como una instalación vacía', async () => {
  let writes = 0;
  const service = new AuthService({ ...loadServerConfig(), sessionSecret: secret,
    adminUsername: null, adminPasswordHash: null, adminPasswordPlainEnv: null }, {
    async readSystemJson() { throw new Error('Sheets no disponible'); },
    async writeSystemJson() { writes++; },
  });
  await new Promise<void>((resolve) => setImmediate(resolve));
  assert.equal(service.needsInitialSetup(), false);
  assert.equal(service.setupInitialAdmin('new-admin', 'password123').ok, false);
  assert.equal(service.upsertTesoreriaUser({ role: 'tesorero', password: 'password123' }).ok, false);
  assert.throws(() => service.setTesoreriaPermissions({}));
  assert.equal(writes, 0);
});

test('el fallo de escritura se puede esperar y bloquea nuevas modificaciones', async () => {
  const service = new AuthService({ ...loadServerConfig(), sessionSecret: secret,
    adminUsername: null, adminPasswordHash: null, adminPasswordPlainEnv: null }, {
    async readSystemJson() { return null; },
    async writeSystemJson() { throw new Error('Sheets no disponible'); },
  });
  await new Promise<void>((resolve) => setImmediate(resolve));
  assert.equal(service.upsertTesoreriaUser({ role: 'tesorero', password: 'password123' }).ok, true);
  await assert.rejects(service.flushPersistence(), /almacenamiento de seguridad/);
  assert.equal(service.upsertTesoreriaUser({ role: 'auxiliar', password: 'password123' }).ok, false);
  assert.equal(service.getSessionState(requestWithToken(treasuryToken('tesorero'))).authenticated, false);
});
