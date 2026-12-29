/** Something that can be found by typing, forgivingly. */
export interface Searchable<T> {
  item: T;
  name: string;
  /** Other names. */
  aliases: string[];
  /** Muscles and equipment, as the person reads them. */
  words: string[];
  /** How often it was used. Decides between equal matches. */
  uses?: number;
}

const tokens = (text: string): string[] =>
  text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/** Typing errors between two words: a wrong, missing or extra letter, or two swapped. Stops counting above `max`. */
function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let before: number[] = [];
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1];
      let d = Math.min((row[j - 1] ?? 0) + (same ? 0 : 1), (row[j] ?? 0) + 1, (next[j - 1] ?? 0) + 1);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, (before[j - 2] ?? 0) + 1);
      next.push(d);
    }
    before = row;
    row = next;
  }
  return row[b.length] ?? max + 1;
}

/** 0 for no match, 4 for the same word. */
function closeness(typed: string, word: string): number {
  if (word === typed) return 4;
  if (word.startsWith(typed)) return 3;
  if (typed.length >= 3 && word.includes(typed)) return 2;
  const allowed = typed.length >= 7 ? 2 : typed.length >= 4 ? 1 : 0;
  // Compared with the start of the word as well, because the word is often still being typed.
  if (allowed && Math.min(distance(typed, word, allowed), distance(typed, word.slice(0, typed.length), allowed)) <= allowed) return 1;
  return 0;
}

/** What someone may have meant when nothing was found: the names most like what was typed, or that share a word with it. */
export function closest<T>(list: Searchable<T>[], query: string, max: number): T[] {
  const typed = tokens(query).filter((word) => word.length > 1);
  if (!typed.length) return [];
  const likeness = (a: string, b: string) => 1 - distance(a, b, Math.max(a.length, b.length)) / Math.max(a.length, b.length);
  return list
    .map((x) => {
      const words = [x.name, ...x.aliases, ...x.words].flatMap(tokens);
      return { ...x, score: typed.reduce((sum, word) => sum + Math.max(0, ...words.map((w) => likeness(word, w))), 0) / typed.length };
    })
    .filter((x) => x.score >= 0.5)
    .sort((a, b) => b.score - a.score || (b.uses ?? 0) - (a.uses ?? 0) || a.name.length - b.name.length || a.name.localeCompare(b.name))
    .slice(0, max).map((x) => x.item);
}

/** Every typed word has to be found somewhere. Best matches first. */
export function search<T>(list: Searchable<T>[], query: string): T[] {
  const typed = tokens(query);
  if (!typed.length) return list.map((x) => x.item);
  const found = list.flatMap((x) => {
    const fields: [string[], number][] = [[tokens(x.name), 3], [x.aliases.flatMap(tokens), 2], [x.words.flatMap(tokens), 1]];
    let score = 0;
    for (const word of typed) {
      const best = Math.max(0, ...fields.flatMap(([words, weight]) => words.map((w) => closeness(word, w) * weight)));
      if (!best) return [];
      score += best;
    }
    return [{ ...x, score }];
  });
  return found.sort((a, b) => b.score - a.score || (b.uses ?? 0) - (a.uses ?? 0) || a.name.length - b.name.length || a.name.localeCompare(b.name)).map((x) => x.item);
}
