// src/components/MainLayout.jsx
import React, { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { AppBar, Avatar, Box, Button, Chip, FormControl, IconButton, MenuItem, Select, Tab, Tabs, Toolbar, Tooltip, Typography } from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import ChatIcon from '@mui/icons-material/Chat';
import StorageIcon from '@mui/icons-material/Storage';
import AddIcon from '@mui/icons-material/Add';
import CloseIcon from '@mui/icons-material/Close';
import LogoutIcon from '@mui/icons-material/Logout';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import SQLEditor from './SQLEditor';
import ResultTable from './ResultTable';
import ResourceTree from './ResourceTree';
import AIAssistant from './AIAssistant';
import { setConnections, setDatasource } from '../store/slices/dataSlice';
import { addQuery, changeQuery, changeTab, closeQuery } from '../store/slices/mainSlice';
import { getDefaultSql } from '../constants/defaultSql';
import api from '../services/api';
import { clearCredentials, setCredentials, TOKEN_KEY } from '../store/slices/userSlice';

const MIN_LEFT_WIDTH = 200;
const MAX_LEFT_WIDTH = 520;
const MIN_RIGHT_WIDTH = 300;
const MAX_RIGHT_WIDTH = 640;
const MIN_EDITOR_HEIGHT = 200;
const MAX_EDITOR_HEIGHT = 520;

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

const ResizeHandle = ({ active, onMouseDown }) => (
  <Box
    role="separator"
    aria-orientation="vertical"
    title="拖动调整宽度"
    onMouseDown={onMouseDown}
    sx={{
      width: 6,
      position: 'relative',
      flexShrink: 0,
      cursor: 'col-resize',
      bgcolor: active ? 'rgba(0,169,157,0.12)' : 'transparent',
      '&::after': {
        content: '""',
        position: 'absolute',
        left: 2,
        top: 0,
        bottom: 0,
        width: 2,
        borderRadius: 2,
        bgcolor: active ? 'primary.main' : 'divider'
      },
      '&:hover': {
        bgcolor: 'rgba(0,169,157,0.08)',
        '&::after': { bgcolor: 'primary.main' }
      }
    }}
  />
);

const HorizontalResizeHandle = ({ active, onMouseDown }) => (
  <Box
    role="separator"
    aria-orientation="horizontal"
    title="拖动调整编辑器高度"
    onMouseDown={onMouseDown}
    sx={{
      height: 8,
      flexShrink: 0,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      cursor: 'row-resize',
      borderRadius: 1,
      bgcolor: active ? 'rgba(0,169,157,0.12)' : 'transparent',
      '&::after': {
        content: '""',
        width: 36,
        height: 3,
        borderRadius: 2,
        bgcolor: active ? 'primary.main' : 'divider'
      },
      '&:hover': {
        bgcolor: 'rgba(0,169,157,0.08)',
        '&::after': { bgcolor: 'primary.main' }
      }
    }}
  />
);

export default function MainLayout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const datasource = useSelector(state => state.data.datasource);
  const connections = useSelector(state => state.data.connections);
  const connectionType = connections.find(item => item.id === datasource)?.type;
  const currentUser = useSelector(state => state.user.currentUser);
  const querys = useSelector(state => state.main.querys);
  const activeQueryIndex = useSelector(state => state.main.activeIndex);
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(false);
  const [leftWidth, setLeftWidth] = useState(280);
  const [rightWidth, setRightWidth] = useState(400);
  const [editorHeight, setEditorHeight] = useState(320);
  const [resizing, setResizing] = useState(null);
  const resizeRef = useRef({ side: null, startX: 0, startY: 0, startWidth: 0, startHeight: 0 });

  // 加载后端注册的连接列表
  useEffect(() => {
    api.get('/rest/connections')
      .then(res => dispatch(setConnections(res.data.data || [])))
      .catch(err => console.error('加载数据库连接失败:', err));
  }, [dispatch]);

  // 切换连接时重置当前标签页 SQL
  useEffect(() => {
    dispatch(changeQuery(getDefaultSql(datasource, connectionType)));
  }, [connectionType, datasource, dispatch]);

  // 校验登录态；token 不存在或已失效时回到登录页
  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      navigate('/login', { replace: true });
      return;
    }
    if (currentUser) return;
    api.get('/rest/auth/current')
      .then(res => dispatch(setCredentials({ token, user: res.data.data })))
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        dispatch(clearCredentials());
        navigate('/login', { replace: true });
      });
  }, [currentUser, dispatch, navigate]);

  useEffect(() => {
    if (!resizing) return undefined;

    const onMove = (event) => {
      const { side, startX, startY, startWidth, startHeight } = resizeRef.current;
      if (side === 'editor') {
        const maxEditorHeight = Math.max(
          MIN_EDITOR_HEIGHT,
          Math.min(MAX_EDITOR_HEIGHT, window.innerHeight - 300)
        );
        setEditorHeight(clamp(startHeight + event.clientY - startY, MIN_EDITOR_HEIGHT, maxEditorHeight));
        return;
      }
      const delta = event.clientX - startX;
      if (side === 'left') {
        setLeftWidth(clamp(startWidth + delta, MIN_LEFT_WIDTH, MAX_LEFT_WIDTH));
      } else if (side === 'right') {
        setRightWidth(clamp(startWidth - delta, MIN_RIGHT_WIDTH, MAX_RIGHT_WIDTH));
      }
    };
    const onUp = () => setResizing(null);

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    const previousCursor = document.body.style.cursor;
    const previousUserSelect = document.body.style.userSelect;
    document.body.style.cursor = resizing === 'editor' ? 'row-resize' : 'col-resize';
    document.body.style.userSelect = 'none';

    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      document.body.style.cursor = previousCursor;
      document.body.style.userSelect = previousUserSelect;
    };
  }, [resizing]);

  const handleResizeStart = (side) => (event) => {
    event.preventDefault();
    resizeRef.current = {
      side,
      startX: event.clientX,
      startY: event.clientY,
      startWidth: side === 'left' ? leftWidth : rightWidth,
      startHeight: editorHeight
    };
    setResizing(side);
  };

  const handleDatasourceChange = (event) => {
    dispatch(setDatasource(event.target.value));
  };

  const connectionOptions = connections.length > 0
    ? connections
    : [
      { id: 'mysql_local', name: '本地 MySQL', type: 'mysql' },
      { id: 'hive_local', name: '本地 Hive', type: 'hive' }
    ];

  const handleAddQuery = () => {
    dispatch(addQuery(getDefaultSql(datasource, connectionType)));
  };

  const handleLogout = async () => {
    try {
      await api.post('/rest/auth/logout');
    } catch (error) {
      console.error('退出登录请求失败:', error);
    }
    localStorage.removeItem(TOKEN_KEY);
    dispatch(clearCredentials());
    navigate('/login', { replace: true });
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <AppBar
        position="static"
        color="primary"
        elevation={0}
        sx={{
          background: 'linear-gradient(100deg, #0B8F86 0%, #00A99D 55%, #22C1B5 100%)',
          borderBottom: '1px solid rgba(255,255,255,0.18)'
        }}
      >
        <Toolbar sx={{ minHeight: 60, gap: 1.5 }}>
          <Tooltip title={leftOpen ? '收起数据源' : '展开数据源'}>
            <Button
              size="small"
              color="inherit"
              startIcon={<MenuIcon />}
              onClick={() => setLeftOpen(value => !value)}
              sx={{
                color: '#fff',
                px: 1.5,
                bgcolor: leftOpen ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.08)',
                '&:hover': { bgcolor: 'rgba(255,255,255,0.26)' }
              }}
            >
              数据源
            </Button>
          </Tooltip>
          <Tooltip title={rightOpen ? '收起 AI 助手' : '展开 AI 助手'}>
            <Button
              size="small"
              color="inherit"
              startIcon={<ChatIcon />}
              onClick={() => setRightOpen(value => !value)}
              sx={{
                color: '#fff',
                px: 1.5,
                bgcolor: rightOpen ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.08)',
                '&:hover': { bgcolor: 'rgba(255,255,255,0.26)' }
              }}
            >
              AI 助手
            </Button>
          </Tooltip>
          {currentUser?.role === 'admin' && (
            <Tooltip title="表授权管理">
              <Button
                size="small"
                color="inherit"
                startIcon={<AdminPanelSettingsIcon />}
                onClick={() => navigate('/grants')}
                sx={{
                  color: '#fff',
                  px: 1.5,
                  bgcolor: 'rgba(255,255,255,0.08)',
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.26)' }
                }}
              >
                表授权
              </Button>
            </Tooltip>
          )}
          <Box
            sx={{
              width: 36,
              height: 36,
              ml: 0.5,
              borderRadius: 2,
              display: 'grid',
              placeItems: 'center',
              bgcolor: 'rgba(255,255,255,0.16)'
            }}
          >
            <StorageIcon fontSize="small" />
          </Box>
          <Typography variant="h6" sx={{ flexGrow: 1, color: '#fff', fontSize: 18 }}>
            SQL 查询平台
          </Typography>
          <Tooltip title={`${currentUser?.name || '未登录'} · ${currentUser?.roleText || ''}`}>
            <Chip
              avatar={
                <Avatar sx={{ width: 26, height: 26, bgcolor: 'rgba(255,255,255,0.24)', color: '#fff', fontSize: 12 }}>
                  {(currentUser?.name || '?').slice(0, 1)}
                </Avatar>
              }
              label={
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', lineHeight: 1.1 }}>
                  <Typography sx={{ color: '#fff', fontSize: 12, fontWeight: 700 }}>
                    {currentUser?.name || '未登录'}
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <Box sx={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      bgcolor: currentUser?.status === 'online' ? '#6EE7B7' : '#CBD5E1'
                    }} />
                    <Typography sx={{ color: 'rgba(255,255,255,0.78)', fontSize: 10 }}>
                      {currentUser?.roleText || '未登录'} · {currentUser?.statusText || '离线'}
                    </Typography>
                  </Box>
                </Box>
              }
              sx={{
                height: 40,
                color: '#fff',
                bgcolor: 'rgba(255,255,255,0.12)',
                border: '1px solid rgba(255,255,255,0.2)',
                '& .MuiChip-label': { px: 1.25 }
              }}
            />
          </Tooltip>
          <Tooltip title="退出登录">
            <IconButton
              size="small"
              onClick={handleLogout}
              sx={{ color: '#fff', bgcolor: 'rgba(255,255,255,0.12)', '&:hover': { bgcolor: 'rgba(255,255,255,0.22)' } }}
            >
              <LogoutIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <FormControl size="small" sx={{ minWidth: 120 }}>
            <Select
              value={datasource}
              onChange={handleDatasourceChange}
              sx={{
                height: 36,
                color: '#fff',
                bgcolor: 'rgba(255,255,255,0.12)',
                borderRadius: 2,
                fontSize: 13,
                '& .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.28)' },
                '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.55)' },
                '& .MuiSvgIcon-root': { color: '#fff' }
              }}
            >
              {connectionOptions.map(connection => (
                <MenuItem key={connection.id} value={connection.id}>
                  {connection.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Toolbar>
      </AppBar>

      <Box sx={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden', bgcolor: 'background.default' }}>
        <Box
          sx={{
            width: leftOpen ? leftWidth : 0,
            flexShrink: 0,
            display: leftOpen ? 'block' : 'none',
            overflow: 'hidden',
            bgcolor: 'background.paper',
            borderRight: leftOpen ? 1 : 0,
            borderColor: 'divider',
            boxSizing: 'border-box'
          }}
        >
          <Box sx={{ height: '100%', overflowY: 'auto' }}>
            <ResourceTree />
          </Box>
        </Box>
        {leftOpen && (
          <ResizeHandle active={resizing === 'left'} onMouseDown={handleResizeStart('left')} />
        )}

        <Box sx={{ flex: 1, minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <Box sx={{
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            bgcolor: 'background.paper',
            borderBottom: 1,
            borderColor: 'divider',
            pl: 1,
            pr: 1
          }}>
            <Tabs
              value={activeQueryIndex}
              onChange={(_, value) => dispatch(changeTab(value))}
              variant="scrollable"
              scrollButtons="auto"
              sx={{
                flex: 1,
                minHeight: 44,
                '& .MuiTab-root': { minHeight: 44 },
                '& .MuiTabs-indicator': { height: 3, borderRadius: '3px 3px 0 0' }
              }}
            >
              {querys.map((query, index) => (
                <Tab
                  key={query.tabId}
                  value={index}
                  title={query.sql}
                  label={query.name}
                  icon={querys.length > 1 ? (
                    <CloseIcon
                      onClick={(event) => {
                        event.stopPropagation();
                        dispatch(closeQuery(query.tabId));
                      }}
                      sx={{ fontSize: 14, ml: 0.5, '&:hover': { color: 'error.main' } }}
                    />
                  ) : null}
                  iconPosition="end"
                  sx={{
                    minHeight: 44,
                    textTransform: 'none',
                    '&.Mui-selected': { color: 'primary.main', fontWeight: 700 }
                  }}
                />
              ))}
            </Tabs>
            <Tooltip title="新建查询">
              <IconButton size="small" onClick={handleAddQuery} sx={{ ml: 0.75, border: '1px solid', borderColor: 'divider' }}>
                <AddIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>
          <Box sx={{
            flex: 1,
            minHeight: 0,
            p: 1.5,
            display: 'flex',
            flexDirection: 'column',
            gap: 0.5,
            overflow: 'hidden'
          }}>
            <SQLEditor height={editorHeight} />
            <HorizontalResizeHandle active={resizing === 'editor'} onMouseDown={handleResizeStart('editor')} />
            <ResultTable />
          </Box>
        </Box>

        {rightOpen && (
          <ResizeHandle active={resizing === 'right'} onMouseDown={handleResizeStart('right')} />
        )}
        <Box
          sx={{
            width: rightOpen ? rightWidth : 0,
            flexShrink: 0,
            display: rightOpen ? 'block' : 'none',
            overflow: 'hidden',
            bgcolor: 'background.paper',
            borderLeft: rightOpen ? 1 : 0,
            borderColor: 'divider',
            boxSizing: 'border-box'
          }}
        >
          <AIAssistant open={rightOpen} onClose={() => setRightOpen(false)} />
        </Box>
      </Box>
    </Box>
  );
}
