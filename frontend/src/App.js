import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import MainLayout from './components/MainLayout';
import History from './pages/History';

const theme = createTheme({
  palette: {
    primary: {
      main: '#00A99D',
      dark: '#00877F',
      light: '#E6F7F5'
    },
    secondary: {
      main: '#5B6EE1'
    },
    background: {
      default: '#F4F7FA',
      paper: '#FFFFFF'
    },
    text: {
      primary: '#1F2937',
      secondary: '#64748B'
    },
    divider: '#E5EAF0'
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: '"Inter", "PingFang SC", "Microsoft YaHei", "Segoe UI", Roboto, sans-serif',
    h6: { fontWeight: 700, letterSpacing: '0.2px' },
    subtitle2: { fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 600 }
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          boxShadow: 'none',
          '&:hover': { boxShadow: 'none' }
        }
      }
    },
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: 'none' }
      }
    },
    MuiTooltip: {
      defaultProps: { arrow: true }
    }
  }
});

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<MainLayout />} />
          <Route path="/history" element={<History />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
