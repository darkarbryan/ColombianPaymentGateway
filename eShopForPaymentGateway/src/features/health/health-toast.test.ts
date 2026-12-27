import { HealthStatus } from './health-slice';
import { healthToastSeverity } from './health-toast';

describe('healthToastSeverity', () => {
  it('uses info while the service is being checked', () => {
    expect(healthToastSeverity(HealthStatus.idle)).toBe('info');
    expect(healthToastSeverity(HealthStatus.checking)).toBe('info');
  });

  it('uses error when our API is unavailable', () => {
    expect(healthToastSeverity(HealthStatus.serviceUnavailable)).toBe('error');
  });

  it('uses warning when the payment provider is unavailable', () => {
    expect(healthToastSeverity(HealthStatus.providerUnavailable)).toBe(
      'warning',
    );
  });
});
