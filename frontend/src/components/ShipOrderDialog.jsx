import React, { useEffect, useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Autocomplete,
  TextField,
  MenuItem,
  Typography,
  Box,
} from '@mui/material';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import { toast } from 'react-toastify';
import { orderService } from '../services/orderService';
import { adminService } from '../services/adminService';

export const COURIERS = ['Delhivery', 'Blue Dart', 'DTDC', 'India Post', 'Ecom Express', 'Xpressbees', 'Shadowfax', 'Own delivery'];

// Collects courier + tracking number and marks the order as shipped.
export default function ShipOrderDialog({ order, onClose, onShipped }) {
  const [courier, setCourier] = useState('');
  const [tracking, setTracking] = useState('');
  const [assignee, setAssignee] = useState('');
  const [staff, setStaff] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (order) {
      setCourier('');
      setTracking('');
      setAssignee('');
      adminService.getDeliveryStaff().then((res) => setStaff(res.staff)).catch(() => setStaff([]));
    }
  }, [order]);

  const canSave = courier.trim() && tracking.trim();

  const handleShip = async () => {
    setSaving(true);
    try {
      await orderService.updateOrderStatus(order.id, 'shipped', {
        courier_name: courier,
        tracking_number: tracking,
        assigned_to: assignee || undefined,
      });
      toast.success(`Order ${order.order_number} marked as shipped`);
      onShipped();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to ship order');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={Boolean(order)} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Ship order {order?.order_number}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" mb={2}>
          Hand the parcel to the courier, then enter their details. The customer will see them on their order.
          {order?.shipping_address && (
            <Box component="span" display="block" mt={1}>
              Deliver to: <b>{order.shipping_address.full_name}</b>, {order.shipping_address.city}, {order.shipping_address.state} -{' '}
              {order.shipping_address.pincode}
            </Box>
          )}
        </Typography>
        <Autocomplete
          freeSolo
          options={COURIERS}
          inputValue={courier}
          onInputChange={(e, v) => setCourier(v)}
          renderInput={(params) => <TextField {...params} label="Courier / delivery partner" margin="dense" required />}
        />
        <TextField
          fullWidth
          margin="dense"
          label="Tracking number (AWB)"
          value={tracking}
          onChange={(e) => setTracking(e.target.value)}
          required
        />
        <TextField
          select
          fullWidth
          margin="dense"
          label="Assign delivery person"
          value={assignee}
          onChange={(e) => setAssignee(e.target.value)}
          helperText={
            staff.length
              ? 'They will see this order on their Deliveries page and confirm it with the customer\u2019s OTP.'
              : 'No delivery staff yet. Add one in Manage Users with the Delivery role, or leave this empty and mark delivery yourself.'
          }
        >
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
        <Button
          variant="contained"
          disableElevation
          startIcon={<LocalShippingIcon />}
          onClick={handleShip}
          disabled={!canSave || saving}
        >
          {saving ? 'Saving...' : 'Mark as Shipped'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
