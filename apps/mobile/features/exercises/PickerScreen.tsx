import { Button, Header, size, space, useTheme } from '@log/design';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '../../lib/i18n';
import { addExercises, replaceExercise } from '../workout/add';
import { desks, type Desk } from '../workout/desk';
import { takeCreated } from './created';
import { ExerciseList } from './ExerciseList';

/** S16 while a workout runs or is changed: tick one or many, then add them in that order. To replace one, a tap is enough. */
export function PickerScreen() {
  const { c, large } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { desk: kind = 'live', replace } = useLocalSearchParams<{ desk?: Desk['kind']; replace?: string }>();
  const desk = desks[kind];
  const [picked, setPicked] = useState<string[]>([]);
  const add = (superset: boolean) => {
    // With "replace", only one that was just made gets here.
    if (replace && picked[0]) replaceExercise(desk, replace, picked[0]);
    else addExercises(desk, picked, superset);
    router.back();
  };
  const choose = (id: string) => replace ? (replaceExercise(desk, replace, id), router.back()) : setPicked((all) => (all.includes(id) ? all.filter((x) => x !== id) : [...all, id]));
  // One that was just made is ticked: that is why it was made.
  useFocusEffect(useCallback(() => {
    const id = takeCreated();
    if (id) setPicked((all) => [...all, id]);
  }, []));
  const create = (name: string) => router.push({ pathname: '/exercises/own', params: { name } });
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ flex: 1, width: '100%', maxWidth: size.readable, alignSelf: 'center' }}>
        <Header title={t(replace ? 'picker.replace' : 'picker.title')} start={<Button label={t('common.cancel')} variant="text" small onPress={() => router.back()} />} end={<Button label={t('picker.create')} variant="text" small onPress={() => create('')} />} topInset={insets.top} />
        <ExerciseList
          picked={picked}
          onPress={choose}
          onCreate={create}
          onFigure={(id) => router.push({ pathname: '/exercises/[id]', params: { id } })}
        />
        {picked.length > 0 && (
          <View style={{ flexDirection: large ? 'column' : 'row', gap: space[2], padding: size.gutter, paddingBottom: insets.bottom + space[3], backgroundColor: c.surface }}>
            {picked.length > 1 && <Button label={t('picker.superset')} icon="superset" variant="neutral" onPress={() => add(true)} full={large} />}
            <View style={!large && { flex: 1 }}><Button label={replace ? t('picker.replaceNow') : t('picker.add', { count: picked.length })} onPress={() => add(false)} full /></View>
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}
