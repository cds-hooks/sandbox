import { createTheme } from '@mui/material/styles';

export const palette = {
  primary: '#00498d',
  primaryDark: '#003a70',
  accent: '#ef7d00',
  sky: '#1c9be0',
  canvas: '#ecf1f8',
  surface: '#ffffff',
  row: '#f6f8fb',
  border: '#e1e7ef',
  text: '#0a0a0a',
  muted: '#5f6b7a',
};

const theme = createTheme({
  palette: {
    primary: { main: palette.primary, dark: palette.primaryDark },
    secondary: { main: palette.accent },
    info: { main: palette.sky },
    warning: { main: palette.accent },
    error: { main: '#c62828' },
    background: { default: palette.canvas, paper: palette.surface },
    text: { primary: palette.text, secondary: palette.muted },
    divider: palette.border,
  },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: [
      'Roboto',
      '-apple-system',
      'BlinkMacSystemFont',
      '"Segoe UI"',
      '"Helvetica Neue"',
      'Arial',
      'sans-serif',
    ].join(','),
    button: { textTransform: 'none', fontWeight: 500 },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { borderRadius: 6 } },
    },
    MuiAccordion: {
      defaultProps: { elevation: 0, disableGutters: true },
      styleOverrides: {
        root: {
          border: `1px solid ${palette.border}`,
          borderRadius: 8,
          marginBottom: 12,
          '&:before': { display: 'none' },
          overflow: 'hidden',
        },
      },
    },
    MuiAccordionSummary: {
      styleOverrides: { root: { backgroundColor: palette.row } },
    },
    MuiOutlinedInput: {
      styleOverrides: { root: { backgroundColor: palette.surface } },
    },
  },
});

export default theme;
