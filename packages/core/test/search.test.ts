import { describe, expect, it } from 'vitest';
import { closest, search, type Searchable } from '../src/index.ts';

const x = (name: string, aliases: string[] = [], words: string[] = [], uses = 0): Searchable<string> => ({ item: name, name, aliases, words, uses });
const list = [
  x('Barbell bench press', ['flat bench'], ['Chest', 'Barbell']),
  x('Close-grip bench press', [], ['Triceps', 'Barbell']),
  x('Overhead press', ['military press', 'OHP'], ['Shoulders', 'Barbell']),
  x('Dumbbell curl', ['biceps curl'], ['Biceps', 'Dumbbell'], 9),
  x('Barbell curl', [], ['Biceps', 'Barbell']),
];

describe('search', () => {
  it('keeps everything when nothing is typed', () => expect(search(list, '  ')).toHaveLength(5));
  it.each([
    ['bench', 'Barbell bench press'],
    ['benhc', 'Barbell bench press'],
    ['bench pres close', 'Close-grip bench press'],
    ['military', 'Overhead press'],
    ['ohp', 'Overhead press'],
    ['shoulder', 'Overhead press'],
    ['dumbell', 'Dumbbell curl'],
    ['CURL', 'Dumbbell curl'],
  ])('"%s" finds %s first', (query, first) => expect(search(list, query)[0]).toBe(first));
  it('needs every word', () => expect(search(list, 'bench curl')).toEqual([]));
  it('offers what comes near when nothing is found', () => {
    expect(search(list, 'dumbbell press machine')).toEqual([]);
    expect(closest(list, 'barbel bnech prss xyz', 1)).toEqual(['Barbell bench press']);
    expect(closest(list, 'overhaed squat', 2)[0]).toBe('Overhead press');
    expect(closest(list, 'qqqq', 5)).toEqual([]);
    expect(closest(list, ' ', 5)).toEqual([]);
  });
  it('does not guess from two letters', () => expect(search(list, 'xq')).toEqual([]));
});
