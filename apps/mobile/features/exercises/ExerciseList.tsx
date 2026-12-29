import type { Equipment, Exercise, Muscle } from '@log/core';
import { EQUIPMENT, MUSCLES } from '@log/core';
import { Button, EmptyState, ExerciseRow, FilterButton, LetterIndex, ListRow, SearchField, Sheet, size, space, T, useTheme } from '@log/design';
import { FlashList, type FlashListRef } from '@shopify/flash-list';
import { useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { exerciseUses, figureOf, library } from '../../lib/data';
import { equipmentName, findExercises, likelyExercises, muscleName, nearExercises } from '../../lib/exercises';
import { t } from '../../lib/i18n';
import { useResource } from '../../lib/live';

type Item = { kind: 'title'; key: string; text: string } | { kind: 'exercise'; key: string; e: Exercise } | { kind: 'nothing'; key: string } | { kind: 'create'; key: string };
type Gear = Equipment | 'own';

interface Props {
  /** Ticked exercises. Leave out in the library, where a tap opens. */
  picked?: string[];
  onPress: (id: string) => void;
  onFigure?: (id: string) => void;
  /** Makes an exercise, with what was searched for as its name. */
  onCreate: (name: string) => void;
  bottom?: number;
}

const rows = (group: string, from: Exercise[]): Item[] => from.map((e) => ({ kind: 'exercise', key: `${group}-${e.id}`, e }));
const section = (key: string, text: string, from: Exercise[]): Item[] => (from.length ? [{ kind: 'title', key, text }, ...rows(key, from)] : []);
const letterOf = (e: Exercise) => {
  const first = e.name.trim().normalize('NFD').charAt(0).toUpperCase();
  return /[A-Z]/.test(first) ? first : '#';
};
const gearName = (g: Gear) => (g === 'own' ? t('picker.own') : equipmentName(g));

/** Search over the whole library, two filters, the likely ones on top and an alphabet to jump by. */
export function ExerciseList({ picked, onPress, onFigure, onCreate, bottom = 0 }: Props) {
  const { c } = useTheme();
  const [query, setQuery] = useState('');
  const [gear, setGear] = useState<Gear | null>(null);
  const [muscle, setMuscle] = useState<Muscle | null>(null);
  const [choosing, setChoosing] = useState<'gear' | 'muscle' | null>(null);
  const { list, byId } = useResource(library);
  const uses = useResource(exerciseUses);
  const scroll = useRef<FlashListRef<Item>>(null);

  const typed = query.trim();
  const choosable = !!picked;
  const items = useMemo((): Item[] => {
    const fits = (e: Exercise) => (gear === null || (gear === 'own' ? !!e.own : e.equipment === gear)) && (muscle === null || e.primaryMuscle === muscle || e.secondaryMuscles.includes(muscle));
    if (typed) {
      const found = findExercises(typed).filter(fits);
      if (found.length) return rows('found', found);
      const near = nearExercises(typed);
      return near.length ? [...section('near', t('picker.near', { query: typed }), near), { kind: 'create', key: 'create' }] : [{ kind: 'nothing', key: 'nothing' }];
    }
    const all = list.filter(fits);
    if (gear !== null || muscle !== null) {
      const deleted = gear === 'own' ? [...byId.values()].filter((e) => e.own && e.archivedAt !== null && fits(e)) : [];
      if (!all.length && !deleted.length) return [{ kind: 'nothing', key: 'nothing' }];
      const main = muscle === null ? all : all.filter((e) => e.primaryMuscle === muscle);
      return [
        ...(main.length === all.length ? rows('all', all) : [...section('main', t('exercise.main'), main), ...section('also', t('exercise.also'), all.filter((e) => !main.includes(e)))]),
        // Not to be chosen, but to be found again.
        ...(choosable ? [] : section('deleted', t('picker.deleted'), deleted)),
      ];
    }
    const likely = likelyExercises();
    return [...section('likely', t(likely.recent ? 'picker.recent' : 'picker.common'), likely.list), ...section('own', t('picker.own'), all.filter((e) => e.own)), ...section('all', t('picker.all'), all)];
    // The uses change what "recent" and the ranking are.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typed, gear, muscle, list, byId, uses, choosable]);

  // Where each letter starts, in the part that runs from A to Z.
  const letters = useMemo(() => {
    const at = new Map<string, number>();
    if (!typed) items.forEach((i, n) => { if (i.kind === 'exercise' && (i.key.startsWith('all-') || i.key.startsWith('main-')) && !at.has(letterOf(i.e))) at.set(letterOf(i.e), n); });
    return at;
  }, [items, typed]);

  const indexed = letters.size > 5;

  const clear = () => { setGear(null); setMuscle(null); };
  const nothing = typed ? (
    <EmptyState
      icon="search" title={t('picker.none', { query: typed })} detail={t(gear || muscle ? 'picker.noneFiltered' : 'picker.noneDetail')}
      action={gear || muscle ? { label: t('picker.clearFilters'), onPress: clear } : { label: t('picker.createNamed'), onPress: () => onCreate(typed) }}
      second={gear || muscle ? { label: t('picker.createNamed'), onPress: () => onCreate(typed) } : { label: t('picker.clear'), onPress: () => setQuery('') }}
    />
  ) : gear === 'own' && !muscle ? (
    <EmptyState icon="train" title={t('picker.noOwn')} detail={t('picker.noOwnDetail')} action={{ label: t('own.new'), onPress: () => onCreate('') }} second={{ label: t('picker.clearFilters'), onPress: clear }} />
  ) : (
    <EmptyState icon="search" title={t('picker.noMatch', { filters: [gear && gearName(gear), muscle && muscleName(muscle)].filter(Boolean).join(', ') })} action={{ label: t('picker.clearFilters'), onPress: clear }} />
  );
  const choose = (run: () => void) => { run(); setChoosing(null); scroll.current?.scrollToOffset({ offset: 0, animated: false }); };
  const count = (test: (e: Exercise) => boolean) => String(list.filter(test).length);

  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: size.gutter, paddingBottom: space[2], gap: space[2] }}>
        <SearchField value={query} placeholder={t('picker.search', { count: list.length })} onChange={setQuery} />
        <View style={{ flexDirection: 'row', gap: space[2] }}>
          <FilterButton label={gear ? gearName(gear) : t('picker.allEquipment')} on={!!gear} onPress={() => setChoosing('gear')} />
          <FilterButton label={muscle ? muscleName(muscle) : t('picker.allMuscles')} on={!!muscle} onPress={() => setChoosing('muscle')} />
        </View>
      </View>
      <View style={{ flex: 1 }}>
        <FlashList
          ref={scroll}
          data={items}
          key={typed === '' ? 'all' : 'found'}
          extraData={picked}
          keyExtractor={(i) => i.key}
          getItemType={(i) => i.kind}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={{ paddingBottom: bottom + space[5] }}
          renderItem={({ item }) => item.kind === 'nothing' ? nothing : item.kind === 'create' ? (
            <View style={{ padding: size.gutter, gap: space[2] }}>
              <Button label={t('picker.createThis', { name: typed })} icon="plus" variant="neutral" full onPress={() => onCreate(typed)} />
              {(gear || muscle) && <Button label={t('picker.clearFilters')} variant="text" full onPress={clear} />}
            </View>
          ) : item.kind === 'title' ? (
            <T kind="label" color="textMuted" accessibilityRole="header" style={{ paddingHorizontal: size.gutter, paddingTop: space[4], paddingBottom: space[2], backgroundColor: c.bg }}>{item.text}</T>
          ) : (
            <ExerciseRow
              id={item.e.id} name={item.e.name} detail={muscleName(item.e.primaryMuscle)} figure={figureOf(item.e.id)}
              checked={picked?.includes(item.e.id)}
              value={picked ? undefined : uses.has(item.e.id) ? t('library.times', { count: uses.get(item.e.id)?.times ?? 0 }) : undefined}
              onPress={onPress} onFigure={onFigure} figureLabel={t('picker.show', { name: item.e.name })} beside={indexed}
            />
          )}
        />
        {indexed && <LetterIndex letters={[...letters.keys()]} onLetter={(l) => void scroll.current?.scrollToIndex({ index: letters.get(l) ?? 0, animated: false })} />}
      </View>
      {choosing === 'gear' && (
        <Sheet open title={t('exercise.equipment')} onClose={() => setChoosing(null)}>
          <ListRow kind="check" single checked={gear === null} title={t('picker.allEquipment')} onPress={() => choose(() => setGear(null))} />
          <ListRow kind="check" single checked={gear === 'own'} title={t('picker.own')} detail={count((e) => !!e.own)} onPress={() => choose(() => setGear('own'))} />
          {EQUIPMENT.map((g) => <ListRow key={g} kind="check" single checked={gear === g} title={equipmentName(g)} detail={count((e) => e.equipment === g)} onPress={() => choose(() => setGear(g))} />)}
        </Sheet>
      )}
      {choosing === 'muscle' && (
        <Sheet open title={t('own.muscle')} onClose={() => setChoosing(null)}>
          <ListRow kind="check" single checked={muscle === null} title={t('picker.allMuscles')} onPress={() => choose(() => setMuscle(null))} />
          {MUSCLES.map((m) => <ListRow key={m} kind="check" single checked={muscle === m} title={muscleName(m)} detail={count((e) => e.primaryMuscle === m)} onPress={() => choose(() => setMuscle(m))} />)}
        </Sheet>
      )}
    </View>
  );
}
