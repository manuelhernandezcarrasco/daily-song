function toUtcNoon(dateStr: string): Date | null {
  const [year, month, day] = dateStr.split('-').map(Number);
  return year && month && day ? new Date(Date.UTC(year, month - 1, day, 12)) : null;
}

const longDateFormatter = new Intl.DateTimeFormat('es-ES', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});

/** "2026-12-27" -> "domingo, 27 de diciembre" */
export function formatLongDate(dateStr: string): string {
  const date = toUtcNoon(dateStr);
  return date ? longDateFormatter.format(date) : dateStr;
}

export function getNextDate(dateStr: string): string {
  const date = toUtcNoon(dateStr);
  if (!date) {
    return dateStr;
  }
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

/** Stable small integer for a date, so each day keeps its own wrapping paper. */
export function getDateSeed(dateStr: string): number {
  return Number(dateStr.replace(/\D/g, '')) || 0;
}
