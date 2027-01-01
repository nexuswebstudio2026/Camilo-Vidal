import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

/** Botón flotante disponible en todo el sitio, incluido el panel privado. */
export function ThemeToggle() {
  const { mode, isManual, toggleMode, resetToAuto } = useTheme();
  const isDark = mode === 'dark';

  return (
    <div className="theme-toggle fixed right-5 bottom-5 z-50 flex items-center gap-2">
      {isManual && (
        <button
          type="button"
          onClick={resetToAuto}
          title="Volver al modo automático por hora"
          className="rounded-full border hairline bg-[var(--bg-surface)] px-3 py-2.5 text-[0.68rem] font-semibold uppercase tracking-[0.1em] text-[var(--text-muted)] shadow-[var(--shadow-soft)] hover:text-[var(--text-ink)]"
        >
          Auto
        </button>
      )}
      <button
        type="button"
        onClick={toggleMode}
        aria-pressed={isDark}
        aria-label={isDark ? 'Activar modo día' : 'Activar modo noche'}
        title={isDark ? 'Activar modo día' : 'Activar modo noche'}
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border hairline bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--text-ink)] shadow-[var(--shadow-soft)] hover:bg-[var(--bg-elevated)]"
      >
        {isDark ? <Sun className="size-4" aria-hidden="true" /> : <Moon className="size-4" aria-hidden="true" />}
        <span className="hidden sm:inline">{isDark ? 'Modo día' : 'Modo noche'}</span>
      </button>
    </div>
  );
}
