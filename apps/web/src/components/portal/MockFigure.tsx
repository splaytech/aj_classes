// A question's figure, the same for admins, takers and results. Always on white, so black line
// drawings stay readable in dark mode.

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import { useState } from 'react';

import { MOCK_FIGURE } from '@/constants';

type MockFigureProps = {
  url: string | null;
  alt: string;
};

export function MockFigure({ url, alt }: MockFigureProps) {
  // The link that failed, so a fresh link after a reload is tried again.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  if (!url || url === failedUrl) return <Alert severity="warning">{MOCK_FIGURE.loadFailed}</Alert>;

  return (
    <Box
      component="img"
      src={url}
      alt={alt}
      onError={() => setFailedUrl(url)}
      sx={{
        alignSelf: 'flex-start',
        maxWidth: '100%',
        maxHeight: 480,
        objectFit: 'contain',
        p: 1,
        bgcolor: 'common.white',
        border: 1,
        borderColor: 'divider',
        borderRadius: 2,
      }}
    />
  );
}
