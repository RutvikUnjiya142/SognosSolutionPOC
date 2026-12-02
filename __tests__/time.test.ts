import {
  canStillCancel,
  formatLongDate,
  formatShortDate,
  formatTime,
  formatTimeRange,
  hasStarted,
  istDateKey,
  upcomingDays,
  visitsOverlap,
} from '../src/utils/time';

describe('IST time helpers (tests run in America/New_York)', () => {
  it('runs in a non-IST timezone, so these tests prove device timezone is ignored', () => {
    expect(new Date('2026-12-03T03:30:00Z').getHours()).not.toBe(9);
  });

  it('shows UTC slot times as IST wall-clock time', () => {
    // 9 AM IST is 03:30 UTC
    expect(formatTime('2026-12-03T03:30:00.000Z')).toBe('9:00 AM');
    expect(formatTime('2026-12-03T06:30:00.000Z')).toBe('12:00 PM');
    expect(formatTime('2026-12-03T11:30:00.000Z')).toBe('5:00 PM');
    expect(formatTime('2026-12-02T18:30:00.000Z')).toBe('12:00 AM');
  });

  it('formats a time range from start and duration', () => {
    expect(formatTimeRange('2026-12-03T03:30:00.000Z', 180)).toBe('9:00 AM – 12:00 PM');
  });

  it('uses the IST calendar date, not the UTC one', () => {
    // 2 Dec 20:00 UTC is already 3 Dec 01:30 in India
    expect(istDateKey('2026-12-02T20:00:00.000Z')).toBe('2026-12-03');
    expect(formatShortDate('2026-12-02T20:00:00.000Z')).toBe('Thu, 3 Dec');
    expect(formatLongDate('2026-12-03T03:30:00.000Z')).toBe('Thursday, 3 Dec 2026');
  });

  it('matches the slot times the mock API generates', () => {
    // mockApi builds slots as `${date}T09:00:00+05:30`
    const startsAt = new Date('2026-12-05T09:00:00+05:30').toISOString();
    expect(formatTime(startsAt)).toBe('9:00 AM');
    expect(istDateKey(startsAt)).toBe('2026-12-05');
  });

  it('lists today and the next 6 days in IST', () => {
    // 2 Dec 20:00 UTC = 3 Dec 01:30 IST, so "Today" is 3 Dec
    const days = upcomingDays(new Date('2026-12-02T20:00:00.000Z'));
    expect(days).toHaveLength(7);
    expect(days[0]).toEqual({ date: '2026-12-03', label: 'Today', dayOfMonth: '3 Dec' });
    expect(days[1]).toEqual({ date: '2026-12-04', label: 'Tomorrow', dayOfMonth: '4 Dec' });
    expect(days[2].label).toBe('Sat');
    expect(days[6].date).toBe('2026-12-09');
  });

  it('crosses month and year boundaries', () => {
    const days = upcomingDays(new Date('2026-12-29T06:00:00.000Z'));
    expect(days.map(d => d.date)).toEqual([
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
      '2027-01-04',
    ]);
  });

  it('knows when a slot has started', () => {
    const now = Date.parse('2026-12-03T04:00:00.000Z');
    expect(hasStarted('2026-12-03T03:30:00.000Z', now)).toBe(true);
    expect(hasStarted('2026-12-03T04:00:00.000Z', now)).toBe(true);
    expect(hasStarted('2026-12-03T04:30:00.000Z', now)).toBe(false);
  });

  it('detects overlapping visits (e.g. a 3-hour cleaning from 1 PM)', () => {
    const onePm = new Date('2026-12-04T13:00:00+05:30').toISOString();
    const at = (hour: number) => new Date(`2026-12-04T${hour}:00:00+05:30`).toISOString();
    expect(visitsOverlap(at(13), 180, onePm, 180)).toBe(true); // same time
    expect(visitsOverlap(at(14), 180, onePm, 180)).toBe(true); // 2-5 PM overlaps 1-4 PM
    expect(visitsOverlap(at(15), 180, onePm, 180)).toBe(true); // 3-6 PM overlaps 1-4 PM
    expect(visitsOverlap(at(11), 180, onePm, 180)).toBe(true); // 11-2 PM overlaps 1-4 PM
    expect(visitsOverlap(at(10), 180, onePm, 180)).toBe(false); // 10-1 PM ends as it starts
    expect(visitsOverlap(at(16), 60, onePm, 180)).toBe(false); // 4-5 PM starts as it ends
  });

  it('allows cancelling only up to 2 hours before the visit', () => {
    const start = '2026-12-03T10:00:00.000Z';
    expect(canStillCancel(start, Date.parse('2026-12-03T08:00:00.000Z'))).toBe(true);
    expect(canStillCancel(start, Date.parse('2026-12-03T08:00:01.000Z'))).toBe(false);
  });
});
