import React, { useState } from 'react';
import { Box, Typography, TextField, Button, InputAdornment, IconButton, Alert } from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import { toast } from 'react-toastify';
import { authService } from '../services/authService';

const empty = { current: '', next: '', confirm: '' };

// Change-password form, shared by customers (storefront profile) and admins (admin profile).
export default function ChangePassword() {
  const [form, setForm] = useState(empty);
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.next.length < 6) return setError('New password must be at least 6 characters');
    if (form.next !== form.confirm) return setError('New password and confirmation do not match');
    if (form.next === form.current) return setError('New password must be different from the current one');

    setSaving(true);
    try {
      await authService.changePassword({ current_password: form.current, new_password: form.next });
      toast.success('Password updated successfully');
      setForm(empty);
    } catch (err) {
      setError(err.response?.data?.errors?.[0]?.message || err.response?.data?.message || 'Failed to update password');
    } finally {
      setSaving(false);
    }
  };

  const eye = (
    <InputAdornment position="end">
      <IconButton aria-label="Show or hide passwords" onClick={() => setShow((s) => !s)} edge="end">
        {show ? <VisibilityOffIcon /> : <VisibilityIcon />}
      </IconButton>
    </InputAdornment>
  );
  const field = (key, label, extra = {}) => (
    <TextField
      label={label}
      type={show ? 'text' : 'password'}
      value={form[key]}
      onChange={set(key)}
      required
      InputProps={{ endAdornment: key === 'current' ? eye : undefined }}
      {...extra}
    />
  );

  return (
    <Box component="form" onSubmit={handleSubmit} maxWidth={420} display="flex" flexDirection="column" gap={2}>
      <Typography variant="h5" fontWeight={700}>
        Change Password
      </Typography>
      <Typography variant="body2" color="text.secondary">
        Enter your current password, then choose a new one (at least 6 characters).
      </Typography>
      {error && <Alert severity="error">{error}</Alert>}
      {field('current', 'Current Password', { autoComplete: 'current-password' })}
      {field('next', 'New Password', { autoComplete: 'new-password' })}
      {field('confirm', 'Confirm New Password', { autoComplete: 'new-password' })}
      <Box>
        <Button type="submit" variant="contained" disableElevation disabled={saving} sx={{ px: 4 }}>
          {saving ? 'Updating...' : 'Update Password'}
        </Button>
      </Box>
    </Box>
  );
}
