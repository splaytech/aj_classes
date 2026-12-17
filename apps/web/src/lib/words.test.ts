import { describe, expect, it } from 'vitest';

import { countWords } from './words';

describe('countWords', () => {
  it('counts words across spaces and line breaks', () => {
    expect(countWords('  Once upon\n\na time.  ')).toBe(4);
  });

  it('is 0 for a blank answer', () => {
    expect(countWords(' \n\t ')).toBe(0);
  });
});
