import { describe, expect, it } from 'vitest';

import { createPortalTheme } from './portal-theme';

const LIGHT: Record<string, string> = {
  '--color-primary': '#2563eb',
  '--color-primary-hover': '#1d4ed8',
  '--color-on-primary': '#ffffff',
  '--color-secondary': '#f9c62b',
  '--color-text-emphasis': '#172554',
  '--color-error': '#b91c1c',
  '--color-success': '#15803d',
  '--color-warning': '#b45309',
  '--color-text': '#172033',
  '--color-text-muted': '#4b5563',
  '--color-bg': '#ffffff',
  '--color-surface': '#ffffff',
  '--color-border': '#d6deeb',
  '--color-focus': '#2563eb',
  '--font-body': 'Inter, system-ui, sans-serif',
  '--radius-md': '8px',
};

const reader = (variables: Record<string, string>) => (name: string) => variables[name] ?? '';

describe('createPortalTheme', () => {
  it('takes colours, font and radius from the theme.css variables', () => {
    const theme = createPortalTheme(reader(LIGHT));

    expect(theme.palette.mode).toBe('light');
    expect(theme.palette.primary.main).toBe('#2563eb');
    expect(theme.palette.warning.main).toBe('#b45309');
    expect(theme.typography.fontFamily).toBe('Inter, system-ui, sans-serif');
    expect(theme.shape.borderRadius).toBe(8);
    expect(theme.spacing(2)).toBe('8px');
  });

  it("falls back to MUI's defaults when theme.css isn't loaded", () => {
    expect(createPortalTheme(reader({})).palette.mode).toBe('light');
  });
});

describe('keyboard focus ring on buttons (BUG-3)', () => {
  it('draws a visible theme-colour outline', () => {
    const theme = createPortalTheme(reader(LIGHT));
    const root = theme.components?.MuiButtonBase?.styleOverrides?.root as Record<string, unknown>;

    expect(root['&.Mui-focusVisible']).toEqual({
      outline: '3px solid #2563eb',
      outlineOffset: 2,
    });
  });
});
