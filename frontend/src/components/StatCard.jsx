import React from 'react';
import { Paper, Box, Typography, Avatar } from '@mui/material';

export default function StatCard({ title, value, icon, color = 'primary.main' }) {
  return (
    <Paper elevation={1} sx={{ p: 3, display: 'flex', alignItems: 'center', gap: 2, height: '100%' }}>
      <Avatar sx={{ bgcolor: color, width: 56, height: 56 }}>{icon}</Avatar>
      <Box>
        <Typography variant="body2" color="text.secondary">
          {title}
        </Typography>
        <Typography variant="h5" fontWeight={700}>
          {value}
        </Typography>
      </Box>
    </Paper>
  );
}
