import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { cleanZip } from './zip';

describe('ZIP codes', () => {
  it('accepts only 5 digits', () => {
    expect(cleanZip(' 90292 ')).toBe('90292');
    expect(cleanZip('9029')).toBeNull();
    expect(cleanZip('abcde')).toBeNull();
  });
  it('knows LA ZIP codes', () => {
    const t = JSON.parse(readFileSync(new URL('../../public/zip-ca.json', import.meta.url), 'utf8'));
    expect(t['90292'][0]).toBeCloseTo(33.98, 1);
    expect(t['90012'][1]).toBeCloseTo(-118.24, 1);
    expect(Object.keys(t).length).toBeGreaterThan(1500);
  });
});
