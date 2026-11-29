import { useEffect, useState } from 'react';

export type AutoThemeMode = 'light' | 'dark';

/** La franja diurna empieza a las 06:00 y termina a las 17:59 (hora local). */
export const DAY_START_HOUR = 6;
/** La franja nocturna empieza a las 18:00 y termina a las 05:59 (hora local). */
export const NIGHT_START_HOUR = 18;

export function isDaytimeHour(hour: number): boolean {
  const normalized = ((Math.floor(hour) % 24) + 24) % 24;
  return normalized >= DAY_START_HOUR && normalized < NIGHT_START_HOUR;
}

export function getThemeForHour(hour: number): AutoThemeMode {
  return isDaytimeHour(hour) ? 'light' : 'dark';
}

export function applyThemeClass(mode: AutoThemeMode): void {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', mode === 'dark');
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) {
    meta.content = mode === 'dark' ? '#140b09' : '#fff6f4';
  }
}

export function useAutoTheme(): AutoThemeMode {
  const [mode, setMode] = useState<AutoThemeMode>(() => getThemeForHour(new Date().getHours()));

  useEffect(() => {
    const sync = () => {
      const next = getThemeForHour(new Date().getHours());
      setMode(next);
      applyThemeClass(next);
    };

    sync();
    const timer = window.setInterval(sync, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  return mode;
}
