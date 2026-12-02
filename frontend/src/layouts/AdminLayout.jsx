import React from 'react';
import { Outlet } from 'react-router-dom';
import { Box, Toolbar } from '@mui/material';
import Sidebar from '../components/Sidebar';

export default function AdminLayout() {
  return (
    <Box display="flex" minHeight="100vh" bgcolor="background.default">
      <Sidebar />
      <Box component="main" flexGrow={1} p={3}>
        <Toolbar />
        <Outlet />
      </Box>
    </Box>
  );
}
