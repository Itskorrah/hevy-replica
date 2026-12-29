import { describe, expect, it } from 'vitest';
import { linkParts } from '../src/logic/links.ts';

const urls = (text: string) => linkParts(text).flatMap((p) => (p.url ? [p.url] : []));

describe('links in notes', () => {
  it('finds addresses with and without https', () => {
    expect(urls('Form: https://example.org/a?b=1#c and www.example.org')).toEqual(['https://example.org/a?b=1#c', 'https://www.example.org']);
  });
  it('leaves the punctuation around them alone', () => {
    expect(linkParts('See https://example.org/x.')).toEqual([{ text: 'See ' }, { text: 'https://example.org/x', url: 'https://example.org/x' }, { text: '.' }]);
    expect(urls('(https://example.org/x)')).toEqual(['https://example.org/x']);
    expect(urls('https://example.org/a_(b)')).toEqual(['https://example.org/a_(b)']);
  });
  it('opens nothing but web pages', () => {
    expect(urls('javascript:alert(1) file:///etc tel:112 https:// www.')).toEqual([]);
  });
  it('keeps every character', () => {
    for (const text of ['', 'plain', 'a https://b.cc c www.d.ee, f', '\nhttps://b.cc\n']) expect(linkParts(text).map((p) => p.text).join('')).toBe(text);
  });
});
