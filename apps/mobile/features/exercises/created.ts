let created: string | null = null;
export const rememberCreated = (id: string): void => { created = id; };
/** The exercise that was made since this was last asked, so that the picker can tick it. */
export function takeCreated(): string | null {
  const id = created;
  created = null;
  return id;
}
