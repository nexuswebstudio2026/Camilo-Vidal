export interface ChristmasWindowSettings {
  enabled: boolean;
  /** Fecha de inicio en formato YYYY-MM-DD. */
  start: string;
  /** Fecha final en formato YYYY-MM-DD (inclusive). */
  end: string;
}

export const DEFAULT_CHRISTMAS_WINDOW: ChristmasWindowSettings = {
  enabled: true,
  start: '2026-11-25',
  end: '2027-01-06',
};

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function normalizeDate(value: string | undefined, fallback: string): string {
  return typeof value === 'string' && ISO_DATE.test(value) ? value : fallback;
}

/** Complete los campos ausentes con la ventana navideña por defecto. */
export function resolveChristmasWindow(
  value?: Partial<ChristmasWindowSettings> | null,
): ChristmasWindowSettings {
  return {
    enabled: typeof value?.enabled === 'boolean' ? value.enabled : DEFAULT_CHRISTMAS_WINDOW.enabled,
    start: normalizeDate(value?.start, DEFAULT_CHRISTMAS_WINDOW.start),
    end: normalizeDate(value?.end, DEFAULT_CHRISTMAS_WINDOW.end),
  };
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Determina si la animación navideña debe mostrarse.
 *
 * Cuando la fecha final es anterior a la inicial se interpreta como un
 * periodo anual que cruza el año (por ejemplo, 25 nov → 6 ene), de modo
 * que siga vigente cada temporada sin necesidad de cambiar el año.
 */
export function isChristmasWindowActive(
  value?: Partial<ChristmasWindowSettings> | null,
  now: Date = new Date(),
): boolean {
  const window = resolveChristmasWindow(value);
  if (!window.enabled) return false;

  const start = new Date(`${window.start}T00:00:00`);
  const end = new Date(`${window.end}T23:59:59`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return false;

  if (end < start) {
    const monthDay = `${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const startKey = window.start.slice(5);
    const endKey = window.end.slice(5);
    return startKey <= endKey
      ? monthDay >= startKey && monthDay <= endKey
      : monthDay >= startKey || monthDay <= endKey;
  }

  return now >= start && now <= end;
}
