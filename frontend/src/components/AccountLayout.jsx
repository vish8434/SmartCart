import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Box, Paper, Typography, Avatar, List, ListItemButton, ListItemIcon, ListItemText, Divider } from '@mui/material';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import PersonIcon from '@mui/icons-material/Person';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { useAuth } from '../hooks/useAuth';

const subLinks = [
  { label: 'Profile Information', to: '/profile' },
  { label: 'Manage Addresses', to: '/profile/addresses' },
  { label: 'Change Password', to: '/profile/password' },
];

const ACTIVE_BG = 'rgba(13,148,136,0.08)';
const sectionText = { fontWeight: 600, color: 'text.secondary' };

// Flipkart-style account area: "Hello" card + MY ORDERS / ACCOUNT SETTINGS sidebar, page content on the right.
export default function AccountLayout({ children }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const onOrders = pathname.startsWith('/orders');

  return (
    <Box display="flex" gap={2} flexDirection={{ xs: 'column', md: 'row' }} alignItems="flex-start">
      <Box width={{ xs: '100%', md: 300 }} flexShrink={0}>
        <Paper sx={{ p: 2, mb: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
          <Avatar sx={{ width: 52, height: 52, bgcolor: 'primary.main', fontSize: 22 }}>
            {user?.name?.charAt(0).toUpperCase()}
          </Avatar>
          <Box>
            <Typography variant="caption">Hello,</Typography>
            <Typography fontWeight={700}>{user?.name}</Typography>
          </Box>
        </Paper>

        <Paper>
          <List disablePadding>
            <ListItemButton component={NavLink} to="/orders" sx={{ py: 2, bgcolor: onOrders ? ACTIVE_BG : 'transparent' }}>
              <ListItemIcon sx={{ minWidth: 40, color: 'primary.main' }}>
                <ReceiptLongIcon />
              </ListItemIcon>
              <ListItemText
                primary="MY ORDERS"
                primaryTypographyProps={{ ...sectionText, color: onOrders ? 'primary.main' : 'text.secondary' }}
              />
              <ChevronRightIcon color="action" />
            </ListItemButton>
            <Divider />
            <ListItemButton disabled sx={{ py: 2, opacity: '1 !important' }}>
              <ListItemIcon sx={{ minWidth: 40, color: 'primary.main' }}>
                <PersonIcon />
              </ListItemIcon>
              <ListItemText primary="ACCOUNT SETTINGS" primaryTypographyProps={sectionText} />
            </ListItemButton>
            {subLinks.map((l) => {
              const active = pathname === l.to;
              return (
                <ListItemButton
                  key={l.to}
                  component={NavLink}
                  to={l.to}
                  end
                  sx={{ pl: 7, py: 1.3, bgcolor: active ? ACTIVE_BG : 'transparent' }}
                >
                  <ListItemText
                    primary={l.label}
                    primaryTypographyProps={{
                      color: active ? 'primary.main' : 'text.primary',
                      fontWeight: active ? 600 : 400,
                      fontSize: 14,
                    }}
                  />
                </ListItemButton>
              );
            })}
          </List>
        </Paper>
      </Box>

      <Paper sx={{ flex: 1, minWidth: 0, p: { xs: 2, md: 4 }, width: '100%' }}>{children}</Paper>
    </Box>
  );
}
