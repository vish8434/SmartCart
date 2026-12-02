import React from 'react';
import { Box, CircularProgress } from '@mui/material';

export default function Loader({ height = '50vh' }) {
  return (
    <Box display="flex" justifyContent="center" alignItems="center" minHeight={height}>
      <CircularProgress />
    </Box>
  );
}
