import { commonExercises } from '@log/content';
import { closest, search, type Exercise, type Searchable } from '@log/core';
import { exerciseUses, library } from './data';
import { t } from './i18n';
import { resource } from './live';

export const muscleName = (m: Exercise['primaryMuscle']) => t(`muscle.${m}`);
export const equipmentName = (e: Exercise['equipment']) => t(`equipment.${e}`);

const RECENT = 12;

const searchable = resource((): Searchable<Exercise>[] => {
  const uses = exerciseUses.get();
  return library.get().list.map((e) => ({
    item: e, name: e.name, aliases: e.aliases, uses: uses.get(e.id)?.times,
    words: [muscleName(e.primaryMuscle), ...e.secondaryMuscles.map(muscleName), equipmentName(e.equipment)],
  }));
});
exerciseUses.subscribe(searchable.refresh);
library.subscribe(searchable.refresh);

export const findExercises = (query: string): Exercise[] => search(searchable.get(), query);

/** For when nothing was found. */
export const nearExercises = (query: string): Exercise[] => closest(searchable.get(), query, 5);

/** What someone most likely wants: their latest exercises, or the basics before the first workout. */
export function likelyExercises(): { recent: boolean; list: Exercise[] } {
  const uses = exerciseUses.get();
  const { list, byId } = library.get();
  if (uses.size) {
    const done = list.filter((e) => uses.has(e.id)).sort((a, b) => (uses.get(b.id)?.lastAt ?? 0) - (uses.get(a.id)?.lastAt ?? 0));
    if (done.length) return { recent: true, list: done.slice(0, RECENT) };
  }
  return { recent: false, list: commonExercises.flatMap((id) => byId.get(id) ?? []) };
}
