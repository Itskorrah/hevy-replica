import type { Session } from '@log/core';
import { Banner, space } from '@log/design';
import { View } from 'react-native';
import { t, type TextKey } from '../../lib/i18n';
import { useResource } from '../../lib/live';
import { notice } from '../../lib/notice';
import { seenTips, seeTip, type Tip } from '../../lib/tips';

/** Which hint helps now, one at a time and in the order people need them. */
function tipFor(s: Session, seen: Tip[]): Tip | undefined {
  const sets = s.exercises.flatMap((e) => e.sets);
  const done = sets.filter((x) => x.done).length;
  const fits: Record<Tip, boolean> = { numbers: sets.length > 0 && done === 0, last: done === 1, swipe: done >= 3, hold: done >= 3 && s.exercises.length >= 3 };
  return (['numbers', 'last', 'swipe', 'hold'] as const).find((tip) => fits[tip] && !seen.includes(tip));
}

/** A hint above the bottom edge. It goes away for good once it was closed, or once the person did what it says. */
export function TipBar({ session, inset }: { session: Session; inset: number }) {
  const tip = tipFor(session, useResource(seenTips));
  // An undo is more urgent.
  if (useResource(notice) || !tip) return null;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', bottom: '100%', marginBottom: space[2] + inset, start: space[2], end: space[2] }}>
      <Banner key={tip} kind="info" from="bottom" title={t(`tip.${tip}` as TextKey)} onDismiss={() => seeTip(tip)} />
    </View>
  );
}
