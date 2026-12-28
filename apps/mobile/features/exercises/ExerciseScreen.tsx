import { isImprovement, localDateOf, recordKinds, repRecords, sessionBests, type Exercise, type RecordKind } from '@log/core';
import { BodyDiagram, Chip, EmptyState, ExerciseFigure, LineChart, ListGroup, ListRow, Segmented, size, space, T, useTheme } from '@log/design';
import { FlashList } from '@shopify/flash-list';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { settings } from '../../lib/boot';
import { figureOf, library, recordsOf, sessionsOf, today, training } from '../../lib/data';
import { equipmentName, muscleName } from '../../lib/exercises';
import { recordName } from '../../lib/format';
import { t } from '../../lib/i18n';
import { useResource } from '../../lib/live';
import { useFormat } from '../../lib/use';
import { SetList } from '../history/SetList';
import { Screen } from '../shell/Screen';

type Tab = 'summary' | 'history' | 'howTo';

/** S19. A new exercise opens on how to do it, a known one on how it is going. */
export function ExerciseScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  useResource(training);
  const e = useResource(library).byId.get(id);
  const [tab, setTab] = useState<Tab>(() => (sessionsOf(id).length ? 'summary' : 'howTo'));
  const back = () => router.back();
  if (!e) return <Screen title="" onBack={back}><EmptyState icon="info" title={t('exercise.missing')} /></Screen>;
  const tabs = (
    <View style={{ paddingHorizontal: size.gutter, paddingBottom: space[3] }}>
      <Segmented<Tab> value={tab} onChange={setTab} options={[{ key: 'summary', label: t('exercise.summary') }, { key: 'history', label: t('exercise.history') }, { key: 'howTo', label: t('exercise.howTo') }]} />
    </View>
  );
  const page = tab === 'summary' ? <Summary e={e} /> : tab === 'history' ? <History e={e} /> : <HowTo e={e} />;
  return <Screen title={e.name} onBack={back} body={<View style={{ flex: 1 }}>{tabs}{page}</View>} />;
}

const page = { gap: space[5], paddingBottom: space[7] } as const;

function Summary({ e }: { e: Exercise }) {
  const f = useFormat();
  const { countWarmups } = useResource(settings);
  const kinds = recordKinds(e.type);
  const [kind, setKind] = useState<RecordKind>(kinds.includes('best_e1rm') ? 'best_e1rm' : (kinds[0] ?? 'longest_time'));
  const sessions = sessionsOf(e.id);
  const bests = useMemo(() => sessionBests(sessions, e, { countWarmups }), [sessions, e, countWarmups]);
  const reps = useMemo(() => repRecords(sessions, e, { countWarmups }), [sessions, e, countWarmups]);
  if (!sessions.length) return <EmptyState icon="chart" title={t('exercise.never')} detail={t('exercise.neverDetail')} />;
  const figure = figureOf(e.id);
  const points = bests.map((b) => ({ day: localDateOf(new Date(b.achievedAt)), value: b.values[kind] ?? null }));
  const latest = points.findLast((p) => p.value !== null);
  const now = new Map(recordsOf({ ...e, exerciseId: e.id }).filter((r) => r.current).map((r) => [r.kind, r]));
  return (
    <ScrollView contentContainerStyle={page}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[4], paddingHorizontal: size.gutter }}>
        {figure && <ExerciseFigure spec={figure} pose="end" size={96} />}
        <View style={{ flex: 1 }}>
          <T kind="strong">{muscleName(e.primaryMuscle)}</T>
          {e.secondaryMuscles.length > 0 && <T kind="small" color="textMuted">{e.secondaryMuscles.map(muscleName).join(', ')}</T>}
        </View>
      </View>
      <View style={{ gap: space[3] }}>
        <View style={{ paddingHorizontal: size.gutter }} accessible>
          <T kind="small" color="textMuted">{recordName(kind)}</T>
          <T kind="figureNow">{latest?.value ? f.record(kind, latest.value) : '–'}</T>
          {latest && <T kind="small" color="textMuted">{f.day(latest.day, today())}</T>}
        </View>
        <View style={{ paddingHorizontal: size.gutter }}>
          {points.filter((p) => p.value !== null).length > 1
            ? <LineChart title={recordName(kind)} series={[{ id: kind, label: recordName(kind), points: points.map((p) => p.value), tone: 'now' }]} labels={points.map((p) => f.shortDay(p.day))} format={(n) => f.record(kind, n)} />
            : <T color="textMuted">{t('exercise.one')}</T>}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space[2], paddingHorizontal: size.gutter }}>
          {kinds.map((k) => <Chip key={k} label={recordName(k)} selected={k === kind} onPress={() => setKind(k)} />)}
        </ScrollView>
      </View>
      {now.size > 0 && (
        <ListGroup title={t('exercise.records')}>
          {kinds.flatMap((k) => {
            const r = now.get(k);
            return r ? [<ListRow key={k} title={recordName(k)} detail={f.day(localDateOf(new Date(r.achievedAt)), today())} icon={isImprovement(r) ? 'record' : undefined} value={f.record(k, r.value)} />] : [];
          })}
        </ListGroup>
      )}
      {reps.length > 0 && (
        <ListGroup title={t('exercise.repBests')}>
          {reps.map((r) => <ListRow key={r.reps} title={t('unit.reps', { count: r.reps })} detail={f.day(localDateOf(new Date(r.achievedAt)), today())} value={f.oneKg(r.weight.kg)} />)}
        </ListGroup>
      )}
    </ScrollView>
  );
}

function History({ e }: { e: Exercise }) {
  const { c } = useTheme();
  const router = useRouter();
  const f = useFormat();
  const sessions = sessionsOf(e.id);
  const list = useMemo(() => [...sessions].reverse(), [sessions]);
  const tags = useMemo(() => {
    const out = new Map<string, RecordKind>();
    for (const r of recordsOf({ ...e, exerciseId: e.id })) if (r.setId && isImprovement(r) && !out.has(r.setId)) out.set(r.setId, r.kind);
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- records are worked out from the sessions
  }, [e, sessions]);
  if (!list.length) return <EmptyState icon="history" title={t('exercise.never')} detail={t('exercise.neverHistory')} />;
  return (
    <FlashList
      data={list}
      keyExtractor={(s, i) => `${s.workoutId}-${i}`}
      contentContainerStyle={{ paddingBottom: space[7] }}
      ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      renderItem={({ item: s }) => (
        <View style={{ backgroundColor: c.surface, paddingVertical: space[2] }}>
          <ListRow title={s.title} detail={f.day(s.localDate, today())} onPress={() => router.push({ pathname: '/workouts/[id]', params: { id: s.workoutId } })} />
          <SetList exerciseId={e.id} type={e.type} loadEntry={s.loadEntry} sets={s.sets} records={tags} />
        </View>
      )}
    />
  );
}

type Drawn = Exclude<Exercise['primaryMuscle'], 'cardio' | 'full_body' | 'other'>;

function HowTo({ e }: { e: Exercise }) {
  const { width } = useTheme();
  const figure = figureOf(e.id);
  const picture = Math.min(240, (width - 2 * size.gutter - space[3]) / 2);
  const loads = Object.fromEntries([...e.secondaryMuscles.map((m) => [m, 2]), [e.primaryMuscle, 4]].filter(([m]) => m !== 'cardio' && m !== 'full_body' && m !== 'other')) as Partial<Record<Drawn, 2 | 4>>;
  const muscles = [e.primaryMuscle, ...e.secondaryMuscles].map(muscleName).join(', ');
  return (
    <ScrollView contentContainerStyle={page}>
      {figure && (
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: space[3], paddingHorizontal: size.gutter }}>
          {(['start', 'end'] as const).map((pose) => (
            <View key={pose} accessible accessibilityRole="image" accessibilityLabel={`${e.name}, ${t(`exercise.${pose}`)}`} style={{ gap: space[1] }}>
              <ExerciseFigure spec={figure} pose={pose} size={picture} />
              <T kind="small" color="textMuted" align="center">{t(`exercise.${pose}`)}</T>
            </View>
          ))}
        </View>
      )}
      <ListGroup footer={e.loadEntry === 'per_side' ? t('exercise.perSide') : undefined}>
        <ListRow title={t('exercise.main')} value={muscleName(e.primaryMuscle)} />
        {e.secondaryMuscles.length > 0 && <ListRow title={t('exercise.also')} detail={e.secondaryMuscles.map(muscleName).join(', ')} />}
        <ListRow title={t('exercise.equipment')} value={equipmentName(e.equipment)} />
      </ListGroup>
      {Object.keys(loads).length > 0 && (
        <View accessible accessibilityRole="image" accessibilityLabel={muscles} style={{ flexDirection: 'row', justifyContent: 'center', gap: space[5] }}>
          <BodyDiagram side="front" height={220} loads={loads} label="" />
          <BodyDiagram side="back" height={220} loads={loads} label="" />
        </View>
      )}
    </ScrollView>
  );
}
