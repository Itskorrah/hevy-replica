import { describe, expect, it } from 'vitest';
import { ageOn, addDays, localDateIn, localDateOf, restDays, weekStart, weekStreak } from '../src/calendar.ts';

const MON = 1;
const SUN = 0;
// 2026-12-29 is a Tuesday.
const today = '2026-12-29';

describe('weeks', () => {
  it('start on the chosen day', () => {
    expect(weekStart(today, MON)).toBe('2026-12-28');
    expect(weekStart(today, SUN)).toBe('2026-12-27');
    expect(weekStart('2026-12-28', MON)).toBe('2026-12-28');
  });
  it('adds days across months and years without time zones getting involved', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  });
  it('reads the local date of a moment', () => expect(localDateOf(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05'));
});

describe('weekly streak (behaviour rules, section 11)', () => {
  it('counts consecutive weeks with at least one workout', () => {
    expect(weekStreak(['2026-12-29', '2026-12-22', '2026-12-14', '2026-12-15'], today, MON)).toBe(3);
  });
  it('is not broken while this week is still running', () => expect(weekStreak(['2026-12-22', '2026-12-15'], today, MON)).toBe(2));
  it('ends after a whole week missed', () => expect(weekStreak(['2026-12-15', '2026-12-08'], today, MON)).toBe(0));
  it('comes back when the missed week is backdated', () => {
    const before = ['2026-12-29', '2026-12-15'];
    expect(weekStreak(before, today, MON)).toBe(1);
    expect(weekStreak([...before, '2026-12-23'], today, MON)).toBe(3);
  });
  it('depends on the first weekday', () => {
    // Sunday 27 December is in last week for a Monday start and in this week for a Sunday start.
    expect(weekStreak(['2026-12-27'], today, MON)).toBe(1);
    expect(weekStreak(['2026-12-27', '2026-12-20'], today, SUN)).toBe(2);
  });
  it('ignores future dates', () => expect(weekStreak(['2027-01-06'], today, MON)).toBe(0));
  it('is zero with no history', () => expect(weekStreak([], today, MON)).toBe(0));
});

describe('rest days', () => {
  it('counts days since the last workout', () => expect(restDays(['2026-12-20', '2026-12-26'], today)).toBe(3));
  it('is zero on a training day', () => expect(restDays([today], today)).toBe(0));
  it('is unknown with no history', () => expect(restDays([], today)).toBeNull());
});

describe('ageOn', () => {
  it('turns on the birthday, not a day before', () => {
    expect([ageOn('2010-12-30', '2026-12-29'), ageOn('2010-12-29', '2026-12-29'), ageOn('2010-01-01', '2026-12-29')]).toEqual([15, 16, 16]);
  });
  it('handles 29 February', () => {
    expect([ageOn('2008-02-29', '2024-02-28'), ageOn('2008-02-29', '2024-02-29'), ageOn('2008-02-29', '2025-02-28'), ageOn('2008-02-29', '2025-03-01')]).toEqual([15, 16, 16, 17]);
  });
});

describe('the day of a workout', () => {
  it('is the one it was where the person trained', () => {
    const late = Date.parse('2026-12-29T23:30:00Z');
    expect(localDateIn(late, 'UTC')).toBe('2026-12-29');
    expect(localDateIn(late, 'Asia/Tokyo')).toBe('2026-12-30');
    expect(localDateIn(late, 'America/New_York')).toBe('2026-12-29');
    expect(localDateIn(late, 'Not/AZone')).toBe(localDateOf(new Date(late)));
  });
});
