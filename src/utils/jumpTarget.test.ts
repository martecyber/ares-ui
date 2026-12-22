import { describe, expect, it } from 'vitest';
import { jumpTarget } from './jumpTarget';

const codes = ['ACME-ASSESS-26-02', 'ACME-ASSESS-26-0'];

describe('jumping to a code', () => {
  it('finds projects and their findings, whatever the case', () => {
    expect(jumpTarget('acme-assess-26-02', codes)).toBe('/organizations/acme/projects/assess-26-02');
    expect(jumpTarget(' ACME-ASSESS-26-02-7 ', codes)).toBe('/organizations/acme/projects/assess-26-02/findings/7');
  });

  it('ignores what is not a code', () => {
    for (const v of ['', 'dashboard', 'ACME-ASSESS-26-02-x', 'OTHER-1']) expect(jumpTarget(v, codes)).toBeNull();
  });
});
