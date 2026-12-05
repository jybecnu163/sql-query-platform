import React from 'react';
import { useSelector } from 'react-redux';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import MainLayout from './components/MainLayout';
import History from './pages/History';
import Login from './pages/Login';
import GrantManagement from './pages/GrantManagement';
import { TOKEN_KEY } from './store/slices/userSlice';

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

const RequireAuth = ({ children }) => {
  const token = localStorage.getItem(TOKEN_KEY);
  return token ? children : <Navigate to="/login" replace />;
};

const RequireAdmin = ({ children }) => {
  const token = localStorage.getItem(TOKEN_KEY);
  const role = useSelector(state => state.user.role);
  if (!token) return <Navigate to="/login" replace />;
  return role === 'admin' ? children : <Navigate to="/" replace />;
};

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<RequireAuth><MainLayout /></RequireAuth>} />
          <Route path="/history" element={<RequireAuth><History /></RequireAuth>} />
          <Route path="/grants" element={<RequireAdmin><GrantManagement /></RequireAdmin>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
