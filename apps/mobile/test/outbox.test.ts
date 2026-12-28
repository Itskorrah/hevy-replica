import { describe, expect, it } from 'vitest';
import { acknowledge, enqueue, pending } from '../db/outbox';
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
});
