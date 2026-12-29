import { getMeta, setMeta } from '../db/meta';
import { getStore } from './boot';
import { resource } from './live';

/** Small hints that appear once, at the moment they help. */
export type Tip = 'numbers' | 'swipe' | 'hold' | 'last';

const read = (): Tip[] => JSON.parse(getMeta(getStore(), 'tips_seen') ?? '[]') as Tip[];
export const seenTips = resource(read);
export function seeTip(tip: Tip): void {
  if (seenTips.get().includes(tip)) return;
  setMeta(getStore(), 'tips_seen', JSON.stringify([...read(), tip]));
  seenTips.refresh();
}
export function showTipsAgain(): void {
  setMeta(getStore(), 'tips_seen', '[]');
  seenTips.refresh();
}
