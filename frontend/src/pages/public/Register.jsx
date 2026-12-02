import React, { useState } from 'react';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import { Box, TextField, Button, Typography, Link, Alert } from '@mui/material';
import { toast } from 'react-toastify';
import AuthLayout from '../../components/AuthLayout';
import { useAuth } from '../../hooks/useAuth';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', address: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await register(form);
      toast.success(`Welcome to Smart Cart, ${user.name}!`);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout title="Looks like you're new here!" subtitle="Sign up with your details to get started">
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <Box component="form" onSubmit={handleSubmit} display="flex" flexDirection="column" gap={2}>
        <TextField variant="standard" label="Full Name" name="name" required value={form.name} onChange={handleChange} />
        <TextField
          variant="standard"
          label="Email"
          name="email"
          type="email"
          required
          value={form.email}
          onChange={handleChange}
        />
        <TextField
          variant="standard"
          label="Password"
          name="password"
          type="password"
          required
          helperText="Minimum 6 characters"
          value={form.password}
          onChange={handleChange}
        />
        <TextField variant="standard" label="Phone" name="phone" value={form.phone} onChange={handleChange} />
        <TextField
          variant="standard"
          label="Address"
          name="address"
          multiline
          rows={2}
          value={form.address}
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
          {submitting ? 'Creating account...' : 'Continue'}
        </Button>
      </Box>
      <Typography variant="body2" mt={3} align="center">
        <Link component={RouterLink} to="/login" underline="none" fontWeight={600}>
          Existing User? Log in
        </Link>
      </Typography>
    </AuthLayout>
  );
}
