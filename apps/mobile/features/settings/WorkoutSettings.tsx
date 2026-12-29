import { WARMUP_STEPS } from '@log/core';
import { ListGroup, ListRow, Sheet } from '@log/design';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import type { Settings } from '../../db/settings';
import { changeSettings, settings } from '../../lib/boot';
import { training } from '../../lib/data';
import { t, type TextKey } from '../../lib/i18n';
import { useResource } from '../../lib/live';
import { showTipsAgain } from '../../lib/tips';
import { useFormat } from '../../lib/use';
import { Screen } from '../shell/Screen';
import { RestPicker } from '../workout/ExerciseSheets';
import { WarmupSteps } from './WarmupScreen';

type Switch = { [K in keyof Settings]: Settings[K] extends boolean ? K : never }[keyof Settings];
const LOGGING: Switch[] = ['showRpe', 'laterSetsFollow', 'plateCalculator', 'inlineStopwatch', 'smartSupersetScroll', 'livePrBanner', 'keepAwake'];

/** S45 as a page of the settings. */
export function WorkoutSettingsScreen() {
  const router = useRouter();
  const [resting, setResting] = useState(false);
  return (
    <Screen title={t('settings.workout')} onBack={() => router.back()}>
      <Rows onRest={() => setResting(true)} onWarmup={() => router.push('/settings/warmup')} />
      {resting && <DefaultRest onClose={() => setResting(false)} />}
    </Screen>
  );
}

/** S45 during a workout. Everything applies at once, and the workout stays open behind it. */
export function WorkoutSettingsSheet({ onClose }: { onClose: () => void }) {
  const [view, setView] = useState<'rows' | 'rest' | 'warmup'>('rows');
  const back = () => setView('rows');
  if (view === 'rest') return <DefaultRest onClose={back} />;
  if (view === 'warmup') return <Sheet open title={t('settings.warmup')} onClose={back}><WarmupSteps /></Sheet>;
  return <Sheet open title={t('settings.workout')} onClose={onClose}><Rows onRest={() => setView('rest')} onWarmup={() => setView('warmup')} /></Sheet>;
}

function DefaultRest({ onClose }: { onClose: () => void }) {
  const { defaultRestSeconds } = useResource(settings);
  return <RestPicker title={t('settings.rest')} hint={t('settings.rest.detail')} value={defaultRestSeconds} onChoose={(s) => { changeSettings({ defaultRestSeconds: s }); onClose(); }} onClose={onClose} />;
}

function Rows({ onRest, onWarmup }: { onRest: () => void; onWarmup: () => void }) {
  const f = useFormat();
  const now = useResource(settings);
  const { count } = useResource(training);
  const [tips, setTips] = useState(false);
  const toggle = (key: Switch) => (
    <ListRow key={key} kind="toggle" title={t(`settings.${key}` as TextKey)} detail={t(`settings.${key}.detail` as TextKey)} on={now[key]} onChange={(on) => changeSettings({ [key]: on })} />
  );
  return (
    <>
      <ListGroup>
        <ListRow title={t('settings.rest')} value={now.defaultRestSeconds ? f.clock(now.defaultRestSeconds) : t('workout.restOff')} onPress={onRest} />
        <ListRow title={t('settings.warmup')} value={t('settings.warmup.steps', { count: (now.warmupSteps.length ? now.warmupSteps : WARMUP_STEPS).length })} onPress={onWarmup} />
      </ListGroup>
      <ListGroup title={t('settings.previous')} footer={t('settings.previous.detail')}>
        {(['any_workout', 'same_routine'] as const).map((mode) => (
          <ListRow key={mode} kind="check" single checked={now.previousValuesMode === mode} title={t(`settings.previous.${mode}`)} onPress={() => changeSettings({ previousValuesMode: mode })} />
        ))}
      </ListGroup>
      <ListGroup title={t('settings.logging')}>{LOGGING.map(toggle)}</ListGroup>
      <ListGroup title={t('settings.totals')} footer={count > 0 ? t('settings.countWarmups.past') : undefined}>{toggle('countWarmups')}</ListGroup>
      <ListGroup>
        <ListRow title={t('settings.tips')} detail={tips ? t('settings.tips.done') : undefined} acts onPress={() => { showTipsAgain(); setTips(true); }} />
      </ListGroup>
    </>
  );
}
