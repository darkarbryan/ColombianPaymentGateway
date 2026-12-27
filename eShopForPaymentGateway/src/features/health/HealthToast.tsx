import { Alert, Slide, Snackbar, type SlideProps } from '@mui/material';
import { useSelector } from 'react-redux';
import type { RootState } from '../../app/store';
import { HealthStatus } from './health-slice';
import { healthToastSeverity } from './health-toast';

const toastOffsetPx = 12;

/** Persistent toast for API and payment-provider health checks. */
export function HealthToast() {
  const health = useSelector((state: RootState) => state.health);
  const open = health.status !== HealthStatus.ready;

  return (
    <Snackbar
      open={open}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      slots={{ transition: Slide }}
      slotProps={{ transition: { direction: 'left' } as SlideProps }}
      sx={{
        '&&': {
          top: 'auto',
          left: 'auto',
          right: toastOffsetPx,
          bottom: toastOffsetPx,
          width: 'auto',
          maxWidth: `calc(100% - ${toastOffsetPx * 2}px)`,
        },
      }}
    >
      <Alert
        severity={healthToastSeverity(health.status)}
        variant="filled"
        sx={{ width: '100%' }}
      >
        {health.message}
      </Alert>
    </Snackbar>
  );
}
