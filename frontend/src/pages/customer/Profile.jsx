import React, { useState } from 'react';
import { Box, Paper, Typography, TextField, Button, Avatar, Alert } from '@mui/material';
import { toast } from 'react-toastify';
import { useAuth } from '../../hooks/useAuth';
import { authService } from '../../services/authService';

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    address: user?.address || '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const res = await authService.updateProfile(form);
      updateUser(res.user);
      toast.success('Profile updated successfully');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box display="flex" justifyContent="center">
      <Paper sx={{ p: 4, width: '100%', maxWidth: 480 }}>
        <Box display="flex" flexDirection="column" alignItems="center" mb={3}>
          <Avatar sx={{ width: 72, height: 72, bgcolor: 'primary.main', fontSize: 28, mb: 1 }}>
            {user?.name?.charAt(0).toUpperCase()}
          </Avatar>
          <Typography variant="h6" fontWeight={700}>
            {user?.email}
          </Typography>
          <Typography variant="caption" color="text.secondary" textTransform="uppercase">
            {user?.role}
          </Typography>
        </Box>

        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        <Box component="form" onSubmit={handleSubmit} display="flex" flexDirection="column" gap={2}>
          <TextField label="Full Name" name="name" value={form.name} onChange={handleChange} required />
          <TextField label="Phone" name="phone" value={form.phone} onChange={handleChange} />
          <TextField label="Address" name="address" multiline rows={2} value={form.address} onChange={handleChange} />
          <Button type="submit" variant="contained" size="large" disabled={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </Box>
      </Paper>
    </Box>
  );
}
