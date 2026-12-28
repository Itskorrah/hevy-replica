import { useRouter } from 'expo-router';
import { t } from '../../lib/i18n';
import { Screen } from '../shell/Screen';
import { ExerciseList } from './ExerciseList';

/** S16 as the library: a tap opens the exercise. */
export function LibraryScreen() {
  const router = useRouter();
  return <Screen title={t('library.title')} onBack={() => router.back()} body={<ExerciseList onPress={(id) => router.push({ pathname: '/exercises/[id]', params: { id } })} />} />;
}
