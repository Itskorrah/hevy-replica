import { distance, EQUIPMENT, MUSCLES, weight, type BarKind, type DistanceUnit, type Equipment, type Exercise, type ExerciseType, type LoadEntry, type Media, type Muscle, type SetValues, type WeightUnit } from '@log/core';
import { BodyDiagram, Button, ConfirmDialog, EmptyState, Header, ListGroup, ListRow, MediaTiles, Segmented, Sheet, size, space, T, TextField, useTheme } from '@log/design';
import { randomUUID } from 'expo-crypto';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { saveOwnExercise } from '../../db/exercises';
import { getStore } from '../../lib/boot';
import { library, libraryChanged, ownMediaOf } from '../../lib/data';
import { equipmentName, muscleName } from '../../lib/exercises';
import { t } from '../../lib/i18n';
import { notify } from '../../lib/notice';
import { useFormat } from '../../lib/use';
import { MediaViewer, useMedia } from '../shared/MediaViewer';
import { useMediaPicker } from '../shared/useMediaPicker';
import { SaveButton, SaveFailed } from '../workout/Details';
import { Screen } from '../shell/Screen';
import { rememberCreated } from './created';
import { drawnLoads } from './muscles';

/** What someone can choose to log. Steps and floors are one type in the data. */
const KINDS = ['weight_reps', 'reps_only', 'bodyweight_plus', 'bodyweight_minus', 'duration', 'weight_duration', 'distance_duration', 'weight_distance', 'steps', 'floors'] as const;
type Kind = (typeof KINDS)[number];
const typeOf = (kind: Kind): ExerciseType => (kind === 'steps' || kind === 'floors' ? 'custom_metric' : kind);
const kindOf = (e: Exercise): Kind => (e.type === 'custom_metric' ? e.metric ?? 'steps' : e.type);

const BARS: BarKind[] = ['standard', 'ez', 'short', 'trap'];

const NOTHING: SetValues = { weight: null, reps: null, durationS: null, distance: null, customMetric: null, rpe: null };
/** A likely set of each kind, in the person's units. */
function sample(kind: Kind, unit: WeightUnit, far: DistanceUnit): SetValues {
  const heavy = weight(unit === 'lb' ? 135 : 60, unit);
  const light = weight(unit === 'lb' ? 20 : 10, unit);
  switch (kind) {
    case 'weight_reps': return { ...NOTHING, weight: heavy, reps: 8 };
    case 'reps_only': return { ...NOTHING, reps: 15 };
    case 'bodyweight_plus': case 'bodyweight_minus': return { ...NOTHING, weight: light, reps: 8 };
    case 'duration': return { ...NOTHING, durationS: 60 };
    case 'weight_duration': return { ...NOTHING, weight: light, durationS: 60 };
    case 'distance_duration': return { ...NOTHING, distance: distance(5, far), durationS: 1500 };
    case 'weight_distance': return { ...NOTHING, weight: light, distance: distance(40, far) };
    case 'steps': return { ...NOTHING, customMetric: 3000, durationS: 1800 };
    case 'floors': return { ...NOTHING, customMetric: 25, durationS: 600 };
  }
}

interface Draft {
  name: string; kind: Kind; equipment: Equipment; primary: Muscle | null; secondary: Muscle[];
  loadEntry: LoadEntry; bar: BarKind; media: Media | null;
}
const EMPTY: Draft = { name: '', kind: 'weight_reps', equipment: 'none', primary: null, secondary: [], loadEntry: 'per_side', bar: 'standard', media: null };

const draftOf = (e: Exercise, copy: boolean): Draft => ({
  name: copy ? t('own.copy', { name: e.name }) : e.name, kind: kindOf(e), equipment: e.equipment, primary: e.primaryMuscle, secondary: e.secondaryMuscles,
  // The picture stays with the original: two exercises cannot own one file.
  loadEntry: e.equipment === 'dumbbell' ? e.loadEntry : 'per_side', bar: e.barKind ?? 'standard', media: copy ? null : ownMediaOf.get().get(e.id) ?? null,
});

/** S20. Makes an exercise, changes an own one, or starts from a copy of any. */
export function OwnExerciseScreen() {
  const router = useRouter();
  const { id, copy, name = '' } = useLocalSearchParams<{ id?: string; copy?: string; name?: string }>();
  const { byId } = library.get();
  const from = byId.get(id ?? copy ?? '');
  // The original may be gone, or not be theirs to change.
  if ((id && !from?.own) || (copy && !from)) return <Screen title="" onBack={() => router.back()}><EmptyState icon="info" title={t('exercise.missing')} /></Screen>;
  return <Form key={id ?? copy ?? 'new'} known={id ? from : undefined} copied={copy ? from : undefined} start={from ? draftOf(from, !!copy) : { ...EMPTY, name }} />;
}

function Form({ known, copied, start }: { known?: Exercise; copied?: Exercise; start: Draft }) {
  const { c } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const f = useFormat();
  const [d, setD] = useState(start);
  const [sheet, setSheet] = useState<'type' | 'equipment' | 'primary' | 'secondary' | 'bar' | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [checked, setChecked] = useState(false);
  const [failed, setFailed] = useState(false);
  const [viewing, setViewing] = useState<string | null>(null);
  const media = d.media ? [d.media] : [];
  const tiles = useMedia(media);
  const set = (patch: Partial<Draft>) => setD((old) => ({ ...old, ...patch }));
  const picker = useMediaPicker({ room: 1, onPicked: ([m]) => { if (m) set({ media: m }); } });

  const name = d.name.trim();
  const twin = name !== '' && library.get().list.some((e) => e.id !== known?.id && e.name.toLowerCase() === name.toLowerCase());
  const changed = JSON.stringify(d) !== JSON.stringify(start);

  const back = () => (changed ? setLeaving(true) : router.back());
  useEffect(() => {
    const press = BackHandler.addEventListener('hardwareBackPress', () => { back(); return true; });
    return () => press.remove();
  });

  const save = () => {
    setChecked(true);
    if (!name || !d.primary) return;
    const id = known?.id ?? randomUUID();
    try {
      saveOwnExercise(getStore(), {
        id, name, type: typeOf(d.kind), metric: d.kind === 'steps' || d.kind === 'floors' ? d.kind : null, equipment: d.equipment,
        primaryMuscle: d.primary, secondaryMuscles: d.secondary, loadEntry: d.equipment === 'dumbbell' ? d.loadEntry : 'total', barKind: d.equipment === 'barbell' ? d.bar : null,
        media: d.media, copiedFrom: copied ? copied.copiedFrom ?? copied.id : null,
      });
    } catch (error) {
      console.error(error);
      return setFailed(true);
    }
    libraryChanged();
    if (!known) rememberCreated(id);
    router.back();
    notify(t('own.saved', { name }));
  };

  /** The first muscle is the main one. Tapping it again hands that role to the next. */
  const pick = (m: Muscle) => {
    if (d.primary === null) set({ primary: m, secondary: d.secondary.filter((x) => x !== m) });
    else if (d.primary === m) set({ primary: d.secondary[0] ?? null, secondary: d.secondary.slice(1) });
    else toggle(m);
  };
  const toggle = (m: Muscle) => set({ secondary: d.secondary.includes(m) ? d.secondary.filter((x) => x !== m) : [...d.secondary, m].slice(0, 10) });
  const loads = drawnLoads(d.primary, d.secondary);
  const example = (kind: Kind) => t('type.example', { set: f.spokenSet(sample(kind, f.weightUnit, f.distanceUnitFor(typeOf(kind))), typeOf(kind)) });
  const close = () => setSheet(null);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ flex: 1, width: '100%', maxWidth: size.readable, alignSelf: 'center' }}>
        <Header title={t(known ? 'own.edit' : 'own.new')} topInset={insets.top} start={<Button label={t('common.cancel')} variant="text" small onPress={back} />} end={<SaveButton onPress={save} />} />
        <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ gap: space[5], paddingTop: space[2], paddingBottom: insets.bottom + space[6] }}>
          {failed && <SaveFailed onRetry={save} />}
          <View style={{ paddingHorizontal: size.gutter }}>
            <TextField
              label={t('own.name')} value={d.name} maxLength={120} autoFocus={!known && !copied && !start.name} onChange={(text) => set({ name: text })}
              error={checked && !name ? t('own.name.empty') : undefined} hint={twin ? t('own.name.exists') : undefined}
            />
          </View>
          <ListGroup footer={known ? t('own.type.fixed') : undefined}>
            <ListRow title={t('own.type')} value={t(`type.${d.kind}`)} onPress={known ? undefined : () => setSheet('type')} />
            {known && <ListRow title={t('own.type.duplicate')} icon="copy" onPress={() => router.replace({ pathname: '/exercises/own', params: { copy: known.id } })} />}
          </ListGroup>
          <ListGroup>
            <ListRow title={t('exercise.equipment')} value={equipmentName(d.equipment)} onPress={() => setSheet('equipment')} />
            {d.equipment === 'barbell' && <ListRow title={t('own.bar')} value={t(`bar.${d.bar}`)} onPress={() => setSheet('bar')} />}
          </ListGroup>
          {d.equipment === 'dumbbell' && (
            <View style={{ paddingHorizontal: size.gutter, gap: space[2] }}>
              <T kind="label">{t('own.load')}</T>
              <Segmented<LoadEntry> value={d.loadEntry} onChange={(loadEntry) => set({ loadEntry })} options={[{ key: 'per_side', label: t('own.load.side') }, { key: 'total', label: t('own.load.total') }]} />
            </View>
          )}
          <ListGroup footer={t('own.muscles.hint')}>
            <ListRow title={t('exercise.main')} value={d.primary ? muscleName(d.primary) : t('own.none')} detail={checked && !d.primary ? t('own.muscle.empty') : undefined} danger={checked && !d.primary} onPress={() => setSheet('primary')} />
            <ListRow title={t('exercise.also')} detail={d.secondary.length ? d.secondary.map(muscleName).join(', ') : undefined} value={d.secondary.length ? undefined : t('own.none')} onPress={() => setSheet('secondary')} />
          </ListGroup>
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: space[5] }}>
            <BodyDiagram side="front" height={260} loads={loads} label="" onPick={pick} />
            <BodyDiagram side="back" height={260} loads={loads} label="" onPick={pick} />
          </View>
          <View style={{ gap: space[2] }}>
            {d.media
              ? <MediaTiles items={tiles} addLabel={t('media.add')} onOpen={setViewing} onRemove={() => set({ media: null })} />
              : <MediaTiles items={[]} busy={picker.busy} addLabel={t('media.add')} onAdd={picker.open} onOpen={setViewing} onRemove={() => undefined} />}
            {picker.sheets}
          </View>
        </ScrollView>
      </View>
      <MediaViewer media={media} id={viewing} onClose={() => setViewing(null)} />
      {sheet === 'type' && (
        <Sheet open title={t('own.type')} onClose={close}>
          {KINDS.map((k) => <ListRow key={k} kind="check" single checked={d.kind === k} title={t(`type.${k}`)} detail={example(k)} onPress={() => { set({ kind: k }); close(); }} />)}
        </Sheet>
      )}
      {sheet === 'equipment' && (
        <Sheet open title={t('exercise.equipment')} onClose={close}>
          {EQUIPMENT.map((q) => <ListRow key={q} kind="check" single checked={d.equipment === q} title={equipmentName(q)} onPress={() => { set({ equipment: q }); close(); }} />)}
        </Sheet>
      )}
      {sheet === 'bar' && (
        <Sheet open title={t('own.bar')} onClose={close}>
          {BARS.map((b) => <ListRow key={b} kind="check" single checked={d.bar === b} title={t(`bar.${b}`)} onPress={() => { set({ bar: b }); close(); }} />)}
        </Sheet>
      )}
      {sheet === 'primary' && (
        <Sheet open title={t('exercise.main')} onClose={close}>
          {MUSCLES.map((m) => <ListRow key={m} kind="check" single checked={d.primary === m} title={muscleName(m)} onPress={() => { set({ primary: m, secondary: d.secondary.filter((x) => x !== m) }); close(); }} />)}
        </Sheet>
      )}
      {sheet === 'secondary' && (
        <Sheet open title={t('exercise.also')} onClose={close} footer={<Button label={t('common.done')} full onPress={close} />}>
          {MUSCLES.filter((m) => m !== d.primary).map((m) => <ListRow key={m} kind="check" checked={d.secondary.includes(m)} title={muscleName(m)} onPress={() => toggle(m)} />)}
        </Sheet>
      )}
      <ConfirmDialog
        open={leaving} title={t('own.unsaved')} message={t('own.unsaved.detail')} confirm={t('routine.unsaved.drop')} cancel={t('routine.unsaved.keep')} destructive
        onConfirm={() => { setLeaving(false); router.back(); }} onCancel={() => setLeaving(false)}
      />
    </KeyboardAvoidingView>
  );
}
