import { ListGroup, ListRow } from '@log/design';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { PermissionsAndroid, Platform } from 'react-native';
import { startRest } from '../../native/surfaces';
import { Screen } from '../shell/Screen';
import { drive } from './drive';
import { addSample, clearTraining } from './sample';
import { everyType, longWorkout, timeTicks } from './ticks';

/** Android only. The log says how late it rang: `adb logcat -s RestAlert`. */
async function rest(seconds: number): Promise<void> {
  if (Platform.OS === 'android' && Platform.Version >= 33) await PermissionsAndroid.request('android.permission.POST_NOTIFICATIONS');
  startRest('rest', Date.now() + seconds * 1000, 'Rest is over', 'Lab', 'rest_default_normal');
}

/** Open with traininglog://lab?do=sample&n=36. English only: nobody but us sees it. */
export function LabScreen() {
  const router = useRouter();
  const { do: job, n = '36' } = useLocalSearchParams<{ do?: string; n?: string }>();
  const started = useRef('');
  const run = (name: string, count: number) => {
    const show = () => router.dismissTo('/workout');
    if (name === 'clear') clearTraining();
    if (name === 'sample') { clearTraining(); addSample(count); }
    if (name === 'long') { longWorkout(count); show(); }
    if (name === 'types') { everyType(); show(); }
    if (name === 'ticks') { longWorkout(count); show(); void timeTicks().then(console.log); }
    if (name === 'drive') { void drive(count); show(); }
    if (name === 'rest') void rest(count);
    if (name === 'clear' || name === 'sample') router.dismissTo('/');
  };
  useEffect(() => {
    const asked = `${job} ${n}`;
    if (!job || started.current === asked) return;
    started.current = asked;
    run(job, Number(n));
  });
  return (
    <Screen title="Lab" onBack={() => router.back()}>
      <ListGroup>
        <ListRow title="Replace everything with 36 sample workouts" onPress={() => run('sample', 36)} />
        <ListRow title="Delete all training" danger onPress={() => run('clear', 0)} />
        <ListRow title="Long workout, 30 exercises" onPress={() => run('long', 30)} />
        <ListRow title="Time ticking, 8 exercises" onPress={() => run('ticks', 8)} />
        <ListRow title="Rest 90 seconds" onPress={() => run('rest', 90)} />
        <ListRow title="Log without stopping" onPress={() => run('drive', 25)} />
      </ListGroup>
    </Screen>
  );
}
