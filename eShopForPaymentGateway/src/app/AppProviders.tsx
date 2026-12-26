import { CssBaseline, ThemeProvider } from '@mui/material';
import { Provider } from 'react-redux';
import { AppRouter } from './router';
import { store } from './store';
import { theme } from './theme';

export function AppProviders() {
  return (
    <Provider store={store}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <AppRouter />
      </ThemeProvider>
    </Provider>
  );
}
