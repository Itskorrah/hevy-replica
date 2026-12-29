import { AccessibilityInfo } from 'react-native';
import { t } from './i18n';
import { resource } from './live';

export interface Notice { key: number; text: string; undo?: () => void }
let now: Notice | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;

/** One quiet line at the bottom of whatever screen is open. */
export const notice = resource(() => now);
export function dismissNotice(): void {
  clearTimeout(timer);
  now = null;
  notice.refresh();
}

/** Says what happened, and offers the way back for a few seconds. */
export function notify(text: string, undo?: () => void): void {
  clearTimeout(timer);
  now = { key: (now?.key ?? 0) + 1, text, undo: undo && (() => { dismissNotice(); undo(); }) };
  notice.refresh();
  void AccessibilityInfo.isScreenReaderEnabled().then((reads) => {
    if (reads) AccessibilityInfo.announceForAccessibility(undo ? `${text}. ${t('common.undo')}` : text);
    timer = setTimeout(dismissNotice, reads ? 15_000 : 5000);
  });
}
