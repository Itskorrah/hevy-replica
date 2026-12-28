import type { RegionDefaults } from '../db/settings';

export interface Region {
  measurementSystem: 'metric' | 'us' | 'uk' | null;
  /** 1 is Sunday, as the system reports it. */
  firstWeekday: number | null;
}

/** First units and first weekday, from the phone's region. Changed later in settings. */
export function regionDefaults({ measurementSystem, firstWeekday }: Region): RegionDefaults {
  const us = measurementSystem === 'us';
  return {
    weightUnit: us ? 'lb' : 'kg',
    // Gyms in the United Kingdom weigh in kilograms and run in miles.
    distanceUnit: us || measurementSystem === 'uk' ? 'mi' : 'km',
    bodyUnit: us ? 'in' : 'cm',
    firstWeekday: firstWeekday === null ? 1 : firstWeekday - 1,
  };
}
