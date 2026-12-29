import { groupSets, muscleSets, MUSCLE_GROUPS, type MuscleExercise } from '@log/core';
import { t } from './i18n';

/** A name for a workout nobody named: what it trained, or else the time of day. A routine has no time: `hour` is null. */
export function suggestTitle(exercises: MuscleExercise[], hour: number | null): string {
  const groups = groupSets(muscleSets(exercises, { countWarmups: false }));
  const trained = MUSCLE_GROUPS.filter((g) => groups[g] > 0).sort((a, b) => groups[b] - groups[a]);
  const top = trained[0] && groups[trained[0]];
  if (top) {
    // Helpers such as the triceps in a bench press do not name the workout.
    const main = trained.filter((g) => groups[g] > top * 0.5);
    if (main.length >= 4) return t('title.full');
    const names = main.slice(0, 2).map((g) => t(`group.${g}`));
    const [first, second] = names;
    return second ? t('title.two', { a: first ?? '', b: second.toLocaleLowerCase() }) : (first ?? '');
  }
  if (hour === null) return t('routine.default');
  return t(hour < 5 ? 'title.night' : hour < 12 ? 'title.morning' : hour < 18 ? 'title.afternoon' : 'title.evening');
}
