import { expect, test } from 'vitest';
import { ALL_SCROLL_IDS, SECRET_SCROLLS } from '../../data/scrolls';
import { scrollPairs } from '../scrollPairs';

test.each(ALL_SCROLL_IDS)('%s shows two accessible, mutually compatible partners', id => {
  const partners = scrollPairs(id);
  expect(new Set(partners.map(p => p.id)).size).toBe(2);
  for (const partner of partners) {
    expect(partner.id).not.toBe(id);
    expect(ALL_SCROLL_IDS).toContain(partner.id);
    if (SECRET_SCROLLS[id].category !== 'art') {
      expect(SECRET_SCROLLS[partner.id].category).not.toBe(SECRET_SCROLLS[id].category);
    }
    expect(scrollPairs(partner.id)).toContainEqual({ id, note: partner.note });
  }
});
