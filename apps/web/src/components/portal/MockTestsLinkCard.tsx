// The way into mock tests from a student's, parent's or signed-up user's home page (AC 8). It is
// on those three homes only; admins reach mock tests from their dashboard.

import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router';

import { MOCK_TESTS_LINK_CARD, mockTestsPath } from '@/constants';
import type { MockTakerArea } from '@/constants';

import { MockCodeNote } from './MockCodeNote';

export function MockTestsLinkCard({ area }: { area: MockTakerArea }) {
  return (
    <Card sx={{ bgcolor: 'var(--color-bg-inverse)', color: 'var(--color-text-inverse)' }}>
      <CardContent>
        <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
          <Typography variant="h6" component="h2" sx={{ fontWeight: 700, color: 'inherit' }}>
            {MOCK_TESTS_LINK_CARD.heading}
          </Typography>
          <Typography>{MOCK_TESTS_LINK_CARD.text}</Typography>
          <MockCodeNote area={area} />
          <Button
            variant="contained"
            component={RouterLink}
            to={mockTestsPath(area)}
            sx={{
              bgcolor: 'var(--color-secondary)',
              color: 'var(--color-text-emphasis)',
              '&:hover': { bgcolor: 'var(--color-secondary)', filter: 'brightness(0.95)' },
            }}
          >
            {MOCK_TESTS_LINK_CARD.link}
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}
