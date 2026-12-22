/** True when every word of the query appears in one of the values. */
export function matchesSearch(query: string, ...values: (string | null | undefined)[]): boolean {
  const haystack = values.filter(Boolean).join(' ').toLowerCase();
  return query.toLowerCase().split(/\s+/).every((word) => haystack.includes(word));
}

/** Searching or sorting has to see every row, not only the page on screen. */
export const ALL_ROWS = 500;
