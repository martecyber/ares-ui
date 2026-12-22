import { describe, expect, it } from 'vitest';
import { cleanToolVersion } from './toolVersion';

describe('cleanToolVersion', () => {
  it('extracts the version from a sentence', () => {
    expect(cleanToolVersion('Nmap version 7.95 ( https://nmap.org )')).toBe('7.95');
  });
  it('ignores ANSI colour codes around log prefixes', () => {
    expect(cleanToolVersion('[\u001b[34mINF\u001b[0m] Nuclei Engine Version: v3.4.4')).toBe('3.4.4');
  });
  it('shows nothing for banners and lone escape codes', () => {
    for (const raw of ['__', '__    __  __       _  __', '\u001b[1m', '_______', '', null]) {
      expect(cleanToolVersion(raw)).toBeUndefined();
    }
  });
  it('is stable when applied twice', () => {
    expect(cleanToolVersion(cleanToolVersion('testssl 3.0.9'))).toBe('3.0.9');
  });
});
