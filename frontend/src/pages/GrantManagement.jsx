import React, { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle,
  FormControl, IconButton, InputLabel, MenuItem, Paper, Select, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, TextField, Tooltip, Typography
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import api from '../services/api';
import { setConnections } from '../store/slices/dataSlice';

const ValueCell = ({ value }) => value === '*'
  ? <Chip label="全部" size="small" color="primary" variant="outlined" />
  : <Typography variant="body2">{value}</Typography>;

const GrantManagement = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const connections = useSelector(state => state.data.connections);
  const [grants, setGrants] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    username: '',
    connectionId: '*',
    database: '*',
    tableName: '*'
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [grantRes, userRes, connectionRes] = await Promise.all([
        api.get('/rest/grants'),
        api.get('/rest/grants/users'),
        api.get('/rest/connections')
      ]);
      setGrants(grantRes.data.data || []);
      setUsers(userRes.data.data || []);
      if (connections.length === 0) {
        dispatch(setConnections(connectionRes.data.data || []));
      }
    } catch (err) {
      setError(err.response?.data?.message || '加载授权数据失败');
    } finally {
      setLoading(false);
    }
  }, [connections, dispatch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      username: users[0]?.username || '',
      connectionId: connections[0]?.id || '*',
      database: '*',
      tableName: '*'
    });
    setDialogOpen(true);
  };

  const openEdit = (grant) => {
    setEditingId(grant.id);
    setForm({
      username: grant.username,
      connectionId: grant.connectionId,
      database: grant.database,
      tableName: grant.tableName
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    try {
      if (editingId) {
        await api.put(`/rest/grants/${editingId}`, form);
      } else {
        await api.post('/rest/grants', form);
      }
      setDialogOpen(false);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || '保存授权失败');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('确认删除该授权记录？')) return;
    try {
      await api.delete(`/rest/grants/${id}`);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || '删除授权失败');
    }
  };

  const userLabel = (username) => users.find(item => item.username === username)?.name || username;
  const connectionLabel = (id) => id === '*'
    ? '全部连接'
    : connections.find(item => item.id === id)?.name || id;

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', p: 3 }}>
      <Paper sx={{ p: 3, borderRadius: 3, boxShadow: '0 8px 30px rgba(15,23,42,0.06)' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
          <Tooltip title="返回工作台">
            <IconButton onClick={() => navigate('/')}>
              <ArrowBackIcon />
            </IconButton>
          </Tooltip>
          <Box sx={{
            width: 40,
            height: 40,
            borderRadius: 2,
            display: 'grid',
            placeItems: 'center',
            bgcolor: 'primary.light',
            color: 'primary.dark'
          }}>
            <AdminPanelSettingsIcon />
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>表授权管理</Typography>
            <Typography variant="caption" color="text.secondary">
              为用户配置可访问的表；数据库和表支持逗号分隔、`*`/`?` 通配符与 `/正则/` 匹配，修改后需重新登录或重新加载资源树
            </Typography>
          </Box>
          <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>新增授权</Button>
        </Box>

        {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

        {loading ? (
          <Box sx={{ py: 8, display: 'flex', justifyContent: 'center' }}>
            <CircularProgress />
          </Box>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead sx={{ bgcolor: '#FCFDFE' }}>
                <TableRow>
                  <TableCell>用户</TableCell>
                  <TableCell>连接</TableCell>
                  <TableCell>数据库</TableCell>
                  <TableCell>表</TableCell>
                  <TableCell>更新时间</TableCell>
                  <TableCell align="right">操作</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {grants.map(grant => (
                  <TableRow key={grant.id} hover>
                    <TableCell>{userLabel(grant.username)}</TableCell>
                    <TableCell>{connectionLabel(grant.connectionId)}</TableCell>
                    <TableCell><ValueCell value={grant.database} /></TableCell>
                    <TableCell><ValueCell value={grant.tableName} /></TableCell>
                    <TableCell>
                      <Typography variant="caption" color="text.secondary">
                        {grant.updatedAt ? new Date(grant.updatedAt).toLocaleString() : '-'}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Tooltip title="编辑">
                        <IconButton size="small" onClick={() => openEdit(grant)}>
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="删除">
                        <IconButton size="small" color="error" onClick={() => handleDelete(grant.id)}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
                {grants.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 6, color: 'text.secondary' }}>
                      暂无授权记录
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>{editingId ? '编辑授权' : '新增授权'}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
          <FormControl fullWidth size="small">
            <InputLabel>用户</InputLabel>
            <Select
              value={form.username}
              label="用户"
              onChange={(event) => setForm(prev => ({ ...prev, username: event.target.value }))}
            >
              {users.map(user => (
                <MenuItem key={user.username} value={user.username}>
                  {user.name}（{user.username}）
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl fullWidth size="small">
            <InputLabel>连接</InputLabel>
            <Select
              value={form.connectionId}
              label="连接"
              onChange={(event) => setForm(prev => ({ ...prev, connectionId: event.target.value }))}
            >
              <MenuItem value="*">全部连接</MenuItem>
              {connections.map(connection => (
                <MenuItem key={connection.id} value={connection.id}>
                  {connection.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            fullWidth
            size="small"
            label="数据库"
            value={form.database}
            onChange={(event) => setForm(prev => ({ ...prev, database: event.target.value }))}
            helperText="支持逗号分隔（db1,db2）、* 通配、/regex/ 正则"
          />
          <TextField
            fullWidth
            size="small"
            label="表"
            value={form.tableName}
            onChange={(event) => setForm(prev => ({ ...prev, tableName: event.target.value }))}
            helperText="支持逗号分隔（users,orders,im_*）、* 与 ? 通配、/^im_/ 正则"
          />
          <Alert severity="info">
            授权按「用户 + 连接 + 数据库 + 表」匹配；数据库与表字段支持多值、通配符和 /正则/，管理员默认可见全部表。
          </Alert>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>取消</Button>
          <Button
            variant="contained"
            onClick={handleSave}
            disabled={!form.username || !form.connectionId}
          >
            保存
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default GrantManagement;
