/** How list state is written into, and read back from, the query string. */
export interface SearchState { mode: 'basic' | 'aql'; value: string }
type Query = Record<string, unknown>;

const isSearch = (v: unknown): v is SearchState =>
  !!v && typeof v === 'object' && !Array.isArray(v) && 'mode' in v && 'value' in v;

const strings = (v: unknown): string[] =>
  (Array.isArray(v) ? v : [v]).filter((x): x is string => typeof x === 'string' && x !== '');

/**
 * The value `query` holds for `key`, shaped like `initial`, or undefined when it holds nothing usable.
 * A search has no key of its own: it is `q` (basic) or `aql`. Pages are 1-based in the URL.
 */
export function readParam(query: Query, key: string, initial: unknown): unknown {
  if (isSearch(initial)) {
    const aql = strings(query.aql)[0];
    if (aql) return { mode: 'aql', value: aql };
    const q = strings(query.q)[0];
    return q ? { mode: 'basic', value: q } : undefined;
  }
  const values = strings(query[key]);
  if (!values.length) return undefined;
  if (Array.isArray(initial)) return values;
  if (typeof initial === 'boolean') return values[0] === '1';
  if (typeof initial === 'number') {
    const n = Number(values[0]);
    if (!Number.isInteger(n) || n < 1) return undefined;
    return key.toLowerCase().endsWith('page') ? n - 1 : n;
  }
  return values[0];
}

/** `query` with `key` set to `value`, or without it when the value is the default. */
export function writeParam(query: Query, key: string, value: unknown, initial: unknown): Query {
  const out = { ...query };
  if (isSearch(value)) {
    delete out.q;
    delete out.aql;
    if (value.value) out[value.mode === 'aql' ? 'aql' : 'q'] = value.value;
    return out;
  }
  delete out[key];
  if (value === null || value === undefined || value === '') return out;
  if (JSON.stringify(value) === JSON.stringify(initial)) return out;
  if (Array.isArray(value)) {
    if (value.length) out[key] = value.map(String);
  } else if (typeof value === 'boolean') {
    out[key] = value ? '1' : '0';
  } else if (typeof value === 'number') {
    out[key] = String(key.toLowerCase().endsWith('page') ? value + 1 : value);
  } else {
    out[key] = String(value);
  }
  return out;
}
