import { clockMs, isClockOver, type Clock } from '@log/core';
import { Button, Chip, clock as show, Segmented, Sheet, size, space, T, useNow } from '@log/design';
import { useState } from 'react';
import { View } from 'react-native';
import { live } from '../../lib/data';
import { t } from '../../lib/i18n';
import { useFormat } from '../../lib/use';
import { TimePad } from '../shared/TimePad';

const MINUTES = [1, 3, 5, 10];

/** What the clock shows, in whole seconds: a timer rounds up, so it reaches 0 when it rings. */
export const clockSeconds = (clock: Clock, now: number) => Math[clock.kind === 'timer' ? 'ceil' : 'floor'](clockMs(clock, now) / 1000);

/** S22. A timer and a stopwatch apart from the sets. They go on when the sheet or the app is closed. */
export function ClockSheet({ clock, onClose }: { clock: Clock | null; onClose: () => void }) {
  const f = useFormat();
  const now = useNow(!!clock && clock.startedAt !== null, 200);
  const [tab, setTab] = useState<Clock['kind']>(clock?.kind ?? 'timer');
  const [typing, setTyping] = useState(false);
  const [length, setLength] = useState(clock?.seconds || 60);
  const mine = clock?.kind === tab ? clock : null;
  const over = !!mine && isClockOver(mine, now);
  const running = !!mine && mine.startedAt !== null && !over;
  const seconds = mine ? clockSeconds(mine, now) : tab === 'timer' ? length : 0;
  const start = (n = length) => { setLength(n); live.send({ type: 'start_clock', kind: tab, seconds: n }); };
  if (typing) return <Sheet open title={t('clock.length')} onClose={() => setTyping(false)}><TimePad title={t('clock.timer')} seconds={length} max={6 * 3600} done={t('clock.start')} onDone={(n) => { setTyping(false); if (n > 0) start(n); }} onClose={() => setTyping(false)} /></Sheet>;
  return (
    <Sheet open title={t('clock.title')} onClose={onClose}>
      <View style={{ gap: space[4], paddingHorizontal: size.gutter }}>
        <Segmented options={[{ key: 'timer', label: t('clock.timer') }, { key: 'stopwatch', label: t('clock.stopwatch') }]} value={tab} onChange={setTab} />
        <View accessible accessibilityRole="timer" accessibilityLabel={over ? t('alert.clock') : f.spokenTime(seconds)}>
          <T kind="figureHero" align="center" maxFontSizeMultiplier={1.3}>{show(seconds)}</T>
          <T align="center" color="textMuted">{over ? t('alert.clock') : mine && !running ? t('workout.paused') : ' '}</T>
        </View>
        {tab === 'timer' && !running && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space[2] }}>
            {MINUTES.map((m) => <Chip key={m} label={t('time.min', { n: m })} onPress={() => start(m * 60)} />)}
            <Chip label={t('clock.other')} icon="edit" onPress={() => setTyping(true)} />
          </View>
        )}
        <View style={{ flexDirection: 'row', gap: space[2] }}>
          {mine && <View style={{ flex: 1 }}><Button label={t('clock.reset')} variant="neutral" full onPress={() => live.send({ type: 'reset_clock' })} /></View>}
          <View style={{ flex: 1 }}>
            {running ? <Button label={t('clock.pause')} icon="pause" full onPress={() => live.send({ type: 'pause_clock' })} />
              : <Button label={t(mine && !over ? 'clock.resume' : 'clock.start')} icon="play" full onPress={() => (mine && !over ? live.send({ type: 'resume_clock' }) : start())} />}
          </View>
        </View>
        {tab === 'stopwatch' && <T kind="small" color="textMuted" align="center">{t('clock.byHand')}</T>}
      </View>
    </Sheet>
  );
}
