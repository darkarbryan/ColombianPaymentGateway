import { render, screen } from '@testing-library/react';
import { AppProviders } from './AppProviders';
import { healthMessages } from '../features/health/health-messages';

describe('AppProviders', () => {
  it('renders the home route', async () => {
    global.fetch = (async () =>
      ({
        ok: true,
        json: async () => ({ status: 'ok' }),
      }) as Response) as typeof fetch;

    render(<AppProviders />);

    expect(await screen.findByText(healthMessages.ready)).toBeInTheDocument();
  });
});
