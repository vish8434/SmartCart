import React, { useEffect, useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  MenuItem,
  Box,
  ToggleButtonGroup,
  ToggleButton,
  FormControlLabel,
  Checkbox,
  Typography,
} from '@mui/material';
import { toast } from 'react-toastify';
import { addressService } from '../services/addressService';
import { INDIAN_STATES } from '../utils/address';

const empty = {
  full_name: '', phone: '', pincode: '', line1: '', line2: '', landmark: '', city: '', state: '', type: 'Home', is_default: false,
};

// Add/edit dialog for one address. `address` = existing address to edit, or null to add a new one.
export default function AddressFormDialog({ open, address, defaultName, onClose, onSaved }) {
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(address ? { ...empty, ...address } : { ...empty, full_name: defaultName || '' });
      setErrors({});
    }
  }, [open, address, defaultName]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const validate = () => {
    const e = {};
    if (!form.full_name.trim()) e.full_name = 'Name is required';
    if (!/^[6-9]\d{9}$/.test(form.phone.trim())) e.phone = 'Enter a valid 10-digit mobile number';
    if (!/^\d{6}$/.test(form.pincode.trim())) e.pincode = 'Enter a valid 6-digit pincode';
    if (!form.line1.trim()) e.line1 = 'Flat / house / building is required';
    if (!form.city.trim()) e.city = 'City is required';
    if (!form.state) e.state = 'Select a state';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const res = address
        ? await addressService.updateAddress(address.id, form)
        : await addressService.createAddress(form);
      toast.success(res.message);
      onSaved(res.address);
    } catch (err) {
      toast.error(err.response?.data?.errors?.[0]?.message || err.response?.data?.message || 'Failed to save address');
    } finally {
      setSaving(false);
    }
  };

  const field = (name, label, props = {}) => (
    <TextField
      size="small"
      fullWidth
      name={name}
      label={label}
      value={form[name]}
      onChange={handleChange}
      error={Boolean(errors[name])}
      helperText={errors[name]}
      {...props}
    />
  );

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{address ? 'Edit Address' : 'Add a New Address'}</DialogTitle>
      <DialogContent dividers>
        <Box display="grid" gridTemplateColumns={{ xs: '1fr', sm: '1fr 1fr' }} gap={2} mt={0.5}>
          {field('full_name', 'Full Name')}
          {field('phone', '10-digit Mobile Number', { inputProps: { maxLength: 10 } })}
          {field('pincode', 'Pincode', { inputProps: { maxLength: 6 } })}
          {field('city', 'City / District / Town')}
          <Box gridColumn={{ sm: '1 / -1' }}>{field('line1', 'Flat, House no., Building, Company')}</Box>
          <Box gridColumn={{ sm: '1 / -1' }}>{field('line2', 'Area, Street, Sector, Village (optional)')}</Box>
          {field('landmark', 'Landmark (optional)')}
          {field('state', 'State', { select: true, children: INDIAN_STATES.map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>) })}
        </Box>
        <Typography variant="caption" color="text.secondary" display="block" mt={2} mb={0.5}>
          Address type
        </Typography>
        <ToggleButtonGroup
          exclusive
          size="small"
          color="primary"
          value={form.type}
          onChange={(e, v) => v && setForm({ ...form, type: v })}
        >
          <ToggleButton value="Home">Home</ToggleButton>
          <ToggleButton value="Work">Work</ToggleButton>
        </ToggleButtonGroup>
        <Box>
          <FormControlLabel
            control={<Checkbox checked={Boolean(form.is_default)} onChange={(e) => setForm({ ...form, is_default: e.target.checked })} />}
            label="Make this my default address"
          />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>Cancel</Button>
        <Button variant="contained" disableElevation onClick={handleSave} disabled={saving}>
          {saving ? 'Saving...' : 'Save Address'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
