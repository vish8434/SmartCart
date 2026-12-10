import React, { useEffect, useState } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField, MenuItem, Typography } from '@mui/material';
import { toast } from 'react-toastify';
import { orderService } from '../services/orderService';
import { adminService } from '../services/adminService';

// Assign (or reassign) a shipped order to a delivery person.
export default function AssignDeliveryDialog({ order, onClose, onSaved }) {
  const [staff, setStaff] = useState([]);
  const [assignee, setAssignee] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!order) return;
    setAssignee(order.assigned_to || '');
    adminService.getDeliveryStaff().then((res) => setStaff(res.staff)).catch(() => setStaff([]));
  }, [order]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await orderService.assignOrder(order.id, assignee || null);
      toast.success(res.message);
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to assign order');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={Boolean(order)} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Assign delivery: {order?.order_number}</DialogTitle>
      <DialogContent>
        {staff.length === 0 && (
          <Typography variant="body2" color="text.secondary" mb={1}>
            No delivery staff yet. Add a user with the Delivery role in Manage Users.
          </Typography>
        )}
        <TextField select fullWidth margin="dense" label="Delivery person" value={assignee} onChange={(e) => setAssignee(e.target.value)}>
          <MenuItem value="">
            <em>Not assigned</em>
          </MenuItem>
          {staff.map((s) => (
            <MenuItem key={s.id} value={s.id}>
              {s.name}
              {s.phone ? ` · ${s.phone}` : ''}
            </MenuItem>
          ))}
        </TextField>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button variant="contained" disableElevation onClick={handleSave} disabled={saving}>
          {saving ? 'Saving...' : 'Save'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
