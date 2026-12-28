import React, { useEffect, useState } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField, MenuItem, Typography } from '@mui/material';
import { toast } from 'react-toastify';
import { orderService } from '../services/orderService';
import { adminService } from '../services/adminService';

// Approve a return request by choosing the delivery person who will collect the item from the customer.
export default function ReturnPickupDialog({ order, onClose, onSaved }) {
  const [staff, setStaff] = useState([]);
  const [assignee, setAssignee] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!order) return;
    setAssignee('');
    adminService.getDeliveryStaff().then((res) => setStaff(res.staff)).catch(() => setStaff([]));
  }, [order]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await orderService.resolveReturn(order.id, true, undefined, assignee);
      toast.success(res.message);
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to approve return');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={Boolean(order)} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Approve return: {order?.order_number}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" mb={1}>
          Reason: {order?.return_request?.reason}
        </Typography>
        <Typography variant="body2" color="text.secondary" mb={1}>
          The delivery person collects the item from the customer. Stock is restored and the payment refunded once the
          pickup is confirmed with the customer's OTP.
        </Typography>
        {staff.length === 0 && (
          <Typography variant="body2" color="error" mb={1}>
            No delivery staff yet. Add a user with the Delivery role in Manage Users.
          </Typography>
        )}
        <TextField select fullWidth margin="dense" label="Pickup by" value={assignee} onChange={(e) => setAssignee(e.target.value)}>
          {staff.map((s) => (
            <MenuItem key={s.id} value={s.id}>
              {s.name}
              {s.phone ? ` - ${s.phone}` : ''}
            </MenuItem>
          ))}
        </TextField>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button variant="contained" disableElevation onClick={handleSave} disabled={!assignee || saving}>
          {saving ? 'Saving...' : 'Approve & Assign'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
