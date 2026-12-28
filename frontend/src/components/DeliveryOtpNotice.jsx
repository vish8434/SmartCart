import React from 'react';
import { Box, Typography } from '@mui/material';
import LockIcon from '@mui/icons-material/Lock';

// Shown to the customer while an order is out for delivery. The delivery person must enter this code to complete it.
export default function DeliveryOtpNotice({ otp, label = 'Delivery OTP', hint = 'Share this code only with the delivery person when you receive your order.' }) {
  if (!otp) return null;
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        mt: 1,
        p: 1.5,
        borderRadius: 2,
        bgcolor: 'rgba(13,148,136,0.08)',
        border: '1px dashed',
        borderColor: 'primary.main',
      }}
    >
      <LockIcon color="primary" />
      <Box>
        <Typography variant="body2">
          {label}: <b style={{ fontSize: 20, letterSpacing: 4 }}>{otp}</b>
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {hint}
        </Typography>
      </Box>
    </Box>
  );
}
