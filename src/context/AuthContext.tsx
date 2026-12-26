import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { AuthSessionState } from '../../shared/types';

const FALLBACK_TOKEN_KEY = 'acv_session_fallback';

interface LoginResponse extends AuthSessionState {
  sessionToken?: string;
  error?: string;
}

interface AuthContextValue {
  session: AuthSessionState;
  loading: boolean;
  refreshSession: () => Promise<AuthSessionState>;
  login: (username: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  loginTesoreria: (role: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  setupInitialAdmin: (username: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  authFetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
}

const DEFAULT_SESSION: AuthSessionState = {
  authenticated: false,
  username: null,
  needsInitialSetup: false,
  envConfigured: false,
};

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredFallbackToken(): string | null {
  try {
    const local = window.localStorage.getItem(FALLBACK_TOKEN_KEY);
    if (local) return local;
    // Migrate older sessionStorage token if present.
    const legacy = window.sessionStorage.getItem(FALLBACK_TOKEN_KEY);
    if (legacy) {
      window.localStorage.setItem(FALLBACK_TOKEN_KEY, legacy);
      window.sessionStorage.removeItem(FALLBACK_TOKEN_KEY);
      return legacy;
    }
    return null;
  } catch {
    return null;
  }
}

function writeStoredFallbackToken(token: string | null): void {
  try {
    if (token) {
      window.localStorage.setItem(FALLBACK_TOKEN_KEY, token);
    } else {
      window.localStorage.removeItem(FALLBACK_TOKEN_KEY);
      window.sessionStorage.removeItem(FALLBACK_TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors in restricted contexts; in-memory ref still holds the token
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AuthSessionState>(DEFAULT_SESSION);
  const [loading, setLoading] = useState(true);
  const fallbackTokenRef = useRef<string | null>(
    typeof window !== 'undefined' ? readStoredFallbackToken() : null
  );

  const setFallbackToken = useCallback((token: string | null) => {
    fallbackTokenRef.current = token;
    if (typeof window !== 'undefined') {
      writeStoredFallbackToken(token);
    }
  }, []);

  const authFetch = useCallback(
    async (input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> => {
      const headers = new Headers(init.headers);
      const token = fallbackTokenRef.current;
      if (token && !headers.has('Authorization')) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      const res = await fetch(input, {
        ...init,
        headers,
        credentials: 'include',
      });
      if (res.status === 401) {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
        const isSessionCheck = url.includes('/api/auth/session');
        if (!isSessionCheck) {
          // Confirm it's a real session expiry before forcing logout.
          try {
            const probe = await fetch('/api/auth/session', {
              headers: token ? { Authorization: `Bearer ${token}` } : undefined,
              credentials: 'include',
            });
            if (probe.ok) {
              const probeData = (await probe.json()) as AuthSessionState;
              if (probeData.authenticated) {
                return res; // spurious 401; keep session
              }
            } else if (probe.status !== 401 && probe.status !== 403) {
              return res; // transient server error; don't logout
            }
          } catch {
            return res; // network error; don't logout
          }
        }
        setFallbackToken(null);
        setSession((prev) => ({
          ...prev,
          authenticated: false,
          username: null,
        }));
      }
      return res;
    },
    [setFallbackToken]
  );

  const verifyCookieOrStoreFallback = useCallback(
    async (sessionToken?: string) => {
      // Persist the session token as a fallback so refresh/new tab keeps the session
      // even when the HttpOnly cookie is unavailable. It is cleared only on logout/401.
      if (sessionToken) {
        setFallbackToken(sessionToken);
      }
      try {
        const probe = await fetch('/api/auth/session', { credentials: 'include' });
        if (probe.ok) {
          const probeData = (await probe.json()) as AuthSessionState;
          if (probeData.authenticated) {
            return;
          }
        }
      } catch {
        // Cookie probe failed; fallback token is already stored.
      }
    },
    [setFallbackToken]
  );

  const refreshSession = useCallback(async (): Promise<AuthSessionState> => {
    try {
      const headers = new Headers();
      const token = fallbackTokenRef.current;
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      const res = await fetch('/api/auth/session', {
        headers,
        credentials: 'include',
      });
      if (res.ok) {
        const data = (await res.json()) as AuthSessionState;
        if (!data.authenticated) {
          setFallbackToken(null);
        }
        setSession(data);
        return data;
      }
      // Only clear session on explicit auth rejection. Transient server errors
      // should not log the user out.
      if (res.status === 401 || res.status === 403) {
        const unauth: AuthSessionState = { ...DEFAULT_SESSION };
        setFallbackToken(null);
        setSession(unauth);
        return unauth;
      }
      if (token) {
        let fallback: AuthSessionState = { ...DEFAULT_SESSION, authenticated: true, username: null };
        setSession((prev) => {
          fallback = prev.authenticated ? prev : { ...prev, authenticated: true };
          return fallback;
        });
        return fallback;
      }
      const unauth: AuthSessionState = { ...DEFAULT_SESSION };
      setSession(unauth);
      return unauth;
    } catch {
      // Network glitch: keep existing token/session instead of forcing logout.
      const token = fallbackTokenRef.current;
      if (token) {
        let fallback: AuthSessionState = { ...DEFAULT_SESSION, authenticated: true, username: null };
        setSession((prev) => {
          fallback = prev.authenticated ? prev : { ...prev, authenticated: true };
          return fallback;
        });
        return fallback;
      }
      const unauth: AuthSessionState = { ...DEFAULT_SESSION };
      setSession(unauth);
      return unauth;
    } finally {
      setLoading(false);
    }
  }, [setFallbackToken]);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const login = useCallback(
    async (username: string, password: string) => {
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ username, password }),
        });
        const data = (await res.json()) as LoginResponse;
        if (!res.ok) {
          return { ok: false, error: data.error || 'No se pudo iniciar sesión.' };
        }
        await verifyCookieOrStoreFallback(data.sessionToken);
        setSession({
          authenticated: true,
          username: data.username,
          needsInitialSetup: Boolean(data.needsInitialSetup),
          envConfigured: Boolean(data.envConfigured),
          kind: data.kind || 'admin',
          role: data.role ?? null,
          displayName: data.displayName ?? null,
          permissions: data.permissions ?? null,
        });
        setLoading(false);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Error de conexión al intentar iniciar sesión.' };
      }
    },
    [verifyCookieOrStoreFallback]
  );

  const loginTesoreria = useCallback(
    async (role: string, password: string) => {
      try {
        const res = await fetch('/api/auth/login-tesoreria', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ role, password }),
        });
        const data = (await res.json()) as LoginResponse;
        if (!res.ok) {
          return { ok: false, error: data.error || 'No se pudo iniciar sesión.' };
        }
        await verifyCookieOrStoreFallback(data.sessionToken);
        setSession({
          authenticated: true,
          username: data.username,
          needsInitialSetup: Boolean(data.needsInitialSetup),
          envConfigured: Boolean(data.envConfigured),
          kind: data.kind || 'tesoreria',
          role: data.role ?? null,
          displayName: data.displayName ?? null,
          permissions: data.permissions ?? null,
        });
        setLoading(false);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Error de conexión al intentar iniciar sesión.' };
      }
    },
    [verifyCookieOrStoreFallback]
  );

  const setupInitialAdmin = useCallback(
    async (username: string, password: string) => {
      try {
        const res = await fetch('/api/auth/setup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ username, password }),
        });
        const data = (await res.json()) as LoginResponse;
        if (!res.ok) {
          return { ok: false, error: data.error || 'No se pudo registrar el acceso inicial.' };
        }
        await verifyCookieOrStoreFallback(data.sessionToken);
        setSession({
          authenticated: true,
          username: data.username,
          needsInitialSetup: false,
          envConfigured: Boolean(data.envConfigured),
        });
        setLoading(false);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Error de conexión configurando el acceso inicial.' };
      }
    },
    [verifyCookieOrStoreFallback]
  );

  const logout = useCallback(async () => {
    try {
      await authFetch('/api/auth/logout', { method: 'POST' });
    } finally {
      setFallbackToken(null);
      setSession((prev) => ({
        ...prev,
        authenticated: false,
        username: null,
      }));
    }
  }, [authFetch, setFallbackToken]);

  return (
    <AuthContext.Provider
      value={{
        session,
        loading,
        refreshSession,
        login,
        loginTesoreria,
        setupInitialAdmin,
        logout,
        authFetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider.');
  return ctx;
}
