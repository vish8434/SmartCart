import React, { useState } from 'react';
import { useNavigate, useLocation, Link as RouterLink } from 'react-router-dom';
import { Box, TextField, Button, Typography, Link, Alert } from '@mui/material';
import { toast } from 'react-toastify';
import AuthLayout from '../../components/AuthLayout';
import { useAuth } from '../../hooks/useAuth';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(form);
      toast.success(`Welcome back, ${user.name}!`);
      const redirectTo =
        location.state?.from?.pathname ||
        (user.role === 'admin' ? '/admin/dashboard' : user.role === 'delivery' ? '/delivery' : '/');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout title="Login" subtitle="Get access to your orders, cart and recommendations">
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <Box component="form" onSubmit={handleSubmit} display="flex" flexDirection="column" gap={3}>
        <TextField
          variant="standard"
          label="Enter Email"
          name="email"
          type="email"
          required
          value={form.email}
          onChange={handleChange}
        />
        <TextField
          variant="standard"
          label="Enter Password"
          name="password"
          type="password"
          required
          value={form.password}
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
          {submitting ? 'Logging in...' : 'Login'}
        </Button>
      </Box>
      <Typography variant="body2" mt={2} align="center">
        <Link component={RouterLink} to="/forgot-password" underline="none" fontWeight={600}>
          Forgot your password?
        </Link>
      </Typography>
      <Typography variant="body2" mt={2} align="center">
        <Link component={RouterLink} to="/register" underline="none" fontWeight={600}>
          New to Smart Cart? Create an account
        </Link>
      </Typography>
    </AuthLayout>
  );
}
