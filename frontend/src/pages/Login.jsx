import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Alert, Box, Button, Chip, IconButton, InputAdornment, Paper, TextField, Typography
} from '@mui/material';
import StorageIcon from '@mui/icons-material/Storage';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import LoginIcon from '@mui/icons-material/Login';
import api from '../services/api';
import { setCredentials, TOKEN_KEY } from '../store/slices/userSlice';

const DEMO_ACCOUNTS = [
  ['admin', '管理员'],
  ['testuser', '开发者'],
  ['viewer', '只读用户']
];

const Login = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('123456');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/rest/auth/login', {
        username: username.trim(),
        password
      });
      const { token, user } = res.data.data;
      localStorage.setItem(TOKEN_KEY, token);
      dispatch(setCredentials({ token, user }));
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || '登录失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      p: 2,
      position: 'relative',
      overflow: 'hidden',
      background: 'linear-gradient(120deg, #0B8F86 0%, #00A99D 55%, #22C1B5 100%)'
    }}>
      <Box sx={{
        position: 'absolute',
        width: 360,
        height: 360,
        top: -120,
        left: -100,
        borderRadius: '50%',
        bgcolor: 'rgba(255,255,255,0.10)'
      }} />
      <Box sx={{
        position: 'absolute',
        width: 460,
        height: 460,
        right: -160,
        bottom: -180,
        borderRadius: '50%',
        bgcolor: 'rgba(255,255,255,0.08)'
      }} />

      <Paper elevation={0} sx={{
        width: 420,
        maxWidth: '100%',
        p: 4,
        borderRadius: 3,
        position: 'relative',
        boxShadow: '0 24px 60px rgba(15,23,42,0.22)'
      }}>
        <Box sx={{
          width: 48,
          height: 48,
          mb: 2,
          borderRadius: 2,
          display: 'grid',
          placeItems: 'center',
          bgcolor: 'primary.light',
          color: 'primary.dark'
        }}>
          <StorageIcon />
        </Box>
        <Typography variant="h5" sx={{ fontWeight: 700, mb: 0.5 }}>SQL 查询平台</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          登录以继续访问查询工作台
        </Typography>

        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        <Box component="form" onSubmit={handleSubmit}>
          <TextField
            fullWidth
            label="账号"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            autoComplete="username"
            sx={{ mb: 2 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <PersonOutlineIcon fontSize="small" color="action" />
                </InputAdornment>
              )
            }}
          />
          <TextField
            fullWidth
            label="密码"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <LockOutlinedIcon fontSize="small" color="action" />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    size="small"
                    onClick={() => setShowPassword(value => !value)}
                    aria-label={showPassword ? '隐藏密码' : '显示密码'}
                  >
                    {showPassword ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
                  </IconButton>
                </InputAdornment>
              )
            }}
          />
          <Button
            type="submit"
            fullWidth
            variant="contained"
            size="large"
            startIcon={<LoginIcon />}
            disabled={loading || !username.trim() || !password}
            sx={{ mt: 3, py: 1.2 }}
          >
            {loading ? '登录中...' : '登录'}
          </Button>
        </Box>

        <Alert severity="info" sx={{ mt: 3, bgcolor: 'primary.light', color: 'primary.dark' }}>
          <Typography variant="caption" sx={{ fontWeight: 700 }}>演示账号（密码均为 123456）</Typography>
          <Box sx={{ mt: 0.75, display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
            {DEMO_ACCOUNTS.map(([account, label]) => (
              <Chip
                key={account}
                size="small"
                label={`${account} · ${label}`}
                onClick={() => {
                  setUsername(account);
                  setPassword('123456');
                }}
                sx={{ fontSize: 11 }}
              />
            ))}
          </Box>
        </Alert>
      </Paper>
    </Box>
  );
};

export default Login;
