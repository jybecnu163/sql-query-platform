import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AgGridReact } from 'ag-grid-react';
import 'ag-grid-community/styles/ag-grid.css';
import 'ag-grid-community/styles/ag-theme-alpine.css';
import { Box, Chip, Tab, Tabs, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import TableChartIcon from '@mui/icons-material/TableChart';
import { closeTask, setActiveTask } from '../store/slices/mainSlice';

const STATUS_META = {
  RUNNING: { label: '运行中', color: 'info' },
  FINISHED: { label: '完成', color: 'success' },
  FAILED: { label: '失败', color: 'error' },
  STOPPED: { label: '已停止', color: 'default' }
};

const cardSx = {
  flex: 1,
  minHeight: 0,
  display: 'flex',
  flexDirection: 'column',
  bgcolor: 'background.paper',
  border: '1px solid',
  borderColor: 'divider',
  borderRadius: 2.5,
  boxShadow: '0 1px 3px rgba(15,23,42,0.04)',
  overflow: 'hidden'
};

const ResultTable = () => {
  const dispatch = useDispatch();
  const query = useSelector(state => state.main.querys[state.main.activeIndex]);
  const tasks = query?.tasks || [];
  const activeTaskIndex = query?.activeTask ?? 0;
  const activeIndex = Math.min(activeTaskIndex, Math.max(tasks.length - 1, 0));
  const task = tasks[activeIndex];
  const { tableData = [], columnNames = [] } = task?.result || {};
  const status = STATUS_META[task?.status] || { label: task?.status || '未执行', color: 'default' };
  const rowCount = tableData.length;
  const columnCount = columnNames.length;

  const columnDefs = columnNames.map(name => ({
    field: name,
    headerName: name,
    sortable: true,
    filter: true
  }));

  const rowData = tableData.map(row => {
    const obj = {};
    columnNames.forEach((name, idx) => { obj[name] = row[idx]; });
    return obj;
  });

  const header = (
    <Box sx={{
      px: 2.5,
      py: 1.5,
      flexShrink: 0,
      display: 'flex',
      alignItems: 'center',
      borderBottom: 1,
      borderColor: 'divider',
      bgcolor: '#FCFDFE'
    }}>
      <Box sx={{
        width: 32,
        height: 32,
        mr: 1.5,
        borderRadius: 2,
        display: 'grid',
        placeItems: 'center',
        bgcolor: 'primary.light',
        color: 'primary.dark'
      }}>
        <TableChartIcon fontSize="small" />
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.2 }}>查询结果</Typography>
        <Typography variant="caption" color="text.secondary">每次执行会生成一个独立结果页</Typography>
      </Box>
      {tasks.length > 0 && (
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          <Chip label={`${rowCount} 行 · ${columnCount} 列`} size="small" variant="outlined" sx={{ height: 24, fontSize: 11 }} />
          <Chip label={status.label} color={status.color} size="small" sx={{ height: 24, fontSize: 11 }} />
        </Box>
      )}
    </Box>
  );

  if (tasks.length === 0) {
    return (
      <Box sx={cardSx}>
        {header}
        <Box sx={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 0.75,
          color: 'text.secondary'
        }}>
          <Box sx={{
            width: 52,
            height: 52,
            mb: 0.5,
            borderRadius: '50%',
            display: 'grid',
            placeItems: 'center',
            bgcolor: 'primary.light',
            color: 'primary.dark'
          }}>
            <TableChartIcon />
          </Box>
          <Typography variant="body1" sx={{ fontWeight: 600 }}>暂无查询结果</Typography>
          <Typography variant="caption">在上方编辑器中执行 SQL 后，结果会显示在这里</Typography>
        </Box>
      </Box>
    );
  }

  const tabItems = tasks.map((item, index) => (
    <Tab
      key={`${item.id}-${index}`}
      value={index}
      title={item.sql}
      sx={{
        minHeight: 40,
        textTransform: 'none',
        '&.Mui-selected': { color: 'primary.main', fontWeight: 700 }
      }}
      label={`${item.name} · ${STATUS_META[item.status]?.label || item.status}`}
      icon={
        <CloseIcon
          onClick={(event) => {
            event.stopPropagation();
            dispatch(closeTask(index));
          }}
          sx={{ fontSize: 14, ml: 0.5, color: 'inherit', '&:hover': { color: 'error.main' } }}
        />
      }
      iconPosition="end"
    />
  ));

  return (
    <Box sx={cardSx}>
      {header}
      <Box sx={{ flexShrink: 0, borderBottom: 1, borderColor: 'divider', bgcolor: '#FAFCFD', px: 1 }}>
        <Tabs
          value={activeIndex}
          onChange={(_, value) => dispatch(setActiveTask(value))}
          variant="scrollable"
          scrollButtons="auto"
          sx={{
            minHeight: 40,
            '& .MuiTabs-indicator': { height: 3, borderRadius: '3px 3px 0 0' }
          }}
        >
          {tabItems}
        </Tabs>
      </Box>
      <Box sx={{ position: 'relative', flex: 1, minHeight: 0, width: '100%', overflow: 'hidden' }} className="ag-theme-alpine">
        <Box sx={{ position: 'absolute', inset: 0 }}>
          <AgGridReact
            columnDefs={columnDefs}
            rowData={rowData}
            pagination={true}
            paginationPageSize={10}
            suppressHorizontalScroll={false}
            style={{ height: '100%', width: '100%' }}
          />
        </Box>
      </Box>
      <Box sx={{
        px: 2.5,
        py: 1,
        flexShrink: 0,
        borderTop: 1,
        borderColor: 'divider',
        display: 'flex',
        justifyContent: 'space-between',
        bgcolor: '#FCFDFE'
      }}>
        <Typography variant="caption" color="text.secondary">共 {rowCount} 条记录</Typography>
        <Typography variant="caption" color="text.secondary">每页 10 条 · 支持排序与筛选</Typography>
      </Box>
    </Box>
  );
};

export default ResultTable;
