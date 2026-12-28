import type { Exercise } from '@log/core';
import { EmptyState, ExerciseRow, SearchField, size, space, T, useTheme } from '@log/design';
import { FlashList } from '@shopify/flash-list';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { exerciseUses, figureOf, library } from '../../lib/data';
import { findExercises, likelyExercises, muscleName } from '../../lib/exercises';
import { t } from '../../lib/i18n';
import { useResource } from '../../lib/live';

type Item = { kind: 'title'; key: string; text: string } | { kind: 'exercise'; key: string; e: Exercise };

interface Props {
  /** Ticked exercises. Leave out in the library, where a tap opens. */
  picked?: string[];
  onPress: (id: string) => void;
  onFigure?: (id: string) => void;
  bottom?: number;
}

/** Search over the whole library, with the likely ones on top. */
export function ExerciseList({ picked, onPress, onFigure, bottom = 0 }: Props) {
  const { c } = useTheme();
  const [query, setQuery] = useState('');
  const { list } = useResource(library);
  const uses = useResource(exerciseUses);

  const items = useMemo((): Item[] => {
    const rows = (group: string, from: Exercise[]): Item[] => from.map((e) => ({ kind: 'exercise', key: `${group}-${e.id}`, e }));
    if (query.trim()) return rows('found', findExercises(query));
    const likely = likelyExercises();
    return [
      { kind: 'title', key: 'likely', text: t(likely.recent ? 'picker.recent' : 'picker.common') }, ...rows('likely', likely.list),
      { kind: 'title', key: 'all', text: t('picker.all') }, ...rows('all', list),
    ];
    // Both change what "recent" and the ranking are.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, list, uses]);

  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: size.gutter, paddingBottom: space[2] }}>
        <SearchField value={query} placeholder={t('picker.search', { count: list.length })} onChange={setQuery} />
      </View>
      <FlashList
        data={items}
        key={query === '' ? 'all' : 'found'}
        extraData={picked}
        keyExtractor={(i) => i.key}
        getItemType={(i) => i.kind}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingBottom: bottom + space[5] }}
        ListEmptyComponent={<EmptyState icon="search" title={t('picker.none', { query: query.trim() })} detail={t('picker.noneDetail')} action={{ label: t('picker.clear'), onPress: () => setQuery('') }} />}
        renderItem={({ item }) => item.kind === 'title' ? (
          <T kind="label" color="textMuted" accessibilityRole="header" style={{ paddingHorizontal: size.gutter, paddingTop: space[4], paddingBottom: space[2], backgroundColor: c.bg }}>{item.text}</T>
        ) : (
          <ExerciseRow
            id={item.e.id} name={item.e.name} detail={muscleName(item.e.primaryMuscle)} figure={figureOf(item.e.id)}
            checked={picked?.includes(item.e.id)}
            value={picked ? undefined : uses.has(item.e.id) ? t('library.times', { count: uses.get(item.e.id)?.times ?? 0 }) : undefined}
            onPress={onPress} onFigure={onFigure} figureLabel={t('picker.show', { name: item.e.name })}
          />
        )}
      />
    </View>
  );
}
