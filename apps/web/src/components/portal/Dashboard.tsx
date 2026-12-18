// The layout the student, parent and signed-up user home pages share: what needs doing first,
// quick tiles beside it on a laptop and under it on a phone, then everything else.

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import Typography from '@mui/material/Typography';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';

type DashboardGridProps = { first: ReactNode; side: ReactNode; rest?: ReactNode };

const COLUMN = { display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 } as const;

export function DashboardGrid({ first, side, rest }: DashboardGridProps) {
  return (
    <Box
      sx={{
        display: 'grid',
        gap: 3,
        alignItems: 'start',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1.8fr) minmax(0, 1fr)' },
        gridTemplateRows: { md: 'auto 1fr' },
        gridTemplateAreas: { xs: '"first" "side" "rest"', md: '"first side" "rest side"' },
      }}
    >
      <Box sx={{ ...COLUMN, gridArea: 'first' }}>{first}</Box>
      <Box sx={{ ...COLUMN, gridArea: 'side' }}>{side}</Box>
      {rest && <Box sx={{ ...COLUMN, gridArea: 'rest' }}>{rest}</Box>}
    </Box>
  );
}

export function TileGrid({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Box
      component="nav"
      aria-label={label}
      sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}
    >
      {children}
    </Box>
  );
}

type QuickTileProps = {
  icon: LucideIcon;
  label: string;
  /** A page in the portal, or else `href` for anything outside the router. */
  to?: string;
  href?: string;
  newTab?: boolean;
  ariaLabel?: string;
  wide?: boolean;
  children?: ReactNode;
};

export function QuickTile({
  icon: Icon,
  label,
  to,
  href,
  newTab = false,
  ariaLabel,
  wide = false,
  children,
}: QuickTileProps) {
  const link = to
    ? { component: RouterLink, to }
    : { href, ...(newTab && { target: '_blank', rel: 'noopener noreferrer' }) };
  return (
    <Card variant="outlined" sx={{ gridColumn: wide ? '1 / -1' : undefined }}>
      <CardActionArea
        {...link}
        aria-label={ariaLabel}
        sx={{ height: '100%', minHeight: 88, p: 2, textAlign: 'center' }}
      >
        <Box sx={{ color: 'primary.main', display: 'flex', justifyContent: 'center', mb: 1 }}>
          <Icon aria-hidden="true" />
        </Box>
        <Typography sx={{ fontWeight: 700 }}>{label}</Typography>
        {children}
      </CardActionArea>
    </Card>
  );
}
