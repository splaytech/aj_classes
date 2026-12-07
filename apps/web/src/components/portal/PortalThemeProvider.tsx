// The Material UI theme and date-picker locale for every portal page (R3a design §5.2). The portal
// is light only (Saurabh, 8 Dec 2026). It sits at the portal root, so the sign-in pages get it
// too. Leaving the portal removes the theme, so the public site is never affected.

import { ThemeProvider } from '@mui/material/styles';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import 'dayjs/locale/en-au';
import { useLayoutEffect, useMemo } from 'react';
import type { ReactNode } from 'react';

import { APP_CONFIG } from '@/constants';
import { applyThemeToPage, createPortalTheme, readThemeVariables } from '@/lib/portal-theme';

export function PortalThemeProvider({ children }: { children: ReactNode }) {
  // Before paint, so a page never flashes unstyled.
  useLayoutEffect(() => {
    applyThemeToPage(true);
    return () => applyThemeToPage(false);
  }, []);

  const theme = useMemo(() => createPortalTheme(readThemeVariables()), []);

  return (
    <ThemeProvider theme={theme}>
      <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale={APP_CONFIG.dateLocale}>
        {children}
      </LocalizationProvider>
    </ThemeProvider>
  );
}
