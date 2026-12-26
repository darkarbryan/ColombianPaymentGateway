import { createTheme } from '@mui/material/styles';

/** Mobile-first theme. Layouts start from a narrow viewport and expand upward. */
export const theme = createTheme({
  breakpoints: {
    values: {
      xs: 0,
      sm: 600,
      md: 900,
      lg: 1200,
      xl: 1536,
    },
  },
  typography: {
    fontFamily: 'system-ui, Segoe UI, Roboto, sans-serif',
  },
});
