import { isLogged, nextSet, type RecordKind, type Session } from '@log/core';
import { Banner, Button, EmptyState, size, SortList, space, T, useTheme } from '@log/design';
import { randomUUID } from 'expo-crypto';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { AppState, ScrollView, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { settings } from '../../lib/boot';
import { mayExplainAlerts } from '../../lib/alerts';
import { recordName } from '../../lib/format';
import { t } from '../../lib/i18n';
import { notify } from '../../lib/notice';
import { findSet } from '../../lib/editor';
import { seeTip } from '../../lib/tips';
import { NoticeBar } from '../shell/NoticeBar';
import { supersetsOf } from './add';
import { feedback, tickSet, useDesk, useEdit } from './desk';
import { KeypadDock } from './Docks';
import { ExerciseSection, type Actions, type ViewHandle } from './ExerciseSection';
import { Sheets, type Ask } from './Sheets';
import { TipBar } from './TipBar';

export const MAX_SETS = 150;
/** How long the view still follows a set while the rest bar slides in under it. */
const SETTLE_MS = 600;

interface Props {
  session: Session;
  failed: boolean;
  bodyWeightKg: number | null;
  /** Scrolls with the exercises, above the first. */
  top?: ReactNode;
  /** Under "Add exercise". */
  end: ReactNode;
  /** At the bottom while nothing is being typed. */
  dock?: ReactNode;
  ask: Ask | null;
  onAsk: Dispatch<SetStateAction<Ask | null>>;
  onFinish: (endedAt?: number) => void;
  onRoutine?: (update: boolean) => void;
  onDiscard: () => void;
  onWeighed: () => void;
}

/** The exercises of a workout and everything that can be done with them: for the one being logged and for changing an earlier one. */
export function Bench({ session, failed, bodyWeightKg, top, end, dock, ask, onAsk, onFinish, onRoutine, onDiscard, onWeighed }: Props) {
  const { large } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const desk = useDesk();
  const edit = useEdit();
  const [record, setRecord] = useState<{ kind: RecordKind; name: string; at: number } | null>(null);
  /** While sorting: where the list was scrolled to. */
  const [sorting, setSorting] = useState<number | null>(null);
  const supersets = useMemo(() => supersetsOf(session.exercises), [session.exercises]);

  const list = useRef<ScrollViewInstance>(null);
  const content = useRef<ViewHandle>(null);
  const rows = useRef(new Map<string, ViewHandle>());
  const view = useRef({ y: 0, height: 0 });
  /** The person is scrolling: nothing else may move the list then. */
  const moving = useRef(false);
  const following = useRef<{ setId: string; until: number } | null>(null);
  const askedAlerts = useRef(false);

  /** Brings a row into view, with some room around it. */
  const reveal = (setId: string | undefined, above: number = space[7]) => {
    const row = setId && rows.current.get(setId);
    if (!row || !content.current) return;
    row.measureLayout(content.current, (_x, y, _w, h) => {
      const { y: from, height } = view.current;
      if (y - Math.min(above, space[4]) < from) list.current?.scrollTo({ y: Math.max(0, y - above) });
      else if (y + h > from + height - space[4]) list.current?.scrollTo({ y: y + h - height + space[7] });
    });
  };

  const actions = useMemo((): Actions => {
    const { live, editor } = desk;
    const question = (next: Ask) => { editor.close(); onAsk(next); };
    const stopWatch = (setId: string) => { if (live.get().session?.watch?.setId === setId) live.send({ type: 'stop_watch' }); };
    const follow = (setId: string) => {
      const { session: now } = live.get();
      const next = now && !moving.current && settings.get().smartSupersetScroll ? nextSet(now, setId, true) : null;
      if (!next) return;
      following.current = { setId: next, until: Date.now() + SETTLE_MS };
      requestAnimationFrame(() => requestAnimationFrame(() => reveal(next)));
    };
    return {
      place: (id, v) => void (v ? rows.current.set(id, v) : rows.current.delete(id)),
      cell(setId, field) { stopWatch(setId); editor.open(setId, field); },
      tick(id) {
        const { logged, record: broke } = tickSet(desk, id, bodyWeightKg);
        if (!logged) return;
        feedback(!!broke);
        seeTip('numbers');
        if (broke) setRecord({ ...broke, at: Date.now() });
        follow(id);
        if (askedAlerts.current || !live.get().session?.rest) return;
        askedAlerts.current = true;
        void mayExplainAlerts().then((may) => { if (may) onAsk((open) => open ?? { kind: 'alerts' }); });
      },
      mark: (setId) => question({ kind: 'mark', setId }),
      remove(setId) {
        if (editor.get()?.setId === setId) editor.close();
        const hit = findSet(live.get().session, setId);
        if (!hit || !live.send({ type: 'delete_set', setId })) return;
        seeTip('swipe');
        const { exercise, set } = hit;
        if (set.done) notify(t('workout.setRemoved'), () => void live.send({ type: 'restore_set', exerciseId: exercise.id, to: exercise.sets.indexOf(set), set }));
      },
      watch(setId) {
        editor.close();
        live.send(live.get().session?.watch?.setId === setId ? { type: 'stop_watch' } : { type: 'start_watch', setId });
      },
      addSet(exerciseId) {
        editor.close();
        const sets = live.get().session?.exercises.reduce((n, e) => n + e.sets.length, 0) ?? 0;
        if (sets >= MAX_SETS) onAsk({ kind: 'limit' });
        else live.send({ type: 'add_set', exerciseId, setId: randomUUID() });
      },
      menu: (exerciseId) => question({ kind: 'menu', exerciseId }),
      note: (exerciseId) => question({ kind: 'note', exerciseId }),
      pinnedNote: (exerciseId) => question({ kind: 'pinned', exerciseId }),
      rest: (exerciseId) => question({ kind: 'rest', exerciseId }),
      open: (id) => { editor.close(); router.push({ pathname: '/exercises/[id]', params: { id } }); },
      reps(exerciseId) {
        editor.close();
        const e = live.get().session?.exercises.find((x) => x.id === exerciseId);
        if (e) live.send({ type: 'reps_as', exerciseId, range: !e.sets.some((s) => s.range) });
      },
      sort() {
        editor.close();
        if ((live.get().session?.exercises.length ?? 0) < 2) return;
        seeTip('hold');
        setSorting(view.current.y);
      },
    };
  }, [desk, bodyWeightKg, onAsk, router]);

  // Digits typed a moment ago are stored before the system may stop the app.
  useEffect(() => {
    const change = AppState.addEventListener('change', (state) => { if (state !== 'active') desk.editor.flush(); });
    return () => { change.remove(); desk.editor.close(); };
  }, [desk]);

  useEffect(() => {
    if (!record) return;
    const hide = setTimeout(() => setRecord(null), 4000);
    return () => clearTimeout(hide);
  }, [record]);

  // Back from sorting, the list is where it was.
  const sorted = useRef(0);
  useEffect(() => {
    if (sorting !== null) sorted.current = sorting;
    else if (sorted.current) list.current?.scrollTo({ y: sorted.current, animated: false });
  }, [sorting]);

  const editing = edit?.setId;
  useEffect(() => {
    // After the keypad has taken its room.
    const frame = requestAnimationFrame(() => reveal(editing));
    return () => cancelAnimationFrame(frame);
  }, [editing]);

  const settled = () => {
    const next = following.current;
    reveal(desk.editor.get()?.setId ?? (next && next.until > Date.now() ? next.setId : undefined));
  };
  const bottom = sorting !== null
    ? <View style={{ padding: size.gutter, paddingBottom: insets.bottom + space[3] }}><Button label={t('common.done')} full onPress={() => setSorting(null)} /></View>
    : edit ? <KeypadDock session={session} edit={edit} onLog={actions.tick} onPlates={(setId) => { desk.editor.close(); onAsk({ kind: 'plates', setId }); }} /> : dock;
  return (
    <>
      {failed && <View style={{ padding: space[2] }}><Banner kind="error" title={t('workout.full')} onDismiss={desk.live.settle} /></View>}
      <View style={{ flex: 1 }}>
        {sorting !== null ? (
          <View style={{ flex: 1, width: '100%', maxWidth: size.readable, alignSelf: 'center' }}>
            <SortList
              header={<T kind="small" color="textMuted" style={{ paddingHorizontal: size.gutter, paddingVertical: space[3] }}>{t('workout.sort.hint')}</T>}
              items={session.exercises.map((e) => ({ id: e.id, title: e.name, detail: desk.kind === 'routine' ? t('history.sets', { count: e.sets.length }) : t('workout.sort.sets', { done: e.sets.filter((s) => isLogged(s, e.type)).length, count: e.sets.length }), superset: supersets.get(e.id) }))}
              onMove={(id, to) => desk.live.send({ type: 'move_exercise', id, to })}
              onPass={() => { if (settings.get().vibrate) void Haptics.selectionAsync(); }}
            />
          </View>
        ) : (
          <ScrollView
            ref={list}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
            scrollEventThrottle={64}
            onScroll={(e) => { view.current.y = e.nativeEvent.contentOffset.y; }}
            onScrollBeginDrag={() => { moving.current = true; following.current = null; }}
            onScrollEndDrag={() => { moving.current = false; }}
            onMomentumScrollBegin={() => { moving.current = true; }}
            onMomentumScrollEnd={() => { moving.current = false; }}
            onLayout={(e) => { view.current.height = e.nativeEvent.layout.height; settled(); }}
          >
            <View ref={content} collapsable={false} style={{ gap: 10, paddingBottom: space[5] + insets.bottom, width: '100%', maxWidth: size.readable, alignSelf: 'center' }}>
              {top}
              {session.exercises.map((e) => (
                <ExerciseSection
                  key={e.id} exercise={e} sessionId={session.id} startedAt={session.startedAt} routineId={session.routineId} bodyWeightKg={bodyWeightKg}
                  superset={supersets.get(e.id)} edit={edit?.exerciseId === e.id ? edit : null} actions={actions}
                  watch={session.watch && e.sets.some((s) => s.id === session.watch?.setId) ? session.watch : null}
                />
              ))}
              {!session.exercises.length && <EmptyState icon="train" title={t(desk.kind === 'routine' ? 'routine.empty' : 'workout.empty.title')} detail={t(desk.kind === 'routine' ? 'routine.empty.detail' : 'workout.empty.detail')} />}
              <View style={{ paddingHorizontal: size.gutter, gap: space[2] }}>
                <Button label={t('workout.add')} icon="plus" full onPress={() => { desk.editor.close(); router.push({ pathname: '/exercises/pick', params: { desk: desk.kind } }); }} />
                <View style={{ flexDirection: large ? 'column' : 'row', gap: space[2] }}>{end}</View>
              </View>
            </View>
          </ScrollView>
        )}
        {record && (
          <View pointerEvents="box-none" style={{ position: 'absolute', top: space[2], start: space[2], end: space[2] }}>
            <Banner key={record.at} kind="record" title={recordName(record.kind)} detail={record.name} onDismiss={() => setRecord(null)} />
          </View>
        )}
      </View>
      <View>
        <NoticeBar inset={bottom ? 0 : insets.bottom} />
        {desk.kind === 'live' && sorting === null && !edit && <TipBar session={session} inset={bottom ? 0 : insets.bottom} />}
        {bottom}
      </View>
      <Sheets session={session} ask={ask} onAsk={onAsk} onFinish={onFinish} onRoutine={onRoutine} onDiscard={onDiscard} onRemoveSet={actions.remove} onSort={actions.sort} onWeighed={onWeighed} />
    </>
  );
}
