import { useEffect, useState } from 'react';

const MADRID_TIMEZONE = 'Europe/Madrid';

interface DateTimeParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

const madridPartsFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: MADRID_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

function getMadridParts(date: Date): DateTimeParts {
  const parts = madridPartsFormatter.formatToParts(date);
  const map: Record<string, number> = {};

  for (const part of parts) {
    if (part.type !== 'literal') {
      map[part.type] = Number.parseInt(part.value, 10);
    }
  }

  return {
    year: map.year ?? 0,
    month: map.month ?? 1,
    day: map.day ?? 1,
    hour: map.hour ?? 0,
    minute: map.minute ?? 0,
    second: map.second ?? 0,
  };
}

/**
 * Returns the exact UTC timestamp (ms) of the next 00:00:00 in Europe/Madrid,
 * accurately accounting for CET (UTC+1) and CEST (UTC+2) transitions.
 */
function getNextMadridMidnightUtcMs(now: Date): number {
  const current = getMadridParts(now);

  // Calendar date for tomorrow in Madrid
  const tomorrowCal = new Date(Date.UTC(current.year, current.month - 1, current.day + 1));
  const targetYear = tomorrowCal.getUTCFullYear();
  const targetMonth = tomorrowCal.getUTCMonth() + 1;
  const targetDay = tomorrowCal.getUTCDate();

  // Initial UTC guess for targetYear-targetMonth-targetDay 00:00:00
  const utcGuess = Date.UTC(targetYear, targetMonth - 1, targetDay, 0, 0, 0);

  // Check what wall-clock time utcGuess corresponds to in Europe/Madrid
  const guessMadrid = getMadridParts(new Date(utcGuess));
  const guessMadridAsUtc = Date.UTC(
    guessMadrid.year,
    guessMadrid.month - 1,
    guessMadrid.day,
    guessMadrid.hour,
    guessMadrid.minute,
    guessMadrid.second,
  );

  // Offset at target midnight (e.g., +3600000 for CET, +7200000 for CEST)
  const offsetMs = guessMadridAsUtc - utcGuess;
  const refinedUtc = utcGuess - offsetMs;

  // One more pass to guarantee exactness around DST boundaries
  const checkMadrid = getMadridParts(new Date(refinedUtc));
  const checkMadridAsUtc = Date.UTC(
    checkMadrid.year,
    checkMadrid.month - 1,
    checkMadrid.day,
    checkMadrid.hour,
    checkMadrid.minute,
    checkMadrid.second,
  );

  return refinedUtc - (checkMadridAsUtc - utcGuess);
}

export interface MadridCountdown {
  hours: number;
  minutes: number;
  seconds: number;
  formatted: string;
}

function computeCountdown(now: Date): MadridCountdown {
  const targetMs = getNextMadridMidnightUtcMs(now);
  const diffSeconds = Math.max(0, Math.floor((targetMs - now.getTime()) / 1000));

  const hours = Math.floor(diffSeconds / 3600);
  const minutes = Math.floor((diffSeconds % 3600) / 60);
  const seconds = diffSeconds % 60;

  const pad = (n: number) => String(n).padStart(2, '0');

  return {
    hours,
    minutes,
    seconds,
    formatted: `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`,
  };
}

export function getMadridTodayDateString(now: Date = new Date()): string {
  const parts = getMadridParts(now);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}`;
}

export function formatSongDateLabel(dateStr: string, todayDateStr?: string): string {
  const today = todayDateStr ?? getMadridTodayDateString();
  if (dateStr === today) {
    return 'Hoy';
  }

  const [year, month, day] = dateStr.split('-').map(Number);
  if (!year || !month || !day) {
    return dateStr;
  }

  const dateObj = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(dateObj);
}

export function useMadridCountdown(): MadridCountdown {
  const [countdown, setCountdown] = useState<MadridCountdown>(() =>
    computeCountdown(new Date()),
  );

  useEffect(() => {
    const update = () => {
      setCountdown(computeCountdown(new Date()));
    };

    update();
    const intervalId = window.setInterval(update, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  return countdown;
}
