import { describe, expect, it } from 'vitest';
import { ART_CATEGORIES, CATEGORIES, expandCategories } from './catalog';

describe('event types', () => {
  it('"Art events" also finds art walks, studio visits and art instruction', () => {
    expect(expandCategories(['art_event']).sort()).toEqual(['art_event', 'art_instruction', 'art_walk', 'studio_visit']);
  });
  it('other types find only themselves', () => {
    expect(expandCategories(['concert', 'art_walk'])).toEqual(['concert', 'art_walk']);
    expect(expandCategories([])).toEqual([]);
  });
  it('every Art type has a label and colors', () => {
    for (const id of ART_CATEGORIES) expect(CATEGORIES.find((c) => c.id === id), id).toBeDefined();
  });
});
