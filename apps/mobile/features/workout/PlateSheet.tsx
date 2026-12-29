import { solvePlates, toKg, usualPlates, weight, type Loaded, type PlateStock, type SessionExercise, type SessionSet, type Weight } from '@log/core';
import { Button, Chip, IconButton, Keypad, ListRow, PlateBar, pressKey, Sheet, size, space, stepFor, Stepper, T, type Entry, type Plate } from '@log/design';
import { useState } from 'react';
import { View } from 'react-native';
import { rackOf, resetRack, saveRack } from '../../db/equipment';
import { getStore } from '../../lib/boot';
import { library } from '../../lib/data';
import { t, type TextKey } from '../../lib/i18n';
import { useFormat } from '../../lib/use';
import { useDesk } from './desk';

const COLORS: Record<string, Plate['color']> = { '25kg': 'red', '20kg': 'blue', '15kg': 'yellow', '10kg': 'green', '5kg': 'white', '2.5kg': 'black', '45lb': 'blue', '35lb': 'yellow', '25lb': 'green', '10lb': 'white', '5lb': 'black' };
const SIZES: [number, number][] = [[20, 1], [15, 0.88], [10, 0.72], [5, 0.52], [2.5, 0.44], [0, 0.36]];
const MAX_KINDS = 16;

type View_ = 'load' | 'plates' | 'addPlate' | 'addBar';

/** S21. Which plates go on the bar for a set, with the bars and plates this person has. */
export function PlateSheet({ exercise, set, onClose }: { exercise: SessionExercise; set: SessionSet; onClose: () => void }) {
  const f = useFormat();
  const { live } = useDesk();
  const unit = f.weightUnit;
  const [rack, setRack] = useState(() => rackOf(getStore(), unit));
  const kind = library.get().byId.get(exercise.exerciseId)?.barKind ?? 'standard';
  const [barId, setBarId] = useState(() => (rack.bars.find((b) => b.kind === kind) ?? rack.bars[0])?.id);
  const bar = rack.bars.find((b) => b.id === barId) ?? rack.bars[0];
  const [target, setTarget] = useState(() => (set.weight ? (set.weight.unit === unit ? set.weight.entered : Number(f.raw(set, 'weight', exercise.type))) : bar?.weight.entered ?? 0));
  const [view, setView] = useState<View_>('load');

  const save = (patch: Partial<typeof rack>) => {
    saveRack(getStore(), unit, patch, t('plates.rack'));
    setRack(rackOf(getStore(), unit));
  };
  const name = (w: Weight) => `${f.plain(w.entered)}${w.unit === unit ? '' : ` ${w.unit}`}`;
  const barName = (b: typeof rack.bars[number]) => `${b.name ?? t(`bar.${b.kind}` as TextKey)} ${f.plain(b.weight.entered)} ${b.weight.unit}`;
  const answer = solvePlates(toKg(target, unit), bar?.weight.kg ?? 0, rack.plates);
  // The smallest change is one more plate of the lightest kind on each side.
  const smallest = Math.min(...rack.plates.filter((p) => p.pairs > 0).map((p) => p.weight.kg));
  const step = Number.isFinite(smallest) ? Math.round((smallest * 2 / toKg(1, unit)) * 100) / 100 : stepFor('weight', unit);
  const use = (value: number) => {
    live.send({ type: 'edit_set', setId: set.id, values: { weight: weight(value, unit) }, follow: true });
    onClose();
  };
  const plate = (w: Weight): Plate => ({ weight: name(w), color: COLORS[`${w.entered}${w.unit}`] ?? 'steel', size: SIZES.find(([kg]) => w.kg >= kg)?.[1] ?? 0.36 });
  const inUnit = (kg: number) => { const n = kg / toKg(1, unit); return Math.round(n * 100) / 100; };
  const load: Loaded | null = answer.kind === 'exact' ? answer.load : null;
  const sides = load && load.perSide.length ? t('plates.each', { plates: load.perSide.map(name).join(', ') }) : t('plates.none');

  if (view === 'addPlate' || view === 'addBar') {
    const adding = view === 'addPlate';
    return (
      <Sheet open title={t(adding ? 'plates.addPlate' : 'plates.addBar')} onClose={() => setView('load')}>
        <WeightPad unit={unit} max={adding ? 100 : 200} onClose={() => setView(adding ? 'plates' : 'load')} onDone={(n) => {
          const w = weight(n, unit);
          if (adding) {
            if (!rack.plates.some((p) => p.weight.kg === w.kg)) save({ plates: [...rack.plates, { weight: w, pairs: 1 }].sort((a, b) => b.weight.kg - a.weight.kg) });
          } else {
            const id = getStore().id();
            save({ bars: [...rack.bars, { id, name: t('bar.own'), kind, weight: w }] });
            setBarId(id);
          }
          setView(adding ? 'plates' : 'load');
        }} />
      </Sheet>
    );
  }
  if (view === 'plates') {
    const change = (p: PlateStock, pairs: number) => save({ plates: rack.plates.map((x) => (x === p ? { ...x, pairs } : x)) });
    const usual = new Set(usualPlates(unit).map((p) => p.weight.kg));
    return (
      <Sheet open title={t('plates.have')} onClose={() => setView('load')} footer={<Button label={t('common.done')} full onPress={() => setView('load')} />}>
        <View style={{ paddingHorizontal: size.gutter }}><T kind="small" color="textMuted">{t('plates.have.detail')}</T></View>
        {rack.plates.map((p) => (
          <View key={p.weight.kg} style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: size.gutter, minHeight: size.rowList }}>
            <View style={{ flex: 1 }}><T>{`${f.plain(p.weight.entered)} ${p.weight.unit}`}</T></View>
            {!usual.has(p.weight.kg) && p.pairs === 0 && <IconButton icon="trash" color="danger" label={t('plates.delete', { plate: `${f.plain(p.weight.entered)} ${p.weight.unit}` })} onPress={() => save({ plates: rack.plates.filter((x) => x !== p) })} />}
            <Stepper value={p.pairs} min={0} max={10} label={t('plates.pairs', { plate: `${f.plain(p.weight.entered)} ${p.weight.unit}` })} onChange={(n) => change(p, n)} />
          </View>
        ))}
        {rack.plates.length < MAX_KINDS && <ListRow title={t('plates.addPlate')} icon="plus" acts onPress={() => setView('addPlate')} />}
        <ListRow title={t('plates.reset')} icon="sync" acts onPress={() => { resetRack(getStore()); setRack(rackOf(getStore(), unit)); }} />
      </Sheet>
    );
  }
  return (
    <Sheet
      open title={t('plates.title')} onClose={onClose}
      footer={answer.kind === 'nearest' ? (
        <View style={{ flexDirection: 'row', gap: space[2] }}>
          {[answer.below, answer.above].map((l) => l && <View key={l.totalKg} style={{ flex: 1 }}><Button label={t('plates.use', { weight: `${f.plain(inUnit(l.totalKg))} ${unit}` })} variant="neutral" full onPress={() => use(inUnit(l.totalKg))} /></View>)}
        </View>
      ) : <Button label={t('plates.use', { weight: `${f.plain(target)} ${unit}` })} full disabled={answer.kind === 'under_bar'} onPress={() => use(target)} />}
    >
      <View style={{ gap: space[3], paddingHorizontal: size.gutter }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space[5] }}>
          <IconButton icon="minus" label={t('plates.less', { step: `${f.plain(step)} ${unit}` })} onPress={() => setTarget((n) => Math.max(0, Math.round((n - step) * 100) / 100))} />
          <T kind="figureHero" accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.3}>{`${f.plain(target)} ${unit}`}</T>
          <IconButton icon="plus" label={t('plates.more', { step: `${f.plain(step)} ${unit}` })} onPress={() => setTarget((n) => Math.round((n + step) * 100) / 100)} />
        </View>
        {answer.kind === 'exact' && <PlateBar plates={answer.load.perSide.map(plate)} label={sides} />}
        <T align="center" color={answer.kind === 'exact' ? 'text' : 'textMuted'} accessibilityLiveRegion="polite">
          {answer.kind === 'exact' ? sides
            : answer.kind === 'under_bar' ? t('plates.underBar', { bar: `${f.plain(bar?.weight.entered ?? 0)} ${bar?.weight.unit ?? unit}` })
            : rack.plates.every((p) => p.pairs === 0) ? t('plates.noPlates') : t('plates.nearest')}
        </T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
          {rack.bars.map((b) => (
            <Chip key={b.id} label={barName(b)} selected={b.id === bar?.id} onPress={() => setBarId(b.id)} onClear={b.name === null ? undefined : () => { save({ bars: rack.bars.filter((x) => x.id !== b.id) }); setBarId(''); }} />
          ))}
          {rack.bars.length < MAX_KINDS && <Chip label={t('plates.addBar')} icon="plus" onPress={() => setView('addBar')} />}
        </View>
      </View>
      <ListRow title={t('plates.have')} icon="plates" value={t('plates.kinds', { count: rack.plates.filter((p) => p.pairs > 0).length })} onPress={() => setView('plates')} />
    </Sheet>
  );
}

/** One weight on our own keypad, for the sheets that need a number and nothing else. */
export function WeightPad({ unit, start = '', max, onDone, onClose }: { unit: 'kg' | 'lb'; start?: string; max: number; onDone: (value: number) => void; onClose: () => void }) {
  const f = useFormat();
  const [entry, setEntry] = useState<Entry>({ text: start, fresh: true });
  const value = Number.parseFloat(entry.text);
  const over = value > (unit === 'lb' ? Math.round(max * 2.2) : max);
  return (
    <View>
      <T kind="figureHero" align="center" color={over ? 'danger' : entry.fresh ? 'pencil' : 'ink'} maxFontSizeMultiplier={1.3}>{`${entry.text.replace('.', f.decimal) || '–'} ${unit}`}</T>
      <Keypad field="weight" title={unit} decimal={f.decimal} step={stepFor('weight', unit)} onKey={(key) => setEntry((e) => pressKey('weight', e, key))} logLabel={t('common.done')} onLog={() => { if (value > 0 && !over) onDone(value); }} onClose={onClose} />
    </View>
  );
}
