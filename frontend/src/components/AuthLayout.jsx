import React from 'react';
import { Box, Paper, Typography } from '@mui/material';

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <Box display="flex" justifyContent="center" mt={2}>
      <Paper elevation={3} sx={{ display: 'flex', width: '100%', maxWidth: 820, minHeight: 520, overflow: 'hidden', borderRadius: 6 }}>
        <Box
          sx={{
            display: { xs: 'none', md: 'flex' },
            flexDirection: 'column',
            justifyContent: 'space-between',
            width: 320,
            p: 4,
            background: 'linear-gradient(160deg, #ccfbf1 0%, #99f6e4 100%)',
            color: '#0f172a',
          }}
        >
          <Box>
            <Typography variant="h4" fontWeight={600} gutterBottom>
              {title}
            </Typography>
            <Typography variant="h6" sx={{ color: '#115e59', fontWeight: 400 }}>
              {subtitle}
            </Typography>
          </Box>
          <Typography variant="h5" fontWeight={700} fontStyle="italic" sx={{ color: '#0d9488' }}>
            Smart Cart
          </Typography>
        </Box>
        <Box flex={1} p={{ xs: 3, md: 5 }} display="flex" flexDirection="column" justifyContent="center">
          {children}
        </Box>
      </Paper>
    </Box>
  );
}
