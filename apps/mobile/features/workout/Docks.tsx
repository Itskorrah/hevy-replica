import { matchPrevious, type Rest, type Session } from '@log/core';
import { clock, Keypad, RestBar, secondsLeft, stepFor, useNow, useTheme, type KeypadHint, type Rpe } from '@log/design';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { library, live } from '../../lib/data';
import { findSet, type Edit } from '../../lib/editor';
import { t } from '../../lib/i18n';
import { useFormat } from '../../lib/use';
import { lastSets } from './add';
import { editor } from './editor';

/** The rest between sets, and nothing once it is over. */
export function RestDock({ rest }: { rest: Rest }) {
  const insets = useSafeAreaInsets();
  const now = useNow(true);
  if (rest.endsAt <= now) return null;
  return <RestBar startedAt={rest.startedAt} endsAt={rest.endsAt} bottomInset={insets.bottom} onAdjust={(seconds) => live.send({ type: 'adjust_rest', seconds })} onSkip={() => live.send({ type: 'skip_rest' })} />;
}

export function KeypadDock({ session, edit, onLog }: { session: Session; edit: Edit; onLog: (setId: string) => void }) {
  const { c } = useTheme();
  const f = useFormat();
  const insets = useSafeAreaInsets();
  const resting = !!session.rest;
  const now = useNow(resting, 500);
  const hit = findSet(session, edit.setId);
  if (!hit) return null;
  const { exercise: e, set } = hit;
  const { field } = edit;
  const unit = field === 'distance' ? f.distanceUnitFor(e.type) : f.weightUnit;
  const title =
    field === 'weight' ? t(e.loadEntry === 'per_side' ? 'keypad.perHand' : e.type === 'bodyweight_plus' ? 'keypad.added' : e.type === 'bodyweight_minus' ? 'keypad.assist' : 'keypad.unit', { unit })
    : field === 'distance' ? unit
    : field === 'count' ? t(library.get().byId.get(e.exerciseId)?.metric === 'floors' ? 'keypad.floors' : 'keypad.steps')
    : t(`keypad.${field}`);
  const last = matchPrevious(e.sets, lastSets(e.exerciseId, session.routineId))[e.sets.indexOf(set)];
  const hints: KeypadHint[] = last ? [{ label: t('keypad.last', { value: f.set(last, e.type) }), onPress: () => editor.fill(last) }] : [];
  const next = editor.after(edit);
  return (
    <View style={{ paddingBottom: insets.bottom, backgroundColor: c.bg }}>
      <Keypad
        field={field} title={title} decimal={f.decimal} step={stepFor(field === 'rpe' ? 'reps' : field, unit)} hints={hints}
        rpe={set.rpe as Rpe | null} onRpe={(v) => editor.rate(v)}
        rest={session.rest && session.rest.endsAt > now ? clock(secondsLeft(session.rest.endsAt, now)) : undefined}
        onKey={editor.press}
        onNext={next ? () => editor.open(edit.setId, next) : undefined}
        onLog={() => (set.done ? editor.close() : onLog(set.id))}
        logLabel={set.done ? t('common.done') : undefined}
        onClose={editor.close}
      />
    </View>
  );
}
