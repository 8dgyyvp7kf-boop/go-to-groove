import { describe, expect, it } from 'vitest';
import { fitWithin, imageProblem } from './image';

describe('event images', () => {
  it('shrinks the longest side and keeps the shape', () => {
    expect(fitWithin(4000, 3000, 1600)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(1080, 1920, 1600)).toEqual({ width: 900, height: 1600 });
  });
  it('never enlarges small images', () => {
    expect(fitWithin(800, 600, 1600)).toEqual({ width: 800, height: 600 });
  });
  it('accepts photos and refuses other files', () => {
    expect(imageProblem({ type: 'image/jpeg', size: 3_000_000 })).toBe('');
    expect(imageProblem({ type: 'image/heic', size: 3_000_000 })).toBe('');
    expect(imageProblem({ type: 'application/pdf', size: 1000 })).toMatch(/JPG/);
    expect(imageProblem({ type: 'image/png', size: 30_000_000 })).toMatch(/20 MB/);
  });
});
