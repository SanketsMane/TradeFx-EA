import { useEffect, useState } from 'react';

/**
 * The three one-hour ICT windows, Monday to Friday, in New York time.
 */
export const KILLZONES = [
  { name: 'London', hour: 3 },
  { name: 'New York morning', hour: 10 },
  { name: 'New York afternoon', hour: 14 },
] as const;

const HOUR = 3_600_000;

const newYork = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  hourCycle: 'h23',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
});

/** The instant's wall-clock time in New York, as if it were a UTC timestamp. */
export function newYorkWallClock(ms: number): number {
  const p: Record<string, number> = {};
  for (const part of newYork.formatToParts(ms)) p[part.type] = Number(part.value);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
}

/** New York wall-clock time back to a real instant, daylight saving included. */
function fromNewYork(wall: number): number {
  const offset = (ms: number) => newYorkWallClock(ms) - Math.floor(ms / 1000) * 1000;
  return wall - offset(wall - offset(wall));
}

/** Start of a window today, for showing it in the visitor's own time zone. */
export function killzoneStart(now: number, hour: number): number {
  const wall = newYorkWallClock(now);
  return fromNewYork(wall - (wall % (24 * HOUR)) + hour * HOUR);
}

/**
 * The current time, null until mounted. The pages are prerendered, so a time
 * read during the first render would never match the HTML that was served.
 */
export function useNow(): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);
  return now;
}
