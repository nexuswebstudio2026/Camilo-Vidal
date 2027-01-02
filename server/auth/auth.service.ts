import crypto from 'node:crypto';
import type { CookieOptions, NextFunction, Request, Response } from 'express';
import type { AuthSessionState } from '../../shared/types';
import type { ServerConfig } from '../config/env';
import {
  hashPassword,
  parseCookieHeader,
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from './session-token.js';
import type { SessionPayload } from './session-token.js';

type SystemStore = {
  readSystemJson<T>(key: string): Promise<T | null>;
  writeSystemJson(key: string, value: unknown): Promise<void>;
};

interface StoredAdminAuth {
  username: string;
  passwordHash: string;
  createdAt: string;
}

export interface TesoreriaUserRecord {
  role: string;
  displayName: string;
  passwordHash: string;
  enabled: boolean;
  updatedAt: string;
}

type TesoreriaPermissions = { canCreate: boolean; canRead: boolean; canUpdate: boolean; canDelete: boolean };

function isSafeRole(role: string): boolean {
  return Boolean(role) && !Object.prototype.hasOwnProperty.call(Object.prototype, role) && role !== 'prototype';
}

export interface AuthenticatedRequest extends Request {
  adminUser?: string;
  auth?: SessionPayload;
}

export class AuthService {
  private envPasswordHash: string | null = null;
  private localAuth: StoredAdminAuth | null = null;
  private recovery: { codeHash?: string; expiresAt?: number; attempts?: number } | null = null;
  private tesoreriaUsers: Record<string, TesoreriaUserRecord> = {};
  private tesoreriaPerms: Record<string, TesoreriaPermissions> = {};
  private loaded = false;
  private storageFailed = false;
  private pendingWrites: Promise<void> = Promise.resolve();

  constructor(private readonly config: ServerConfig, private readonly systemStore?: SystemStore) {
    const isScryptHash =
      Boolean(config.adminPasswordHash) &&
      /^[0-9a-f]{32}:[0-9a-f]{128}$/i.test(config.adminPasswordHash!);

    if (isScryptHash && config.adminPasswordHash) {
      this.envPasswordHash = config.adminPasswordHash;
    } else if (config.adminPasswordPlainEnv) {
      // Hash at startup in memory so plaintext never sits in comparisons
      this.envPasswordHash = hashPassword(config.adminPasswordPlainEnv);
    }

    void this.loadFromStore();
  }

  private async loadFromStore(): Promise<void> {
    if (!this.systemStore) { this.loaded = true; return; }
    try {
      const [auth, recovery, users, perms] = await Promise.all([
        this.systemStore.readSystemJson<StoredAdminAuth>('admin_auth'),
        this.systemStore.readSystemJson<{ codeHash?: string; expiresAt?: number; attempts?: number }>('admin_recovery'),
        this.systemStore.readSystemJson<{ members?: Record<string, TesoreriaUserRecord> } | Record<string, TesoreriaUserRecord>>('tesoreria_users'),
        this.systemStore.readSystemJson<{ members?: Record<string, { canCreate: boolean; canRead: boolean; canUpdate: boolean; canDelete: boolean }> }>('tesoreria_permissions'),
      ]);
      if (auth?.username && auth?.passwordHash) this.localAuth = auth;
      if (recovery) this.recovery = recovery;
      if (users && typeof users === 'object') {
        const raw = ('members' in (users as any)) ? (users as any).members : users;
        if (raw && typeof raw === 'object') this.tesoreriaUsers = raw as Record<string, TesoreriaUserRecord>;
      }
      if (perms?.members && typeof perms.members === 'object') this.tesoreriaPerms = perms.members;
      this.loaded = true;
    } catch {
      // No se puede distinguir una instalación nueva de datos existentes sin leer.
      this.storageFailed = true;
    }
  }

  private storageError(): string | null {
    if (this.storageFailed) return 'No se pudo acceder al almacenamiento de seguridad. Revisa Google Sheets y reinicia el servidor.';
    if (!this.loaded) return 'La configuración de seguridad todavía se está cargando. Intenta de nuevo.';
    return null;
  }

  private persist(key: string, value: unknown): void {
    if (!this.systemStore) return;
    // Serializa escrituras para evitar que una actualización anterior termine última.
    const snapshot = structuredClone(value);
    this.pendingWrites = this.pendingWrites.then(async () => {
      if (this.storageFailed) return;
      await this.systemStore!.writeSystemJson(key, snapshot);
    }).catch(() => {
      this.storageFailed = true;
    });
  }

  async flushPersistence(): Promise<void> {
    await this.pendingWrites;
    const error = this.storageError();
    if (error) throw new Error(error);
  }

  private readLocalAuth(): StoredAdminAuth | null {
    return this.localAuth;
  }

  isEnvConfigured(): boolean {
    return Boolean(this.config.adminUsername && this.envPasswordHash);
  }

  getEnvAdminForSheetSync(): { username: string; passwordHash: string } | null {
    if (!this.config.adminUsername || !this.envPasswordHash) return null;
    return { username: this.config.adminUsername, passwordHash: this.envPasswordHash };
  }

  needsInitialSetup(): boolean {
    if (this.isEnvConfigured()) return false;
    if (this.storageError()) return false;
    return this.readLocalAuth() === null;
  }

  private extractRequestToken(req: Request): string | null {
    const cookies = parseCookieHeader(req.headers.cookie);
    const cookieToken = cookies[SESSION_COOKIE_NAME];
    if (cookieToken) return cookieToken;

    const authHeader = req.headers.authorization;
    if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
      const bearer = authHeader.slice(7).trim();
      if (bearer) return bearer;
    }
    return null;
  }

  getTesoreriaPermissions(role: string): TesoreriaPermissions {
    const p = isSafeRole(role) && Object.prototype.hasOwnProperty.call(this.tesoreriaPerms, role)
      ? this.tesoreriaPerms[role]
      : null;
    // Los miembros de Tesorería solo reciben permisos concedidos explícitamente.
    return {
      canCreate: p?.canCreate === true,
      canRead: p?.canRead === true,
      canUpdate: p?.canUpdate === true,
      canDelete: p?.canDelete === true,
    };
  }

  getTesoreriaPermissionsMap(): Record<string, { canCreate: boolean; canRead: boolean; canUpdate: boolean; canDelete: boolean }> {
    return { ...this.tesoreriaPerms };
  }

  setTesoreriaPermissions(members: Record<string, { canCreate: boolean; canRead: boolean; canUpdate: boolean; canDelete: boolean }>): void {
    const error = this.storageError();
    if (error) throw new Error(error);
    const clean: Record<string, TesoreriaPermissions> = {};
    for (const [role, p] of Object.entries(members)) {
      if (!isSafeRole(role)) continue;
      clean[role] = {
        canCreate: p?.canCreate === true,
        canRead: p?.canRead === true,
        canUpdate: p?.canUpdate === true,
        canDelete: p?.canDelete === true,
      };
    }
    this.tesoreriaPerms = clean;
    this.persist('tesoreria_permissions', { members: clean });
  }

  private isUsableSession(payload: SessionPayload): boolean {
    if (this.storageError()) return payload.kind !== 'tesoreria' && this.isEnvConfigured();
    if (payload.kind !== 'tesoreria') return true;
    const role = payload.role;
    if (!role || payload.sub !== role || !isSafeRole(role) ||
      !Object.prototype.hasOwnProperty.call(this.tesoreriaUsers, role)) return false;
    const member = this.tesoreriaUsers[role];
    return member?.enabled === true && member.role === role && Boolean(member.passwordHash);
  }

  getSessionState(req: Request): AuthSessionState {
    const token = this.extractRequestToken(req);
    const verified = token ? verifySessionToken(token, this.config.sessionSecret) : null;
    const payload = verified && this.isUsableSession(verified) ? verified : null;
    const kind = payload?.kind === 'tesoreria' ? 'tesoreria' : 'admin';
    const role = payload?.role ?? null;
    const permissions = payload && kind === 'tesoreria' && role ? this.getTesoreriaPermissions(role) : null;
    return {
      authenticated: Boolean(payload),
      username: payload?.sub ?? null,
      needsInitialSetup: this.needsInitialSetup(),
      envConfigured: this.isEnvConfigured(),
      kind: payload ? kind : undefined,
      role,
      displayName: payload?.name ?? null,
      permissions,
    };
  }

  setupInitialAdmin(username: string, password: string): { ok: boolean; error?: string; username?: string } {
    const error = this.storageError();
    if (error) return { ok: false, error };
    if (this.isEnvConfigured()) {
      return { ok: false, error: 'Las credenciales administrativas ya están configuradas por variables de entorno.' };
    }
    if (this.readLocalAuth() !== null) {
      return { ok: false, error: 'El acceso administrativo inicial ya fue configurado.' };
    }
    const cleanUser = username.trim();
    if (cleanUser.length < 3 || cleanUser.length > 50) {
      return { ok: false, error: 'El usuario debe tener entre 3 y 50 caracteres.' };
    }
    if (password.length < 8 || password.length > 128) {
      return { ok: false, error: 'La contraseña debe tener al menos 8 caracteres.' };
    }
    const record: StoredAdminAuth = {
      username: cleanUser,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };
    this.localAuth = record;
    this.persist('admin_auth', record);
    return { ok: true, username: cleanUser };
  }

  createLocalPasswordRecovery(remoteAddress: string | undefined): {
    ok: boolean; error?: string; code?: string; username?: string;
  } {
    const storageError = this.storageError();
    if (storageError) return { ok: false, error: storageError };
    const isLoopback = remoteAddress === '::1' || remoteAddress === '127.0.0.1' || remoteAddress === '::ffff:127.0.0.1';
    if (this.config.isProd || !isLoopback) {
      return { ok: false, error: 'La recuperación solo está disponible desde este equipo en modo local.' };
    }
    if (this.isEnvConfigured()) {
      return { ok: false, error: 'Las credenciales están definidas en variables de entorno. Actualiza ADMIN_PASSWORD o ADMIN_PASSWORD_HASH en el archivo .env.' };
    }
    const stored = this.readLocalAuth();
    if (!stored) return { ok: false, error: 'No hay una cuenta local configurada para recuperar.' };

    const code = crypto.randomBytes(24).toString('base64url');
    const recovery = {
      codeHash: crypto.createHash('sha256').update(code).digest('hex'),
      expiresAt: Date.now() + 10 * 60 * 1000,
      attempts: 0,
    };
    this.recovery = recovery;
    this.persist('admin_recovery', recovery);
    return { ok: true, code, username: stored.username };
  }

  resetLocalPassword(remoteAddress: string | undefined, code: string, newPassword: string): {
    ok: boolean; error?: string; username?: string;
  } {
    const storageError = this.storageError();
    if (storageError) return { ok: false, error: storageError };
    const isLoopback = remoteAddress === '::1' || remoteAddress === '127.0.0.1' || remoteAddress === '::ffff:127.0.0.1';
    if (this.config.isProd || !isLoopback) {
      return { ok: false, error: 'La recuperación solo está disponible desde este equipo en modo local.' };
    }
    if (this.isEnvConfigured()) {
      return { ok: false, error: 'Las credenciales están definidas en variables de entorno. Actualízalas en el archivo .env.' };
    }
    if (newPassword.length < 8 || newPassword.length > 128) {
      return { ok: false, error: 'La nueva contraseña debe tener entre 8 y 128 caracteres.' };
    }
    const recovery = this.recovery;
    if (!recovery?.codeHash || !recovery.expiresAt || recovery.expiresAt < Date.now() || (recovery.attempts || 0) >= 5) {
      this.recovery = null;
      this.persist('admin_recovery', null);
      return { ok: false, error: 'El código expiró o fue bloqueado. Genera uno nuevo.' };
    }
    const providedHash = crypto.createHash('sha256').update(code).digest();
    const expectedHash = Buffer.from(recovery.codeHash, 'hex');
    if (providedHash.length !== expectedHash.length || !crypto.timingSafeEqual(providedHash, expectedHash)) {
      recovery.attempts = (recovery.attempts || 0) + 1;
      this.recovery = recovery;
      this.persist('admin_recovery', recovery);
      return { ok: false, error: 'El código de recuperación no es válido.' };
    }
    const stored = this.readLocalAuth();
    if (!stored) return { ok: false, error: 'No hay una cuenta local configurada para recuperar.' };
    const next: StoredAdminAuth = {
      username: stored.username,
      passwordHash: hashPassword(newPassword),
      createdAt: new Date().toISOString(),
    };
    this.localAuth = next;
    this.persist('admin_auth', next);
    this.recovery = null;
    this.persist('admin_recovery', null);
    return { ok: true, username: stored.username };
  }

  private readTesoreriaUsers(): Record<string, TesoreriaUserRecord> {
    return this.tesoreriaUsers;
  }

  private writeTesoreriaUsers(members: Record<string, TesoreriaUserRecord>): void {
    this.tesoreriaUsers = members;
    this.persist('tesoreria_users', { members });
  }

  listTesoreriaUsers(): Array<{ role: string; displayName: string; enabled: boolean; hasPassword: boolean; updatedAt: string }> {
    const members = this.readTesoreriaUsers();
    return Object.values(members).map((m) => ({
      role: m.role,
      displayName: m.displayName || m.role,
      enabled: Boolean(m.enabled),
      hasPassword: Boolean(m.passwordHash),
      updatedAt: m.updatedAt || '',
    }));
  }

  upsertTesoreriaUser(input: { role: string; displayName?: string; password?: string; enabled?: boolean }): { ok: boolean; error?: string } {
    const error = this.storageError();
    if (error) return { ok: false, error };
    const role = String(input.role || '').trim().slice(0, 80);
    if (!isSafeRole(role)) return { ok: false, error: 'Rol de miembro inválido.' };
    const members = this.readTesoreriaUsers();
    const prev = members[role];
    const password = typeof input.password === 'string' ? input.password : '';
    if (!prev?.passwordHash && !password) {
      return { ok: false, error: 'Debes asignar una contraseña inicial para el miembro.' };
    }
    if (password && (password.length < 6 || password.length > 128)) {
      return { ok: false, error: 'La contraseña del miembro debe tener entre 6 y 128 caracteres.' };
    }
    members[role] = {
      role,
      displayName: String(input.displayName || prev?.displayName || role).trim().slice(0, 120),
      passwordHash: password ? hashPassword(password) : prev.passwordHash,
      enabled: typeof input.enabled === 'boolean' ? input.enabled : (prev?.enabled ?? true),
      updatedAt: new Date().toISOString(),
    };
    this.writeTesoreriaUsers(members);
    return { ok: true };
  }

  verifyTesoreriaMember(role: string, password: string): { ok: boolean; error?: string; role?: string; displayName?: string } {
    const cleanRole = String(role || '').trim();
    if (!isSafeRole(cleanRole) || !password) return { ok: false, error: 'Selecciona un miembro e ingresa la contraseña.' };
    const members = this.readTesoreriaUsers();
    const member = members[cleanRole];
    if (!member || !member.enabled || !member.passwordHash) {
      return { ok: false, error: 'Este miembro no tiene acceso habilitado.' };
    }
    if (!verifyPassword(password, member.passwordHash)) {
      return { ok: false, error: 'Credenciales inválidas.' };
    }
    return { ok: true, role: member.role, displayName: member.displayName || member.role };
  }

  verifyCredentials(username: string, password: string): { ok: boolean; error?: string; username?: string } {
    const cleanUser = username.trim();
    if (!cleanUser || !password) {
      return { ok: false, error: 'Ingresa usuario y contraseña.' };
    }

    if (this.isEnvConfigured() && this.config.adminUsername && this.envPasswordHash) {
      if (cleanUser !== this.config.adminUsername) {
        return { ok: false, error: 'Credenciales inválidas.' };
      }
      if (!verifyPassword(password, this.envPasswordHash)) {
        return { ok: false, error: 'Credenciales inválidas.' };
      }
      return { ok: true, username: cleanUser };
    }

    const storageError = this.storageError();
    if (storageError) return { ok: false, error: storageError };

    const stored = this.readLocalAuth();
    if (!stored) {
      return { ok: false, error: 'Aún no se ha configurado el usuario administrador inicial.' };
    }
    if (cleanUser !== stored.username || !verifyPassword(password, stored.passwordHash)) {
      return { ok: false, error: 'Credenciales inválidas.' };
    }
    return { ok: true, username: stored.username };
  }

  async verifyCredentialsWithSheet(
    username: string,
    password: string,
    verifyInSheet?: (
      user: string,
      pass: string,
      verifyHashFn: (pw: string, hash: string) => boolean,
      hashFn: (pw: string) => string
    ) => Promise<'valid' | 'invalid' | 'not_found'>
  ): Promise<{ ok: boolean; error?: string; username?: string }> {
    const cleanUser = username.trim();
    if (!cleanUser || !password) {
      return { ok: false, error: 'Ingresa usuario y contraseña.' };
    }

    if (verifyInSheet) {
      try {
        const sheetOutcome = await verifyInSheet(cleanUser, password, verifyPassword, hashPassword);
        if (sheetOutcome === 'valid') {
          return { ok: true, username: cleanUser };
        }
        if (sheetOutcome === 'invalid') {
          // Allow env fallback only if env credentials match directly
          const envCheck = this.verifyCredentials(cleanUser, password);
          if (envCheck.ok) return envCheck;
          return { ok: false, error: 'Credenciales inválidas.' };
        }
      } catch {
        // Fall through to env/local auth if Google Sheets is temporarily unavailable
      }
    }

    return this.verifyCredentials(cleanUser, password);
  }

  issueSessionCookie(req: Request, res: Response, username: string, extra?: { kind?: 'admin' | 'tesoreria'; role?: string; name?: string }): string {
    const token = signSessionToken(username, this.config.sessionSecret, undefined, undefined, extra);
    const isHttps =
      req.secure || req.headers['x-forwarded-proto'] === 'https';

    const options: CookieOptions & { partitioned?: boolean } = {
      httpOnly: true,
      sameSite: isHttps ? 'none' : 'lax',
      secure: isHttps,
      ...(isHttps ? { partitioned: true } : {}),
      maxAge: SESSION_TTL_SECONDS * 1000,
      path: '/',
    };
    res.cookie(SESSION_COOKIE_NAME, token, options);
    return token;
  }

  clearSessionCookie(req: Request, res: Response): void {
    const isHttps =
      req.secure || req.headers['x-forwarded-proto'] === 'https';

    const options: CookieOptions & { partitioned?: boolean } = {
      httpOnly: true,
      sameSite: isHttps ? 'none' : 'lax',
      secure: isHttps,
      ...(isHttps ? { partitioned: true } : {}),
      path: '/',
    };
    res.clearCookie(SESSION_COOKIE_NAME, options);
  }

  requireAuth = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    const token = this.extractRequestToken(req);
    const payload = token ? verifySessionToken(token, this.config.sessionSecret) : null;
    if (!payload || !this.isUsableSession(payload)) {
      res.status(401).json({
        error: 'Sesión no válida o expirada. Inicia sesión para acceder al panel.',
      });
      return;
    }
    req.adminUser = payload.sub;
    req.auth = payload;
    next();
  };

  requireSameOriginOnWrite = (req: Request, res: Response, next: NextFunction): void => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      next();
      return;
    }
    const origin = req.headers.origin;
    const host = (req.headers['x-forwarded-host'] as string | undefined) || req.headers.host;
    if (origin && host) {
      try {
        const originUrl = new URL(origin);
        if (originUrl.host !== host && !this.config.appUrl.includes(originUrl.host)) {
          res.status(403).json({ error: 'Origen de solicitud no autorizado (protección CSRF).' });
          return;
        }
      } catch {
        res.status(403).json({ error: 'Encabezado Origin inválido.' });
        return;
      }
    }
    next();
  };
}
