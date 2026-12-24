// Activity loads newest first, PAGE_SIZE at a time, up to MAX_PAGES. Each page
// starts strictly after the last row of the page before it, ordered by
// (created_at, id), so ties on created_at are never skipped or repeated.
export const PAGE_SIZE = 50;
export const MAX_PAGES = 6;

export type Cursor = { at: string; id: string };

// Values are quoted for PostgREST's `or` syntax; quotes/backslashes can't
// appear in timestamps or uuids, so they're dropped rather than escaped.
const quoted = (v: string) => `"${v.replace(/["\\]/g, "")}"`;

/** PostgREST `or` filter for rows after `c` in newest-first order. */
export function olderThan(c: Cursor): string {
  return `created_at.lt.${quoted(c.at)},and(created_at.eq.${quoted(c.at)},id.lt.${quoted(c.id)})`;
}

/** The cursor for the page after `last`, or undefined when there's no more (or the cap is reached). */
export function nextCursor<T extends { created_at: string; id: string }>(
  last: T[],
  all: T[][],
): Cursor | undefined {
  const end = last[last.length - 1];
  if (!end || last.length < PAGE_SIZE || all.length >= MAX_PAGES) return undefined;
  return { at: end.created_at, id: end.id };
}

/** First copy of each id, order kept. */
export function uniqueById<T extends { id: string }>(rows: T[]): T[] {
  const seen = new Set<string>();
  return rows.filter((r) => {
    if (seen.has(r.id)) return false;
    seen.add(r.id);
    return true;
  });
}
