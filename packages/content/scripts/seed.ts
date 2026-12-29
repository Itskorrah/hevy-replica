/** Writes the built-in exercises as SQL for the server: pnpm --filter @log/content seed > supabase/seed.sql */
import { exercises, howTo } from '../src/index.ts';

const text = (v: string | null) => (v === null ? 'null' : `'${v.replaceAll("'", "''")}'`);
const rows = exercises.map((e) => `  (${[
  text(e.id), text(e.slug), text(e.name), text(e.type), text(e.equipment), text(e.primaryMuscle), text(`{${e.secondaryMuscles.join()}}`),
  e.bodyweightFactor, text(e.loadEntry), text(e.barKind), text(e.metric),
].join(', ')})`);
const list = (v: string[]) => `array[${v.map(text).join(', ')}]::text[]`;
const words = exercises.map((e) => `  (${text(e.id)}, 'en', ${text(e.name)}, ${list(e.aliases)}, ${list(howTo.get(e.id)!.steps)})`);
process.stdout.write(`-- Made by packages/content/scripts/seed.ts. Do not edit.
insert into public.exercises (id, slug, name, type, equipment, primary_muscle, secondary_muscles, bodyweight_factor, load_entry, bar_kind, custom_metric_name) values
${rows.join(',\n')}
on conflict (id) do update set slug = excluded.slug, name = excluded.name, type = excluded.type, equipment = excluded.equipment,
  primary_muscle = excluded.primary_muscle, secondary_muscles = excluded.secondary_muscles, bodyweight_factor = excluded.bodyweight_factor,
  load_entry = excluded.load_entry, bar_kind = excluded.bar_kind, custom_metric_name = excluded.custom_metric_name;
insert into public.exercise_translations (exercise_id, locale, name, aliases, instructions) values
${words.join(',\n')}
on conflict (exercise_id, locale) do update set name = excluded.name, aliases = excluded.aliases, instructions = excluded.instructions;
`);
