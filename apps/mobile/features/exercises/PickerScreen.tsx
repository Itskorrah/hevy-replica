import { Button, Header, size, space, useTheme } from '@log/design';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '../../lib/i18n';
import { addExercises } from '../workout/add';
import { ExerciseList } from './ExerciseList';

/** S16 while a workout runs: tick one or many, then add them in that order. */
export function PickerScreen() {
  const { c, large } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [picked, setPicked] = useState<string[]>([]);
  const add = (superset: boolean) => {
    addExercises(picked, superset);
    router.back();
  };
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ flex: 1, width: '100%', maxWidth: size.readable, alignSelf: 'center' }}>
        <Header title={t('picker.title')} start={<Button label={t('common.cancel')} variant="text" small onPress={() => router.back()} />} topInset={insets.top} />
        <ExerciseList
          picked={picked}
          onPress={(id) => setPicked((all) => (all.includes(id) ? all.filter((x) => x !== id) : [...all, id]))}
          onFigure={(id) => router.push({ pathname: '/exercises/[id]', params: { id } })}
        />
        {picked.length > 0 && (
          <View style={{ flexDirection: large ? 'column' : 'row', gap: space[2], padding: size.gutter, paddingBottom: insets.bottom + space[3], backgroundColor: c.surface }}>
            {picked.length > 1 && <Button label={t('picker.superset')} icon="superset" variant="neutral" onPress={() => add(true)} full={large} />}
            <View style={!large && { flex: 1 }}><Button label={t('picker.add', { count: picked.length })} onPress={() => add(false)} full /></View>
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}
