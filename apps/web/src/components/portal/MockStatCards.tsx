// Three or so headline numbers side by side: final score, rank, percentile.

import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';

export type MockStat = { label: string; value: string; hint?: string };

export function MockStatCards({ stats }: { stats: MockStat[] }) {
  return (
    <Box
      component="dl"
      sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr 1fr' }, gap: 3, m: 0 }}
    >
      {stats.map((stat) => (
        <Paper key={stat.label} variant="outlined" sx={{ p: 2.5 }}>
          <Typography component="dt">{stat.label}</Typography>
          <Typography component="dd" variant="h4" color="primary" sx={{ m: 0, fontWeight: 700 }}>
            {stat.value}
          </Typography>
          {stat.hint && (
            <Typography component="dd" variant="body2" color="textSecondary" sx={{ m: 0 }}>
              {stat.hint}
            </Typography>
          )}
        </Paper>
      ))}
    </Box>
  );
}
