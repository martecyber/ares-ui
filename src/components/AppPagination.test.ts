import { describe, expect, it } from 'vitest';

// The pager's first, last and page-number controls all emit `go`; a use that ignores it leaves them dead.
const sources = import.meta.glob('../**/*.vue', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

describe('AppPagination', () => {
  it('is wired for jumping wherever it is used', () => {
    const unwired = Object.entries(sources).flatMap(([file, source]) =>
      [...source.matchAll(/<AppPagination\b(?:[^>"]|"[^"]*")*\/>/g)].filter((m) => !m[0].includes('@go=')).map(() => file));
    expect(unwired).toEqual([]);
  });
});
