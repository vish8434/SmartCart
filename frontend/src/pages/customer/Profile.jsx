import React from 'react';
import { useLocation } from 'react-router-dom';
import { Paper, Divider } from '@mui/material';
import AccountLayout from '../../components/AccountLayout';
import ProfileInfo from '../../components/ProfileInfo';
import AddressManager from '../../components/AddressManager';
import ChangePassword from '../../components/ChangePassword';

export default function Profile() {
  const { pathname } = useLocation();

  // The admin panel reuses this page without the storefront sidebar.
  if (pathname.startsWith('/admin')) {
    return (
      <Paper sx={{ p: 4, maxWidth: 800 }}>
        <ProfileInfo />
        <Divider sx={{ my: 4 }} />
        <ChangePassword />
      </Paper>
    );
  }

  return (
    <AccountLayout>
      {pathname === '/profile/addresses' && <AddressManager />}
      {pathname === '/profile/password' && <ChangePassword />}
      {!['/profile/addresses', '/profile/password'].includes(pathname) && <ProfileInfo />}
    </AccountLayout>
  );
}
