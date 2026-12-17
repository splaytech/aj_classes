// Admin's warning that written answers are waiting, with the way to the marking pages.

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import { Link as RouterLink } from 'react-router';

import { MOCK_MARKING, PORTAL_ROUTES } from '@/constants';

type MockUnmarkedWarningProps = { count: number; resultsAt: string | null };

export function MockUnmarkedWarning({ count, resultsAt }: MockUnmarkedWarningProps) {
  if (count === 0) return null;
  const overdue = resultsAt !== null && new Date(resultsAt) <= new Date();

  return (
    <Alert
      severity="warning"
      action={
        <Button component={RouterLink} to={PORTAL_ROUTES.marking} color="inherit" size="small">
          {MOCK_MARKING.goToMarking}
        </Button>
      }
    >
      {MOCK_MARKING.adminWaiting(count)}
      {overdue && ` ${MOCK_MARKING.adminOverdue}`}
    </Alert>
  );
}
