import React, { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, TextField, Button, Typography, Link, Alert } from '@mui/material';
import AuthLayout from '../../components/AuthLayout';
import { authService } from '../../services/authService';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      // The API always returns a generic success message, whether or not the
      // email is registered, so it can't be used to discover valid accounts.
      await authService.forgotPassword(email);
      setSent(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout title="Forgot Password" subtitle="We'll email you a link to reset it">
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      {sent ? (
        <Alert severity="success">
          If an account exists for <strong>{email}</strong>, a password reset link has been sent to it. The link
          expires in 30 minutes.
        </Alert>
      ) : (
        <Box component="form" onSubmit={handleSubmit} display="flex" flexDirection="column" gap={3}>
          <TextField
            variant="standard"
            label="Enter Email"
            name="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Button
            type="submit"
            variant="contained"
            size="large"
            disableElevation
            disabled={submitting}
            sx={{ bgcolor: '#0d9488', '&:hover': { bgcolor: '#0f766e' }, textTransform: 'none', fontWeight: 600 }}
          >
            {submitting ? 'Sending...' : 'Send reset link'}
          </Button>
        </Box>
      )}
      <Typography variant="body2" mt={3} align="center">
        <Link component={RouterLink} to="/login" underline="none" fontWeight={600}>
          Back to login
        </Link>
      </Typography>
    </AuthLayout>
  );
}
