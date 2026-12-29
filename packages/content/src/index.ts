import { sketched } from './exercises.ts';
import { figures as drawn } from './figures.ts';

export { commonExercises, CONTENT_VERSION, exercises, howTo } from './exercises.ts';
export type { How } from './how.ts';
/** Two poses for every exercise, by slug. The first sixty are drawn by hand. */
export const figures = { ...sketched, ...drawn };
