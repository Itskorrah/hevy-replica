import en from '../i18n/en.json';

export type TextKey = keyof typeof en;
export type TextVars = Record<string, string | number>;

const strings: Record<string, string> = en;

/** The app's words. A key with a `_one` twin takes it when `count` is 1. */
export function t(key: TextKey, vars?: TextVars): string {
  const one = vars?.count === 1 ? strings[`${key}_one`] : undefined;
  return (one ?? strings[key] ?? key).replace(/\{(\w+)\}/g, (_, name: string) => String(vars?.[name] ?? ''));
}
