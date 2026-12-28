import { EQUIPMENT, EXERCISE_TYPES, MUSCLES } from '@log/core';
import { figureArt } from '@log/design/figure';
import { describe, expect, it } from 'vitest';
import { commonExercises, exercises, figures } from '../src/index.ts';

const unique = (list: string[]) => new Set(list).size === list.length;

describe('built-in exercises', () => {
  it('have unique ids, slugs and names', () => {
    expect(unique(exercises.map((e) => e.id))).toBe(true);
    expect(unique(exercises.map((e) => e.slug!))).toBe(true);
    expect(unique(exercises.map((e) => e.name.toLowerCase()))).toBe(true);
  });
  // The same rules as public.exercises in replica/schema.sql.
  it.each(exercises.map((e) => [e.slug!, e] as const))('%s fits the server', (slug, e) => {
    expect(slug).toMatch(/^[a-z0-9-]{2,80}$/);
    expect(e.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(EXERCISE_TYPES).toContain(e.type);
    expect(EQUIPMENT).toContain(e.equipment);
    expect(MUSCLES).toEqual(expect.arrayContaining([e.primaryMuscle, ...e.secondaryMuscles]));
    expect(e.secondaryMuscles).not.toContain(e.primaryMuscle);
    expect(e.type === 'custom_metric').toBe(e.metric !== null);
    // Only dumbbells and kettlebells come in pairs.
    if (e.loadEntry === 'per_side') expect(e.equipment).toBe('dumbbell');
    if (e.barKind) expect(e.equipment).toBe('barbell');
  });
  it.each(exercises.map((e) => e.slug!))('%s has two drawable poses', (slug) => {
    const spec = figures[slug]!;
    for (const pose of [spec.start, spec.end]) expect(figureArt(spec, pose).near.join('')).not.toMatch(/NaN|undefined/);
  });
  it('offers 12 basics before the first workout', () => expect(commonExercises).toHaveLength(12));
});
