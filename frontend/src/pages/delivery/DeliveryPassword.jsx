import React from 'react';
import { Paper } from '@mui/material';
import ChangePassword from '../../components/ChangePassword';

export default function DeliveryPassword() {
  return (
    <Paper sx={{ p: 4 }}>
      <ChangePassword />
    </Paper>
  );
}
