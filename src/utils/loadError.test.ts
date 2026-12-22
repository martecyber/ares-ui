import { describe, expect, it } from 'vitest';
import { toLoadError } from './loadError';

describe('toLoadError', () => {
  it('marks a refusal as not retryable', () => {
    expect(toLoadError({ response: { status: 403, data: {} } }).forbidden).toBe(true);
  });

  it('passes on the server’s explanation', () => {
    expect(toLoadError({ response: { status: 400, data: { detail: 'Unknown field' } } }))
      .toEqual({ forbidden: false, message: 'Unknown field' });
  });

  it('names the status when the server explains nothing', () => {
    expect(toLoadError({ response: { status: 500, data: '' } }).message).toContain('500');
  });

  it('tells a silent server apart from an error reply', () => {
    expect(toLoadError(new Error('Network Error')).message).toContain('didn’t respond');
  });
});
