import en from './en.json';

export type StringKey = keyof typeof en;
export type Vars = Record<string, string | number>;
export type Translate = (key: StringKey, vars?: Vars) => string;

/** English fallback. The app passes its own translator to ThemeProvider. */
export const translateEn: Translate = (key, vars) =>
  en[key].replace(/\{(\w+)\}/g, (_, name: string) => String(vars?.[name] ?? ''));
