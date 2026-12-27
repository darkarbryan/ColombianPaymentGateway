import { HealthStatus } from './health-slice';

export type HealthToastSeverity = 'info' | 'warning' | 'error';

/** Maps health status to the toast color: blue while checking, yellow or red on failure. */
export function healthToastSeverity(
  status: HealthStatus,
): HealthToastSeverity {
  if (status === HealthStatus.providerUnavailable) {
    return 'warning';
  }
  if (status === HealthStatus.serviceUnavailable) {
    return 'error';
  }
  return 'info';
}
