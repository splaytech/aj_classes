import { describe, expect, it } from 'vitest';

import { formatCents, parseDollars } from './money';

describe('parseDollars', () => {
  it.each([
    ['330', 33000],
    ['330.5', 33050],
    ['330.05', 33005],
    ['$1,320.00', 132000],
    [' 0.99 ', 99],
  ])('reads %s as %i cents', (text, cents) => {
    expect(parseDollars(text)).toBe(cents);
  });

  it.each(['', 'abc', '-5', '12.345', '1.2.3', '$'])('refuses "%s"', (text) => {
    expect(parseDollars(text)).toBeNull();
  });
});

describe('formatCents', () => {
  it('shows dollars and cents', () => {
    expect(formatCents(33000)).toBe('$330.00');
    expect(formatCents(99)).toBe('$0.99');
  });
});
