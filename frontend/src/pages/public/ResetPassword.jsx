import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link as RouterLink } from 'react-router-dom';
import { Box, TextField, Button, Typography, Link, Alert } from '@mui/material';
import { toast } from 'react-toastify';
import AuthLayout from '../../components/AuthLayout';
import { authService } from '../../services/authService';

export default function ResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const email = searchParams.get('email') || '';
  const [form, setForm] = useState({ new_password: '', confirm_password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.new_password !== form.confirm_password) {
      setError('Passwords do not match');
      return;
    }

    setSubmitting(true);
    try {
      await authService.resetPassword({ email, token, new_password: form.new_password });
      toast.success('Password reset successfully. Please log in.');
      navigate('/login', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not reset password');
    } finally {
      setSubmitting(false);
    }
  };

  if (!token || !email) {
    return (
      <AuthLayout title="Reset Password" subtitle="Choose a new password for your account">
        <Alert severity="error">
          This reset link is missing required details. Please request a new one from the{' '}
          <Link component={RouterLink} to="/forgot-password" underline="none" fontWeight={600}>
            forgot password
          </Link>{' '}
          page.
        </Alert>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Reset Password" subtitle="Choose a new password for your account">
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <Box component="form" onSubmit={handleSubmit} display="flex" flexDirection="column" gap={3}>
        <TextField
          variant="standard"
          label="New Password"
          name="new_password"
          type="password"
          required
          helperText="Minimum 6 characters"
          value={form.new_password}
          onChange={handleChange}
        />
        <TextField
          variant="standard"
          label="Confirm New Password"
          name="confirm_password"
          type="password"
          required
          value={form.confirm_password}
          onChange={handleChange}
        />
        <Button
          type="submit"
          variant="contained"
          size="large"
          disableElevation
          disabled={submitting}
          sx={{ bgcolor: '#0d9488', '&:hover': { bgcolor: '#0f766e' }, textTransform: 'none', fontWeight: 600 }}
        >
          {submitting ? 'Resetting...' : 'Reset Password'}
        </Button>
      </Box>
      <Typography variant="body2" mt={3} align="center">
        <Link component={RouterLink} to="/login" underline="none" fontWeight={600}>
          Back to login
        </Link>
      </Typography>
    </AuthLayout>
  );
}
