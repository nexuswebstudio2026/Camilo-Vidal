import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { applyThemeClass, getThemeForHour, type AutoThemeMode } from '../lib/theme';

type ThemeMode = AutoThemeMode;

interface ThemeContextValue {
  mode: ThemeMode;
  isManual: boolean;
  toggleMode: () => void;
  resetToAuto: () => void;
}

const STORAGE_KEY = 'camilo-theme-mode';

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readStoredMode(): ThemeMode | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

/**
 * Tema global del sitio. Por defecto sigue la franja horaria local, pero el
 * botón global permite fijar manualmente día o noche; la preferencia se
 * conserva en localStorage y se aplica también en el panel administrativo.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [manualMode, setManualMode] = useState<ThemeMode | null>(() => readStoredMode());
  const [autoMode, setAutoMode] = useState<ThemeMode>(() => getThemeForHour(new Date().getHours()));
  const mode = manualMode ?? autoMode;

  useEffect(() => {
    applyThemeClass(mode);
  }, [mode]);

  useEffect(() => {
    if (manualMode) return;
    const sync = () => setAutoMode(getThemeForHour(new Date().getHours()));
    sync();
    const timer = window.setInterval(sync, 60_000);
    return () => window.clearInterval(timer);
  }, [manualMode]);

  const toggleMode = useCallback(() => {
    setManualMode((current) => {
      const next: ThemeMode = (current ?? getThemeForHour(new Date().getHours())) === 'light' ? 'dark' : 'light';
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Modo incógnito o almacenamiento bloqueado: el cambio sigue aplicado en la sesión.
      }
      return next;
    });
  }, []);

  const resetToAuto = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Sin almacenamiento disponible: se restaura el modo automático igualmente.
    }
    setManualMode(null);
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({ mode, isManual: manualMode !== null, toggleMode, resetToAuto }),
    [mode, manualMode, toggleMode, resetToAuto],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme debe usarse dentro de ThemeProvider.');
  return ctx;
}
