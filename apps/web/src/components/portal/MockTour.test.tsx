import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { MOCK_TOUR } from '@/constants';
import { setupUser } from '@/test/user';

import { MockTour } from './MockTour';

describe('MockTour', () => {
  it('walks through every step with a practice question, then closes', async () => {
    const user = setupUser();
    render(<MockTour />);

    await user.click(screen.getByRole('button', { name: MOCK_TOUR.open }));
    expect(screen.getByRole('dialog', { name: MOCK_TOUR.title })).toBeVisible();
    await user.click(screen.getByRole('radio', { name: /8/ }));
    expect(screen.getByRole('radio', { name: /8/ })).toBeChecked();

    for (const [index, step] of MOCK_TOUR.steps.entries()) {
      expect(screen.getByText(step.title)).toBeInTheDocument();
      const last = index === MOCK_TOUR.steps.length - 1;
      await user.click(
        screen.getByRole('button', { name: last ? MOCK_TOUR.finish : MOCK_TOUR.next }),
      );
    }
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
