import React from 'react';
import { Box, Chip, Paper, Typography } from '@mui/material';
import HistoryIcon from '@mui/icons-material/History';

const History = () => {
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', p: 4 }}>
      <Paper sx={{
        maxWidth: 720,
        mx: 'auto',
        mt: 6,
        p: 5,
        textAlign: 'center',
        borderRadius: 3,
        boxShadow: '0 8px 30px rgba(15,23,42,0.06)'
      }}>
        <Box sx={{
          width: 64,
          height: 64,
          mx: 'auto',
          mb: 2,
          borderRadius: '50%',
          display: 'grid',
          placeItems: 'center',
          bgcolor: 'primary.light',
          color: 'primary.dark'
        }}>
          <HistoryIcon fontSize="large" />
        </Box>
        <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>查询历史记录</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          此页面将展示历史查询记录，可从后端接口获取并复盘查询结果。
        </Typography>
        <Chip label="功能开发中" color="primary" variant="outlined" size="small" />
      </Paper>
    </Box>
  );
};

export default History;
