import { randomUUID } from 'node:crypto';
import * as fs from 'node:fs/promises';
import path from 'node:path';
import type { TeamSystemStore } from './team-agent-store.js';

export class LocalTeamStore implements TeamSystemStore {
  constructor(private readonly dataDir: string) {}
  isSheetsConfigured() { return true; }
  private file(key: string) {
    if (!/^[a-zA-Z0-9_-]+$/.test(key)) throw new Error('Clave de almacenamiento inválida.');
    return path.join(this.dataDir, 'ai-team-store', key + '.json');
  }
  async readSystemJson<T>(key: string): Promise<T | null> {
    const legacy = key === 'ai_agents' ? 'ai-agents.json' : key === 'ai_code_proposals' ? 'ai-code-proposals.json' : null;
    const files = legacy ? [this.file(key), path.join(this.dataDir, legacy)] : [this.file(key)];
    for (const file of files) {
      try { return JSON.parse(await fs.readFile(file, 'utf8')) as T; }
      catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
    }
    return null;
  }
  async writeSystemJson(key: string, value: unknown): Promise<void> {
    const file = this.file(key);
    await fs.mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
    const temp = file + '.' + randomUUID() + '.tmp';
    try {
      await fs.writeFile(temp, JSON.stringify(value), { mode: 0o600, flag: 'wx' });
      await fs.rename(temp, file);
    } finally { await fs.unlink(temp).catch(() => undefined); }
  }
  async listSystemJsonByPrefix<T>(prefix: string): Promise<Array<{ key: string; value: T }>> {
    const dir = path.join(this.dataDir, 'ai-team-store');
    let files: string[];
    try { files = await fs.readdir(dir); }
    catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []; throw error; }
    const keys = files.filter((file) => file.endsWith('.json') && file.startsWith(prefix)).map((file) => file.slice(0, -5));
    return Promise.all(keys.map(async (key) => ({ key, value: (await this.readSystemJson<T>(key))! })));
  }
}
