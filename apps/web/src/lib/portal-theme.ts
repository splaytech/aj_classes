// Material UI theme for the portal (R3a design §5.2, review H19). Light only.
// Built from the CSS variables in styles/theme.css, so that file stays the only place colours and
// fonts are defined (house rule F1.2). Portal pages only run in the browser, so reading the
// computed variables is safe.

import { createTheme } from '@mui/material/styles';
import type { Theme } from '@mui/material/styles';

const SPACING_PX = 4; // the --space-* scale is 4 px based: spacing(2) = 8 px
const THEME_ATTRIBUTE = 'data-portal-theme';
const THEME = 'light';
const FOCUS_RING_WIDTH_PX = 3; // the links' ring, styles/theme.css
const FOCUS_RING_OFFSET_PX = 2;

/** Reads one CSS variable, e.g. read('--color-primary'). Empty when it isn't defined. */
export type ReadVariable = (name: string) => string;

const VARIABLES = [
  '--color-primary',
  '--color-primary-hover',
  '--color-on-primary',
  '--color-secondary',
  '--color-text-emphasis',
  '--color-error',
  '--color-success',
  '--color-warning',
  '--color-text',
  '--color-text-muted',
  '--color-bg',
  '--color-surface',
  '--color-border',
  '--color-focus',
  '--font-body',
  '--radius-md',
] as const;

/** The light theme's variables, read from a hidden element that carries its attribute. */
export function readThemeVariables(): ReadVariable {
  const probe = document.createElement('div');
  probe.setAttribute(THEME_ATTRIBUTE, THEME);
  probe.hidden = true;
  document.body.appendChild(probe);

  const style = getComputedStyle(probe);
  const values = new Map(VARIABLES.map((name) => [name, style.getPropertyValue(name).trim()]));
  probe.remove();

  return (name) => values.get(name as (typeof VARIABLES)[number]) ?? '';
}

/** Shows the light theme on the page (portal only; removed when leaving the portal). */
export function applyThemeToPage(on: boolean): void {
  if (on) document.documentElement.setAttribute(THEME_ATTRIBUTE, THEME);
  else document.documentElement.removeAttribute(THEME_ATTRIBUTE);
}

export function createPortalTheme(read: ReadVariable): Theme {
  const primary = read('--color-primary');
  const focus = read('--color-focus') || primary;

  // theme.css not loaded (e.g. some tests): fall back to MUI's defaults rather than crash.
  if (!primary) return createTheme({ spacing: SPACING_PX });

  return createTheme({
    spacing: SPACING_PX,
    palette: {
      primary: {
        main: primary,
        dark: read('--color-primary-hover'),
        contrastText: read('--color-on-primary'),
      },
      secondary: {
        main: read('--color-secondary'),
        contrastText: read('--color-text-emphasis'),
      },
      error: { main: read('--color-error') },
      success: { main: read('--color-success') },
      warning: { main: read('--color-warning') },
      info: { main: read('--color-text-emphasis') },
      text: {
        primary: read('--color-text'),
        secondary: read('--color-text-muted'),
      },
      background: {
        default: read('--color-bg'),
        paper: read('--color-surface'),
      },
      divider: read('--color-border'),
    },
    typography: {
      fontFamily: read('--font-body'),
      button: { textTransform: 'none', fontWeight: 700 },
    },
    shape: { borderRadius: parseInt(read('--radius-md'), 10) },
    components: {
      // MUI only paints a ripple tint on a keyboard-focused button (WCAG 2.4.7 wants an outline).
      // ButtonBase is the base of Button, IconButton and the rest, so this covers them all.
      MuiButtonBase: {
        styleOverrides: {
          root: {
            '&.Mui-focusVisible': {
              outline: `${FOCUS_RING_WIDTH_PX}px solid ${focus}`,
              outlineOffset: FOCUS_RING_OFFSET_PX,
            },
          },
        },
      },
    },
  });
}
