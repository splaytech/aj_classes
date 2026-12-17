import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MOCK_CLOCK } from '@/constants';

import { MockCountdown } from './MockCountdown';

describe('MockCountdown', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-17T10:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows days, hours, minutes and seconds left, and a name in words for screen readers', () => {
    render(<MockCountdown until="2026-12-18T14:32:10Z" label={MOCK_CLOCK.opensIn} />);

    const clock = screen.getByRole('timer');
    expect(clock).toHaveAttribute('aria-label', 'Opens in 1 day 4 hours 32 minutes');
    expect(clock).toHaveTextContent('01');
    expect(clock).toHaveTextContent('04');
    expect(clock).toHaveTextContent('32');
    expect(clock).toHaveTextContent('10');
    expect(clock).toHaveTextContent(MOCK_CLOCK.seconds);
  });

  it('ticks down every second', () => {
    render(<MockCountdown until="2026-12-17T10:01:00Z" label={MOCK_CLOCK.closesIn} />);
    expect(screen.getByRole('timer')).toHaveTextContent('00');

    act(() => {
      vi.advanceTimersByTime(5000);
    });

    // 60 s - 5 s = 55 s left.
    expect(screen.getByRole('timer')).toHaveTextContent('55');
  });

  it('is gone once the moment has passed', () => {
    const { container } = render(
      <MockCountdown until="2026-12-17T09:59:00Z" label={MOCK_CLOCK.closesIn} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
