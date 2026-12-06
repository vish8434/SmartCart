import React, { useState } from 'react';
import { Box, Typography, TextField, Button, Radio, RadioGroup, FormControlLabel } from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import { toast } from 'react-toastify';
import { useAuth } from '../hooks/useAuth';
import { authService } from '../services/authService';

const fieldSx = { width: { xs: '100%', sm: 280 }, '& .MuiInputBase-root': { bgcolor: '#f8fafc' } };

const splitName = (name = '') => {
  const [first = '', ...rest] = name.split(' ');
  return { firstName: first, lastName: rest.join(' ') };
};

const fromUser = (user) => ({
  ...splitName(user?.name),
  gender: user?.gender || '',
  email: user?.email || '',
  phone: user?.phone || '',
});

// Whole profile in one form: a single Edit button unlocks every field, a single Save stores them all.
export default function ProfileInfo() {
  const { user, updateUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(() => fromUser(user));

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const startEdit = () => {
    setForm(fromUser(user));
    setEditing(true);
  };

  const handleSave = async () => {
    if (!form.firstName.trim()) {
      toast.error('First name is required');
      return;
    }
    setSaving(true);
    try {
      const res = await authService.updateProfile({
        name: `${form.firstName.trim()} ${form.lastName.trim()}`.trim(),
        gender: form.gender,
        email: form.email.trim(),
        phone: form.phone.trim(),
      });
      updateUser({ ...user, ...res.user });
      toast.success('Profile updated successfully');
      setEditing(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const heading = (text) => (
    <Typography variant="h6" fontWeight={700} mb={2}>
      {text}
    </Typography>
  );

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h5" fontWeight={700}>
          Profile Information
        </Typography>
        {editing ? (
          <Box display="flex" gap={1}>
            <Button onClick={() => setEditing(false)} disabled={saving}>
              Cancel
            </Button>
            <Button variant="contained" disableElevation onClick={handleSave} disabled={saving} sx={{ px: 4 }}>
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </Box>
        ) : (
          <Button variant="outlined" startIcon={<EditIcon />} onClick={startEdit}>
            Edit
          </Button>
        )}
      </Box>

      {heading('Personal Information')}
      <Box display="flex" gap={2} flexWrap="wrap" mb={3}>
        <TextField sx={fieldSx} label="First Name" value={form.firstName} onChange={set('firstName')} disabled={!editing} />
        <TextField sx={fieldSx} label="Last Name" value={form.lastName} onChange={set('lastName')} disabled={!editing} />
      </Box>
      <Typography variant="body2" mb={0.5}>
        Your Gender
      </Typography>
      <RadioGroup row value={form.gender} onChange={set('gender')} sx={{ mb: 4 }}>
        <FormControlLabel value="Male" control={<Radio />} label="Male" disabled={!editing} />
        <FormControlLabel value="Female" control={<Radio />} label="Female" disabled={!editing} />
      </RadioGroup>

      {heading('Email Address')}
      <TextField sx={{ ...fieldSx, mb: 4 }} type="email" value={form.email} onChange={set('email')} disabled={!editing} />

      {heading('Mobile Number')}
      <TextField
        sx={fieldSx}
        placeholder="Add mobile number"
        value={form.phone}
        onChange={set('phone')}
        disabled={!editing}
      />
    </Box>
  );
}
