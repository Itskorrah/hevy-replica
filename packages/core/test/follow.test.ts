import { describe, expect, it } from 'vitest';
import { followLater } from '../src/follow.ts';
import { kg, open } from './fixtures.ts';

const weights = (sets: ReturnType<typeof open>[]) => sets.map((s) => s.weight?.kg ?? null);
const change = (sets: ReturnType<typeof open>[], from: number | null, to: number) =>
  followLater(sets.map((s, i) => (i === 0 ? { ...s, weight: kg(to) } : s)), sets[0]!.id, 'weight', from === null ? null : kg(from));

describe('later sets follow (decision D30)', () => {
  it('changes later unticked sets that held the same carried value', () => {
    expect(weights(change([open({ weight: 80 }), open({ weight: 80 }), open({ weight: 80 })], 80, 82.5))).toEqual([82.5, 82.5, 82.5]);
  });
  it('leaves sets that held something else', () => {
    expect(weights(change([open({ weight: 80 }), open({ weight: 85 }), open({ weight: 80 })], 80, 82.5))).toEqual([82.5, 85, 82.5]);
  });
  it('never changes a ticked set', () => {
    expect(weights(change([open({ weight: 80 }), open({ weight: 80, done: true })], 80, 82.5))).toEqual([82.5, 80]);
  });
  it('never changes a set with a routine target of its own', () => {
    expect(weights(change([open({ weight: 80 }), open({ weight: 80, target: true })], 80, 82.5))).toEqual([82.5, 80]);
  });
  it('fills empty sets when the first value is typed', () => {
    expect(weights(change([open({}), open({}), open({})], null, 60))).toEqual([60, 60, 60]);
  });
  it('keeps warm-ups and drop sets apart from working sets', () => {
    expect(weights(change([open({ type: 'warmup', weight: 40 }), open({ weight: 40 })], 40, 50))).toEqual([50, 40]);
    expect(weights(change([open({ weight: 60 }), open({ type: 'drop', weight: 60 }), open({ type: 'failure', weight: 60 })], 60, 65))).toEqual([65, 60, 65]);
  });
  it('does not look backwards', () => {
    const sets = [open({ weight: 80 }), open({ weight: 85 })];
    const edited = [sets[0]!, { ...sets[1]!, weight: kg(80) }];
    expect(weights(followLater(edited, edited[1]!.id, 'weight', kg(85)))).toEqual([80, 80]);
  });
  it('returns the same objects when nothing follows', () => {
    const sets = [open({ weight: 80 }), open({ weight: 85 })];
    expect(followLater(sets, sets[0]!.id, 'weight', kg(80))[1]).toBe(sets[1]);
  });
});
