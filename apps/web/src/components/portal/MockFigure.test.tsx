import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { MOCK_FIGURE } from '@/constants';

import { MockFigure } from './MockFigure';

describe('MockFigure', () => {
  it('shows the picture with its description', () => {
    render(<MockFigure url="https://a" alt={MOCK_FIGURE.alt(2)} />);
    expect(screen.getByRole('img', { name: MOCK_FIGURE.alt(2) })).toHaveAttribute(
      'src',
      'https://a',
    );
  });

  it('says to reload when there is no link', () => {
    render(<MockFigure url={null} alt={MOCK_FIGURE.alt(1)} />);
    expect(screen.getByText(MOCK_FIGURE.loadFailed)).toBeInTheDocument();
  });

  it('says to reload when the picture fails, and tries a new link', () => {
    const { rerender } = render(<MockFigure url="https://old" alt={MOCK_FIGURE.alt(1)} />);
    fireEvent.error(screen.getByRole('img'));
    expect(screen.getByText(MOCK_FIGURE.loadFailed)).toBeInTheDocument();

    rerender(<MockFigure url="https://new" alt={MOCK_FIGURE.alt(1)} />);
    expect(screen.getByRole('img')).toHaveAttribute('src', 'https://new');
  });
});
