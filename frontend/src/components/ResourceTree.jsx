import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { TreeView, TreeItem } from '@mui/lab';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import StorageIcon from '@mui/icons-material/Storage';
import TableChartIcon from '@mui/icons-material/TableChart';
import { Box, Chip, CircularProgress, Typography } from '@mui/material';
import api from '../services/api';
import { addTable } from '../store/slices/focusedTablesSlice';
import { appendSqlToCurrent } from '../store/slices/mainSlice';
import { setFullMetadata, setColumnsData, clearTablesData } from '../store/slices/dataSlice';

const ResourceTree = () => {
  const dispatch = useDispatch();
  const datasource = useSelector(state => state.data.datasource);
  const connections = useSelector(state => state.data.connections);
  const connectionLabel = connections.find(item => item.id === datasource)?.name || datasource;
  const databases = useSelector(state => state.data.elementData);
  const tablesData = useSelector(state => state.data.tablesData);
  const columnsData = useSelector(state => state.data.columnsData);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState([]);

  // 加载完整元数据（一次性获取所有库、表、字段）
  const loadFullMetadata = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/rest/table/full-metadata/${datasource}`);
      if (res.data.success) {
        dispatch(setFullMetadata(res.data.data));
      } else {
        console.error('获取完整元数据失败:', res.data.msg);
      }
    } catch (err) {
      console.error('请求完整元数据失败:', err);
    }
    setLoading(false);
  };

  // 切换数据源时重新加载
  useEffect(() => {
    loadFullMetadata();
    setExpanded([]);
    dispatch(clearTablesData());
  }, [datasource]);

  // 获取字段信息（用于双击表）
  const fetchTableColumns = async (dbName, tableName, colsData) => {
    const key = `${dbName}.${tableName}`;
    const existing = colsData[key];
    if (existing) return existing;
    try {
      const res = await api.get(`/rest/table/showColumns/${datasource}/${dbName}/${tableName}`);
      if (res.data.success) {
        dispatch(setColumnsData({ tableKey: key, columns: res.data.data }));
        return res.data.data;
      }
      return [];
    } catch (err) {
      console.error('获取字段失败:', err);
      return [];
    }
  };

  // 生成带别名和所有字段的 SELECT 语句
  const generateSelectSql = (dbName, tableName, columns) => {
    if (!columns || columns.length === 0) {
      return `SELECT * FROM ${dbName}.${tableName};`;
    }
    const alias = 'a';
    const fieldList = columns.map(col => `${alias}.${col.name}`).join(', ');
    return `SELECT ${fieldList} FROM ${dbName}.${tableName} AS ${alias};`;
  };

  // 双击表名
  const handleTableDoubleClick = async (dbName, tableName) => {
    const columns = await fetchTableColumns(dbName, tableName, columnsData);
    const selectSql = generateSelectSql(dbName, tableName, columns);
    dispatch(appendSqlToCurrent(selectSql));
    dispatch(addTable({ database: dbName, tableName, columns }));
    console.log(`已将 ${dbName}.${tableName} 添加到关注表列表并生成 SELECT`);
  };

  // 双击数据库：仅展开，无需额外加载（因为元数据已预先加载）
  const handleDoubleClick = (dbName) => {
    if (!expanded.includes(dbName)) {
      setExpanded(prev => [...prev, dbName]);
    }
  };

  const handleToggle = (event, nodeIds) => {
    setExpanded(nodeIds);
  };

  if (loading) {
    return (
      <Box sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 1.5,
        color: 'text.secondary'
      }}>
        <CircularProgress size={28} />
        <Typography variant="body2">正在加载元数据...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: 'background.paper' }}>
      <Box sx={{ px: 2, py: 2, borderBottom: 1, borderColor: 'divider', bgcolor: '#FCFDFE' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
          <Box sx={{
            width: 34,
            height: 34,
            borderRadius: 2,
            display: 'grid',
            placeItems: 'center',
            bgcolor: 'primary.light',
            color: 'primary.dark'
          }}>
            <StorageIcon fontSize="small" />
          </Box>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.2 }}>数据源</Typography>
            <Typography variant="caption" color="text.secondary">双击表名生成 SELECT</Typography>
          </Box>
          <Chip
            label={connectionLabel}
            size="small"
            color="primary"
            variant="outlined"
            sx={{ height: 22, fontSize: 11 }}
          />
        </Box>
      </Box>

      <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', p: 1.5 }}>
        {databases.length === 0 ? (
          <Box sx={{ py: 6, textAlign: 'center' }}>
            <TableChartIcon sx={{ fontSize: 32, color: 'text.disabled', mb: 1 }} />
            <Typography variant="body2" color="text.secondary">暂无元数据</Typography>
            <Typography variant="caption" color="text.secondary">请检查数据库服务与连接配置</Typography>
          </Box>
        ) : (
          <TreeView
            defaultCollapseIcon={<ExpandMoreIcon />}
            defaultExpandIcon={<ChevronRightIcon />}
            expanded={expanded}
            onNodeToggle={handleToggle}
            sx={{
              '& .MuiTreeItem-content': {
                borderRadius: 1.5,
                mb: 0.5,
                py: 0.25,
                '&:hover': { bgcolor: 'rgba(0,169,157,0.06)' }
              },
              '& .MuiTreeItem-content.Mui-selected': {
                bgcolor: 'rgba(0,169,157,0.12)',
                color: 'primary.dark'
              },
              '& .MuiTreeItem-iconContainer': { color: 'primary.main' },
              '& .MuiTreeItem-label': { fontSize: 13 }
            }}
          >
            {databases.map(db => (
              <TreeItem
                key={db.database}
                nodeId={db.database}
                label={db.database}
                icon={<StorageIcon />}
                onDoubleClick={() => handleDoubleClick(db.database)}
              >
                {(tablesData[db.database] || []).map(tableName => (
                  <TreeItem
                    key={tableName}
                    nodeId={`${db.database}/${tableName}`}
                    label={tableName}
                    icon={<TableChartIcon />}
                    onDoubleClick={() => handleTableDoubleClick(db.database, tableName)}
                  />
                ))}
              </TreeItem>
            ))}
          </TreeView>
        )}
      </Box>
    </Box>
  );
};

export default ResourceTree;
