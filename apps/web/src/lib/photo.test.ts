import { describe, expect, it } from 'vitest';

import { fitWithin } from './photo';

describe('fitWithin (AC-2.5)', () => {
  it('shrinks a 12 MP phone photo so its long edge is 2000 px', () => {
    expect(fitWithin(4032, 3024, 2000)).toEqual({ width: 2000, height: 1500 });
  });

  it('shrinks a portrait photo by its height', () => {
    expect(fitWithin(3024, 4032, 2000)).toEqual({ width: 1500, height: 2000 });
  });

  it('never enlarges a small image', () => {
    expect(fitWithin(1000, 800, 2000)).toEqual({ width: 1000, height: 800 });
  });

  it('rounds to whole pixels', () => {
    expect(fitWithin(3001, 2001, 2000)).toEqual({ width: 2000, height: 1334 });
  });
});
