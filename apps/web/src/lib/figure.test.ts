import { describe, expect, it } from 'vitest';

import { MOCK_FIGURE, MOCK_FIGURE_LIMITS } from '@/constants';

import { checkFigureFile, fitWithin, prepareFigure } from './figure';

describe('checkFigureFile', () => {
  it.each(MOCK_FIGURE_LIMITS.acceptedTypes)('takes %s', (type) => {
    expect(checkFigureFile({ type, size: 1000 })).toBe('');
  });

  it.each(['image/svg+xml', 'application/pdf', 'image/gif'])('refuses %s', (type) => {
    expect(checkFigureFile({ type, size: 1000 })).toBe(MOCK_FIGURE.wrongType);
  });

  it('refuses a file over the input cap', () => {
    const size = MOCK_FIGURE_LIMITS.maxInputBytes + 1;
    expect(checkFigureFile({ type: 'image/png', size })).toBe(MOCK_FIGURE.tooLarge);
  });
});

describe('fitWithin', () => {
  it('shrinks the long edge and keeps the shape', () => {
    expect(fitWithin(4000, 3000, 2000)).toEqual({ width: 2000, height: 1500 });
    expect(fitWithin(1000, 4000, 2000)).toEqual({ width: 500, height: 2000 });
  });

  it('never enlarges', () => {
    expect(fitWithin(300, 200, 2000)).toEqual({ width: 300, height: 200 });
  });
});

describe('prepareFigure', () => {
  it('returns null for a file the browser cannot read', async () => {
    expect(await prepareFigure(new File(['no'], 'x.png', { type: 'image/png' }))).toBeNull();
  });
});
