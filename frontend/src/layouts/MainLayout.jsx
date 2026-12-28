import React from 'react';
import { Outlet, Link as RouterLink, Navigate } from 'react-router-dom';
import { Box, Container, Typography } from '@mui/material';
import Navbar from '../components/Navbar';
import { useAuth } from '../hooks/useAuth';

export default function MainLayout() {
  const { user } = useAuth();
  // Delivery staff only work inside their own module, never the customer storefront.
  if (user?.role === 'delivery') return <Navigate to="/delivery" replace />;

  return (
    <Box display="flex" flexDirection="column" minHeight="100vh" bgcolor="background.default">
      <Navbar />
      <Container maxWidth="xl" sx={{ flexGrow: 1, py: 3 }}>
        <Outlet />
      </Container>
      <Box component="footer" bgcolor="#f0fdfa" color="#0f172a" mt={4}>
        <Container maxWidth="xl" sx={{ py: 4 }}>
          <Box display="grid" gridTemplateColumns={{ xs: '1fr 1fr', md: 'repeat(4, 1fr)' }} gap={3}>
            {[
              ['ABOUT', [['Products', '/products'], ['Login', '/login'], ['Register', '/register']]],
              ['HELP', [['My Orders', '/orders'], ['Cart', '/cart'], ['Profile', '/profile']]],
              ['SHOP', [['All Products', '/products'], ['Scan QR to Add', '/']]],
            ].map(([heading, links]) => (
              <Box key={heading}>
                <Typography variant="caption" sx={{ color: '#0f766e' }} fontWeight={600}>
                  {heading}
                </Typography>
                {links.map(([label, to]) => (
                  <Typography
                    key={label}
                    component={RouterLink}
                    to={to}
                    variant="body2"
                    sx={{ display: 'block', color: '#134e4a', textDecoration: 'none', mt: 1, '&:hover': { textDecoration: 'underline' } }}
                  >
                    {label}
                  </Typography>
                ))}
              </Box>
            ))}
            <Box>
              <Typography variant="caption" sx={{ color: '#0f766e' }} fontWeight={600}>
                SMART CART
              </Typography>
              <Typography variant="body2" mt={1}>
                AI Powered QR Based Shopping Cart and Billing System
              </Typography>
            </Box>
          </Box>
        </Container>
        <Box py={2} textAlign="center" borderTop="1px solid #99f6e4" fontSize={14}>
          © {new Date().getFullYear()} Smart Cart
        </Box>
      </Box>
    </Box>
  );
}
