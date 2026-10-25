import { afterEach, describe, expect, it, vi } from 'vitest';

import { WORK_FILE_LIMITS } from '@/constants';

import { fitWithin, prepareWorkPhoto } from './photo';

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

describe('prepareWorkPhoto', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('paints the canvas white before drawing, so transparent PNGs don’t turn black', async () => {
    const calls: string[] = [];
    const context = {
      fillStyle: '',
      fillRect: vi.fn(() => calls.push(`fill ${context.fillStyle}`)),
      drawImage: vi.fn(() => calls.push('draw')),
    };
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn(async () => ({ width: 4000, height: 3000, close: vi.fn() })),
    );
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      context as unknown as CanvasRenderingContext2D,
    );
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) =>
      callback(new Blob(['jpeg'], { type: 'image/jpeg' })),
    );

    const blob = await prepareWorkPhoto(new File(['png'], 'scan.png', { type: 'image/png' }));

    expect(calls).toEqual([`fill ${WORK_FILE_LIMITS.imageBackground}`, 'draw']);
    expect(context.fillRect).toHaveBeenCalledWith(0, 0, 2000, 1500);
    expect(blob?.type).toBe('image/jpeg');
  });
});
