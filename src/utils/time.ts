/**
 * Time helpers. The API speaks UTC, but customers think in Indian time, so
 * everything shown on screen is in IST no matter what timezone the phone is set to.
 *
 * India has no daylight saving, so IST is always UTC+05:30. We shift the instant
 * by that offset and read the getUTC* fields, which avoids relying on the
 * device's timezone or on Intl timezone support in the JS engine.
 */

const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** A Date whose getUTC* fields read as IST wall-clock time. */
function istClock(input: Date | string | number): Date {
  return new Date(new Date(input).getTime() + IST_OFFSET_MS);
}

const pad = (n: number) => String(n).padStart(2, '0');

/** IST calendar date as YYYY-MM-DD (the format getSlots expects). */
export function istDateKey(input: Date | string | number): string {
  const d = istClock(input);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/** "9:00 AM" */
export function formatTime(input: Date | string | number): string {
  const d = istClock(input);
  const h = d.getUTCHours();
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${pad(d.getUTCMinutes())} ${h < 12 ? 'AM' : 'PM'}`;
}

/** "9:00 AM – 10:00 AM" */
export function formatTimeRange(startsAt: string, durationMinutes: number): string {
  const end = new Date(startsAt).getTime() + durationMinutes * 60 * 1000;
  return `${formatTime(startsAt)} – ${formatTime(end)}`;
}

/** "Thu, 3 Dec" */
export function formatShortDate(input: Date | string | number): string {
  const d = istClock(input);
  return `${WEEKDAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

/** "Thursday, 3 Dec 2026" */
export function formatLongDate(input: Date | string | number): string {
  const d = istClock(input);
  return `${WEEKDAYS_LONG[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export type DayOption = {
  /** YYYY-MM-DD in IST */
  date: string;
  /** "Today", "Tomorrow" or "Sat" */
  label: string;
  /** "5 Dec" */
  dayOfMonth: string;
};

/** Today plus the next days, as IST calendar dates. */
export function upcomingDays(now: Date = new Date(), count = 7): DayOption[] {
  // Midnight UTC on today's IST date; adding whole days to it never crosses a timezone edge.
  const [y, m, d] = istDateKey(now).split('-').map(Number);
  const start = Date.UTC(y, m - 1, d);

  return Array.from({ length: count }, (_, i) => {
    const day = new Date(start + i * DAY_MS);
    const date = `${day.getUTCFullYear()}-${pad(day.getUTCMonth() + 1)}-${pad(day.getUTCDate())}`;
    const label = i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : WEEKDAYS[day.getUTCDay()];
    return { date, label, dayOfMonth: `${day.getUTCDate()} ${MONTHS[day.getUTCMonth()]}` };
  });
}

/** True once the slot's start time has been reached. */
export function hasStarted(startsAt: string, now: number = Date.now()): boolean {
  return new Date(startsAt).getTime() <= now;
}

/** True if two visits share any time. Back-to-back visits (one ends as the next starts) don't overlap. */
export function visitsOverlap(
  aStartsAt: string,
  aMinutes: number,
  bStartsAt: string,
  bMinutes: number,
): boolean {
  const aStart = new Date(aStartsAt).getTime();
  const bStart = new Date(bStartsAt).getTime();
  return aStart < bStart + bMinutes * 60 * 1000 && bStart < aStart + aMinutes * 60 * 1000;
}

/** Cancellation cut-off used by the API: no later than 2 hours before the visit. */
export const CANCEL_CUTOFF_MS = 2 * 60 * 60 * 1000;

export function canStillCancel(startsAt: string, now: number = Date.now()): boolean {
  return new Date(startsAt).getTime() - now >= CANCEL_CUTOFF_MS;
}
