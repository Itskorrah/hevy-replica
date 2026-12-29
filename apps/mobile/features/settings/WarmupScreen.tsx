import { usualRounding, WARMUP_STEPS, warmupSets, weight, type WarmupStep } from '@log/core';
import { Button, IconButton, ListGroup, size, space, Stepper, T, useTheme } from '@log/design';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { changeSettings, settings } from '../../lib/boot';
import { t } from '../../lib/i18n';
import { useResource } from '../../lib/live';
import { useFormat } from '../../lib/use';
import { Screen } from '../shell/Screen';

const MAX_STEPS = 6;

/** The warm-up formula of S45. */
export function WarmupScreen() {
  const router = useRouter();
  return <Screen title={t('settings.warmup')} onBack={() => router.back()}><WarmupSteps /></Screen>;
}

export function WarmupSteps() {
  const { large } = useTheme();
  const f = useFormat();
  const now = useResource(settings);
  const unit = f.weightUnit;
  const steps = now.warmupSteps.length ? now.warmupSteps : WARMUP_STEPS;
  const usual = usualRounding(unit);
  const rounding = now.rounding.unit === unit ? { ...usual, ...now.rounding } : usual;
  // Always from light to heavy, so the order needs no controls of its own.
  const save = (next: WarmupStep[]) => changeSettings({ warmupSteps: [...next].sort((a, b) => a.percent - b.percent) });
  const change = (i: number, patch: Partial<WarmupStep>) => save(steps.map((s, n) => (n === i ? { ...s, ...patch } : s)));
  const free = Array.from({ length: 19 }, (_, i) => (i + 1) * 5).filter((p) => !steps.some((s) => s.percent === p));
  const working = weight(unit === 'kg' ? 100 : 225, unit);
  const example = warmupSets(working, steps, { equipment: 'barbell', rounding, floorKg: weight(unit === 'kg' ? 20 : 45, unit).kg });
  const line = { flexDirection: large ? 'column' : 'row', alignItems: large ? 'flex-start' : 'center', gap: space[2], paddingHorizontal: size.gutter, paddingVertical: space[2], minHeight: size.rowList } as const;
  /** The next free percentage in that direction: two steps with the same weight would be one. */
  const next = (from: number, to: number) => (to > from ? free.find((p) => p > from) : free.findLast((p) => p < from)) ?? from;
  return (
    <>
      <ListGroup footer={example.length ? t('settings.warmup.example', { weight: `${f.plain(working.entered)} ${unit}`, sets: example.map((s) => `${f.plain(s.weight?.entered ?? 0)} × ${s.reps}`).join(', ') }) : undefined}>
        {steps.map((s, i) => (
          <View key={s.percent} style={line}>
            <T kind="strong" style={{ width: large ? undefined : 24 }}>{String(i + 1)}</T>
            <Stepper value={s.percent} min={free[0] !== undefined && free[0] < s.percent ? 5 : s.percent} max={(free.at(-1) ?? 0) > s.percent ? 95 : s.percent} step={5} label={t('settings.warmup.percent', { n: i + 1 })} show={(n) => `${n}%`} onChange={(n) => change(i, { percent: next(s.percent, n) })} />
            <Stepper value={s.reps} min={1} max={30} label={t('settings.warmup.reps', { n: i + 1 })} show={(n) => `× ${n}`} onChange={(reps) => change(i, { reps })} />
            {steps.length > 1 && <IconButton icon="trash" color="danger" label={t('settings.warmup.delete', { n: i + 1 })} onPress={() => save(steps.filter((_, n) => n !== i))} />}
          </View>
        ))}
      </ListGroup>
      <View style={{ paddingHorizontal: size.gutter, gap: space[2] }}>
        {steps.length < MAX_STEPS && <Button label={t('settings.warmup.add')} icon="plus" variant="neutral" full onPress={() => save([...steps, { percent: free.findLast((p) => p <= (steps.at(-1)?.percent ?? 0) + 10) ?? free[0] ?? 50, reps: 3 }])} />}
      </View>
      <ListGroup title={t('settings.rounding')} footer={t('settings.rounding.detail')}>
        {(['plates', 'dumbbells'] as const).map((key) => (
          <View key={key} style={line}>
            <View style={{ flex: large ? undefined : 1 }}><T>{t(`settings.rounding.${key}`)}</T></View>
            <Stepper value={rounding[key]} min={unit === 'kg' ? 0.5 : 1} max={10} step={unit === 'kg' ? 0.5 : 1} label={t(`settings.rounding.${key}`)} show={(n) => `${f.plain(n)} ${unit}`} onChange={(n) => changeSettings({ rounding: { ...rounding, [key]: n } })} />
          </View>
        ))}
      </ListGroup>
      <View style={{ paddingHorizontal: size.gutter }}><Button label={t('settings.warmup.reset')} variant="text" full onPress={() => changeSettings({ warmupSteps: [], rounding: {} })} /></View>
    </>
  );
}
