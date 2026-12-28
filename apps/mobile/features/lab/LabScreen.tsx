import { ListGroup, ListRow } from '@log/design';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { live } from '../../lib/data';
import { Screen } from '../shell/Screen';
import { drive } from './drive';
import { addSample, clearTraining } from './sample';
import { longWorkout, timeTicks } from './ticks';

/** Open with traininglog://lab?do=sample&n=36. English only: nobody but us sees it. */
export function LabScreen() {
  const router = useRouter();
  const { do: job, n = '36' } = useLocalSearchParams<{ do?: string; n?: string }>();
  const started = useRef('');
  const run = (name: string, count: number) => {
    const show = () => router.replace('/workout');
    if (name === 'clear') clearTraining();
    if (name === 'sample') { clearTraining(); addSample(count); }
    if (name === 'long') { longWorkout(count); show(); }
    if (name === 'ticks') { longWorkout(count); show(); void timeTicks().then(console.log); }
    if (name === 'drive') { if (!live.get().session) longWorkout(2); show(); void drive(); }
    if (name === 'clear' || name === 'sample') router.dismissTo('/');
  };
  useEffect(() => {
    if (!job || started.current === job) return;
    started.current = job;
    run(job, Number(n));
  });
  return (
    <Screen title="Lab" onBack={() => router.back()}>
      <ListGroup>
        <ListRow title="Replace everything with 36 sample workouts" onPress={() => run('sample', 36)} />
        <ListRow title="Delete all training" danger onPress={() => run('clear', 0)} />
        <ListRow title="Long workout, 30 exercises" onPress={() => run('long', 30)} />
        <ListRow title="Time ticking, 8 exercises" onPress={() => run('ticks', 8)} />
        <ListRow title="Log without stopping" onPress={() => run('drive', 0)} />
      </ListGroup>
    </Screen>
  );
}
