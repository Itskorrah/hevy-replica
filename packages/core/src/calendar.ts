/** Days are YYYY-MM-DD strings: the day it was where the person trained. No time zones in here. */
const DAY = 86_400_000;
const toDay = (date: string) => Date.parse(`${date}T00:00:00Z`) / DAY;
const fromDay = (day: number) => new Date(day * DAY).toISOString().slice(0, 10);
/** 0 is Sunday. Day 0 of 1970 was a Thursday. */
const weekday = (day: number) => (((day + 4) % 7) + 7) % 7;

export function localDateOf(moment: Date): string {
  const two = (n: number) => String(n).padStart(2, '0');
  return `${moment.getFullYear()}-${two(moment.getMonth() + 1)}-${two(moment.getDate())}`;
}

/** The day it was in a time zone. A zone this phone does not know counts as its own. */
export function localDateIn(at: number, timeZone: string): string {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(at);
    const of = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
    return `${of('year')}-${of('month')}-${of('day')}`;
  } catch {
    return localDateOf(new Date(at));
  }
}

export const addDays = (date: string, days: number): string => fromDay(toDay(date) + days);
export const daysBetween = (from: string, to: string): number => toDay(to) - toDay(from);
export const weekdayOf = (date: string): number => weekday(toDay(date));

const startDay = (day: number, firstWeekday: number) => day - ((weekday(day) - firstWeekday + 7) % 7);
export const weekStart = (date: string, firstWeekday: number): string => fromDay(startDay(toDay(date), firstWeekday));

/**
 * Consecutive weeks with at least one workout. A week that is still running does not break the streak.
 * Backdating a workout into a missed week restores it.
 */
export function weekStreak(dates: string[], today: string, firstWeekday: number): number {
  const now = toDay(today);
  const weeks = new Set(dates.map(toDay).filter((d) => d <= now).map((d) => startDay(d, firstWeekday)));
  let week = startDay(now, firstWeekday);
  if (!weeks.has(week)) week -= 7;
  let n = 0;
  for (; weeks.has(week); week -= 7) n += 1;
  return n;
}

/** Days since the last workout, or null if there has been none. */
export function restDays(dates: string[], today: string): number | null {
  const past = dates.map(toDay).filter((d) => d <= toDay(today));
  return past.length ? toDay(today) - Math.max(...past) : null;
}

/** Whole years on a day. Someone born on 29 February has their birthday on 1 March in other years. */
export const ageOn = (birthDate: string, date: string): number =>
  Number(date.slice(0, 4)) - Number(birthDate.slice(0, 4)) - (date.slice(5) < birthDate.slice(5) ? 1 : 0);
