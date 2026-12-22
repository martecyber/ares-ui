import { describe, expect, it } from 'vitest';
import { readParam, writeParam } from './urlState';

describe('list state in the URL', () => {
  it('writes pages 1-based and leaves the first page out', () => {
    expect(writeParam({}, 'page', 2, 0)).toEqual({ page: '3' });
    expect(writeParam({ page: '3' }, 'page', 0, 0)).toEqual({});
    expect(readParam({ page: '3' }, 'page', 0)).toBe(2);
  });

  it('ignores a page that is not a positive number', () => {
    for (const page of ['0', '-4', 'abc', '1.5', '']) expect(readParam({ page }, 'page', 0)).toBeUndefined();
  });

  it('keeps multi-value filters, whether the URL holds one or several', () => {
    expect(readParam({ status: 'new' }, 'status', [])).toEqual(['new']);
    expect(readParam({ status: ['new', 'fixed'] }, 'status', [])).toEqual(['new', 'fixed']);
    expect(writeParam({ status: 'new' }, 'status', [], [])).toEqual({});
  });

  it('holds a basic search in q and an AQL one in aql, never both', () => {
    const empty = { mode: 'basic', value: '' };
    expect(writeParam({ q: 'log4j' }, 'search', { mode: 'aql', value: 'priority == P0' }, empty)).toEqual({ aql: 'priority == P0' });
    expect(readParam({ aql: 'priority == P0' }, 'search', empty)).toEqual({ mode: 'aql', value: 'priority == P0' });
    expect(writeParam({ aql: 'x' }, 'search', empty, empty)).toEqual({});
  });

  it('leaves parameters it does not own', () => {
    expect(writeParam({ cve: 'CVE-1' }, 'page', 1, 0)).toEqual({ cve: 'CVE-1', page: '2' });
  });
});
