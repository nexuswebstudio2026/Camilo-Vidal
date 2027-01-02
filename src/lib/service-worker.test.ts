import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

function worker() {
  const handlers = new Map<string, (event: any) => void>();
  const deleted: string[] = [];
  const self = {
    location: { origin: 'https://example.test' },
    addEventListener: (name: string, handler: (event: any) => void) => handlers.set(name, handler),
    clients: { claim: async () => undefined },
  };
  const caches = {
    keys: async () => ['camilo-vidal-v1', 'camilo-vidal-v2', 'unrelated-cache'],
    delete: async (key: string) => { deleted.push(key); return true; },
  };
  runInNewContext(readFileSync('public/sw.js', 'utf8'), { self, caches, URL, Promise });
  return { handlers, deleted };
}

test('el service worker deja las API y solicitudes no-store fuera de su caché', () => {
  const { handlers } = worker();
  for (const [url, cache] of [
    ['https://example.test/api/admin/ai/agents?ts=1', 'default'],
    ['https://example.test/api/auth/session', 'default'],
    ['https://example.test/archivo', 'no-store'],
  ]) {
    let intercepted = false;
    handlers.get('fetch')!({ request: { method: 'GET', url, cache }, respondWith: () => { intercepted = true; } });
    assert.equal(intercepted, false);
  }
});

test('la activación elimina solo versiones antiguas de la caché de la aplicación', async () => {
  const { handlers, deleted } = worker();
  let completion: Promise<unknown> | undefined;
  handlers.get('activate')!({ waitUntil: (promise: Promise<unknown>) => { completion = promise; } });
  await completion;
  assert.deepEqual(deleted, ['camilo-vidal-v1']);
});
