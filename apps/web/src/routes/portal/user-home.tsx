// A signed-up user's home (open sign-up AC-21): mock tests, paying and contacting us, and the
// same latest news as the public /posts page (mock tests AC 8).

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

import {
  ContactTile,
  DashboardGrid,
  MockTestsLinkCard,
  PageHeader,
  PayTile,
  TileGrid,
} from '@/components/portal';
import { PublicPostsList } from '@/components/posts/PublicPostsList';
import { DASHBOARD, PORTAL_SEO, POSTS_PUBLIC_PAGE } from '@/constants';
import { firstName } from '@/lib/labels';
import { buildPortalMeta } from '@/lib/seo';

import { usePortalAccess } from './member-layout';

export function meta() {
  return buildPortalMeta(PORTAL_SEO.user);
}

export default function UserHome() {
  const access = usePortalAccess();

  return (
    <>
      <PageHeader title={DASHBOARD.greeting(firstName(access.profile?.fullName ?? ''))} />
      <DashboardGrid
        first={<MockTestsLinkCard area="user" />}
        side={
          <TileGrid label={DASHBOARD.quickLinks}>
            <PayTile />
            <ContactTile />
          </TileGrid>
        }
        rest={
          <Box component="section">
            <Typography variant="h5" component="h2" sx={{ fontWeight: 700 }}>
              {DASHBOARD.latestNews}
            </Typography>
            <Typography color="textSecondary">{POSTS_PUBLIC_PAGE.intro}</Typography>
            <PublicPostsList />
          </Box>
        }
      />
    </>
  );
}
