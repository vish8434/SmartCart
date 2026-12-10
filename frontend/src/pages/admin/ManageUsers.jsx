import React, { useEffect, useState } from 'react';
import {
  Box,
  Typography,
  Switch,
  Select,
  MenuItem,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Stack,
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import { toast } from 'react-toastify';
import Loader from '../../components/Loader';
import { adminService } from '../../services/adminService';

const emptyForm = { name: '', email: '', password: '', phone: '', address: '', role: 'admin' };

export default function ManageUsers() {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadUsers = () => {
    setLoading(true);
    adminService
      .getUsers({ limit: 100 })
      .then((res) => setUsers(res.users))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleToggleActive = async (id, isActive) => {
    try {
      await adminService.updateUserStatus(id, isActive);
      toast.success('User status updated');
      loadUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update user');
    }
  };

  const handleRoleChange = async (id, role) => {
    try {
      await adminService.updateUserRole(id, role);
      toast.success('User role updated');
      loadUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update role');
    }
  };

  const columns = [
    { field: 'name', headerName: 'Name', flex: 1 },
    { field: 'email', headerName: 'Email', flex: 1 },
    { field: 'phone', headerName: 'Phone', width: 140 },
    {
      field: 'role',
      headerName: 'Role',
      width: 140,
      renderCell: (params) => (
        <Select size="small" value={params.value} onChange={(e) => handleRoleChange(params.row.id, e.target.value)}>
          <MenuItem value="customer">Customer</MenuItem>
          <MenuItem value="admin">Admin</MenuItem>
          <MenuItem value="delivery">Delivery</MenuItem>
        </Select>
      ),
    },
    {
      field: 'is_active',
      headerName: 'Active',
      width: 110,
      renderCell: (params) => (
        <Switch
          checked={Boolean(params.value)}
          onChange={(e) => handleToggleActive(params.row.id, e.target.checked)}
        />
      ),
    },
    {
      field: 'created_at',
      headerName: 'Joined',
      width: 180,
      valueFormatter: (value) => new Date(value).toLocaleDateString('en-IN'),
    },
  ];

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminService.createUser(form);
      toast.success('User created');
      setOpen(false);
      setForm(emptyForm);
      loadUsers();
    } catch (err) {
      const data = err.response?.data;
      toast.error(data?.errors?.[0]?.message || data?.message || 'Failed to create user');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loader />;

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h5" fontWeight={700}>
          Manage Users
        </Typography>
        <Button variant="contained" onClick={() => setOpen(true)}>
          Add User
        </Button>
      </Box>
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <form onSubmit={handleCreate}>
          <DialogTitle>Add User</DialogTitle>
          <DialogContent>
            <Stack spacing={2} mt={1}>
              <TextField label="Name" name="name" value={form.name} onChange={handleChange} required />
              <TextField label="Email" name="email" type="email" value={form.email} onChange={handleChange} required />
              <TextField
                label="Password"
                name="password"
                type="password"
                value={form.password}
                onChange={handleChange}
                required
                inputProps={{ minLength: 6 }}
              />
              <TextField label="Phone" name="phone" value={form.phone} onChange={handleChange} />
              <TextField label="Address" name="address" value={form.address} onChange={handleChange} />
              <TextField select label="Role" name="role" value={form.role} onChange={handleChange}>
                <MenuItem value="admin">Admin</MenuItem>
                <MenuItem value="customer">Customer</MenuItem>
                <MenuItem value="delivery">Delivery person (sees only assigned deliveries)</MenuItem>
              </TextField>
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={saving}>
              Create
            </Button>
          </DialogActions>
        </form>
      </Dialog>
      <Box sx={{ height: 560, bgcolor: 'background.paper' }}>
        <DataGrid
          rows={users}
          columns={columns}
          pageSizeOptions={[10, 25, 50]}
          initialState={{ pagination: { paginationModel: { pageSize: 10 } } }}
        />
      </Box>
    </Box>
  );
}
