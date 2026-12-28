import { describe, expect, it } from 'vitest';
import { acknowledge, enqueue, hold, pending, release } from '../db/outbox';
import { testStore } from './helpers';

const kinds = (rows: { kind: string; entityKey: string }[]) => rows.map((r) => `${r.kind}:${r.entityKey}`);

describe('outbox', () => {
  it('keeps one row per item, in the order the items first appeared', () => {
    const store = testStore();
    enqueue(store, 'exercise', 'e1', 'upsert');
    enqueue(store, 'workout', 'w1', 'upsert');
    enqueue(store, 'exercise', 'e1', 'upsert');
    expect(kinds(pending(store))).toEqual(['exercise:e1', 'workout:w1']);
  });
  it('gives a changed item a new mutation id, or a resend would return the old answer', () => {
    const store = testStore();
    enqueue(store, 'workout', 'w1', 'upsert');
    const first = pending(store)[0]!.mutationId;
    enqueue(store, 'workout', 'w1', 'delete');
    const row = pending(store)[0]!;
    expect(row.mutationId).not.toBe(first);
    expect(row.op).toBe('delete');
  });
  it('does not forget an edit made while the older one was on its way', () => {
    const store = testStore();
    enqueue(store, 'workout', 'w1', 'upsert');
    const sent = pending(store)[0]!;
    enqueue(store, 'workout', 'w1', 'upsert');
    acknowledge(store, sent, 7);
    expect(kinds(pending(store))).toEqual(['workout:w1']);
    expect(pending(store)[0]!.baseRev).toBe(7);
  });
  it('drops an acknowledged row', () => {
    const store = testStore();
    enqueue(store, 'workout', 'w1', 'upsert');
    acknowledge(store, pending(store)[0]!, 3);
    expect(pending(store)).toEqual([]);
  });
  it('holds an upload until it is released or the time is up (decision D29)', () => {
    const store = testStore();
    enqueue(store, 'workout', 'w1', 'upsert', { holdMs: 600_000 });
    enqueue(store, 'routine', 'r1', 'upsert');
    expect(kinds(pending(store))).toEqual(['routine:r1']);
    release(store, 'workout', 'w1');
    expect(kinds(pending(store))).toEqual(['workout:w1', 'routine:r1']);
    hold(store, 'workout', 'w1', 600_000);
    store.clock.now += 600_001;
    expect(kinds(pending(store))).toEqual(['workout:w1', 'routine:r1']);
  });
  it('keeps the hold when the workout is edited on the saved screen', () => {
    const store = testStore();
    enqueue(store, 'workout', 'w1', 'upsert', { holdMs: 600_000 });
    enqueue(store, 'workout', 'w1', 'upsert');
    expect(pending(store)).toEqual([]);
  });
});
