/** "Newest added" (createdAt) or the record's own date, newest first either way. */
export type NewestSort = 'added' | 'date';

const time = (v: unknown) => {
  const t = v ? new Date(v as string).getTime() : 0;
  return Number.isNaN(t) ? 0 : t;
};

/** Sorts a copy, newest first: by when it was added, or by `dateKey`; ties fall back to the other. */
export function sortNewest<T extends { createdAt?: unknown }>(list: T[], mode: NewestSort, dateKey: keyof T): T[] {
  const added = (x: T) => time(x.createdAt);
  const dated = (x: T) => time(x[dateKey]);
  const [first, second] = mode === 'added' ? [added, dated] : [dated, added];
  return [...list].sort((a, b) => first(b) - first(a) || second(b) - second(a));
}
