import React from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { AppBar, Toolbar, Typography, Button, Box, Container } from '@mui/material';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import { useAuth } from '../hooks/useAuth';

// Minimal shell for delivery staff: no shop, no admin menus.
export default function DeliveryLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const link = { color: '#334155', textTransform: 'none', fontWeight: 500, '&.active': { color: '#0d9488', fontWeight: 700 } };

  return (
    <Box minHeight="100vh" bgcolor="background.default">
      <AppBar position="sticky" elevation={0} sx={{ bgcolor: '#fff', color: '#0f172a', borderBottom: '1px solid #ccfbf1' }}>
        <Toolbar sx={{ gap: 1, flexWrap: 'wrap' }}>
          <LocalShippingIcon color="primary" />
          <Typography fontWeight={800} sx={{ mr: 2 }}>
            Smart<span style={{ color: '#0d9488' }}>Cart</span> Delivery
          </Typography>
          <Button component={NavLink} to="/delivery" end sx={link}>
            My Deliveries
          </Button>
          <Button component={NavLink} to="/delivery/password" sx={link}>
            Change Password
          </Button>
          <Box flexGrow={1} />
          <Typography variant="body2" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' } }}>
            {user?.name}
          </Typography>
          <Button onClick={handleLogout} sx={{ textTransform: 'none' }}>
            Logout
          </Button>
        </Toolbar>
      </AppBar>
      <Container maxWidth="md" sx={{ py: 3 }}>
        <Outlet />
      </Container>
    </Box>
  );
}
