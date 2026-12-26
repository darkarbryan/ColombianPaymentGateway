import { useEffect } from 'react';
import { Box, CircularProgress, Typography } from '@mui/material';
import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch, RootState } from '../app/store';
import { checkHealth } from '../features/health/health-slice';

export function HomePage() {
  const dispatch = useDispatch<AppDispatch>();
  const health = useSelector((state: RootState) => state.health);

  useEffect(() => {
    void dispatch(checkHealth());
  }, [dispatch]);

  return (
    <Box
      sx={{
        minHeight: '100svh',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        gap: 2,
        px: 2,
        py: 3,
        maxWidth: 480,
        mx: 'auto',
      }}
    >
      {health.status === 'checking' || health.status === 'idle' ? (
        <CircularProgress aria-label={health.message} />
      ) : null}
      <Typography component="h1" variant="h5">
        {health.message}
      </Typography>
    </Box>
  );
}
