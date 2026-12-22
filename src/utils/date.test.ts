import { describe, expect, it } from 'vitest';
import { fmtDate, fmtDateTime } from './date';

describe('date formatting', () => {
  it('keeps calendar dates and formats timestamps in local time', () => {
    expect(fmtDate('2026-05-18')).toBe('2026-05-18');
    const local = new Date(2026, 4, 8, 9, 5);
    expect(fmtDate(local)).toBe('2026-05-08');
    expect(fmtDateTime(local.toISOString())).toBe('2026-05-08 09:05');
  });

  it('shows a dash for missing or unreadable values', () => {
    for (const v of [null, undefined, '', 'nope']) expect(fmtDateTime(v)).toBe('—');
  });
});
