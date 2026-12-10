import React, { useEffect, useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  Tabs,
  Tab,
  Chip,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Alert,
} from '@mui/material';
import PhoneIcon from '@mui/icons-material/Phone';
import PlaceIcon from '@mui/icons-material/Place';
import RefreshIcon from '@mui/icons-material/Refresh';
import TaskAltIcon from '@mui/icons-material/TaskAlt';
import { toast } from 'react-toastify';
import Loader from '../../components/Loader';
import { deliveryService } from '../../services/deliveryService';

const addressLine = (a) =>
  a ? [a.line1, a.line2, a.landmark && `Landmark: ${a.landmark}`, `${a.city}, ${a.state} - ${a.pincode}`].filter(Boolean).join(', ') : 'No address saved';

const mapsUrl = (a) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    a ? `${a.line1}, ${a.line2 || ''} ${a.city}, ${a.state} ${a.pincode}` : ''
  )}`;

function DeliveryCard({ order, onDeliver }) {
  const done = order.status === 'completed';
  return (
    <Paper sx={{ p: 2.5, mb: 2 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" gap={1} flexWrap="wrap">
        <Typography fontWeight={700}>{order.order_number}</Typography>
        <Chip size="small" color={done ? 'success' : 'primary'} label={done ? 'Delivered' : 'Out for delivery'} />
      </Box>

      <Typography fontWeight={700} mt={1.5}>
        {order.customer_name}
      </Typography>
      <Typography variant="body2" color="text.secondary" mt={0.5}>
        {addressLine(order.address)}
      </Typography>
      {order.address?.type && <Chip size="small" label={order.address.type} variant="outlined" sx={{ mt: 1 }} />}

      <Typography variant="body2" mt={1.5}>
        <b>Parcel:</b> {order.items.map((i) => `${i.product_name} × ${i.quantity}`).join(', ')}
      </Typography>
      <Typography variant="body2" color="text.secondary" mt={0.5}>
        {order.courier_name ? `${order.courier_name} · ${order.tracking_number} · ` : ''}
        Order value ₹{Number(order.grand_total).toFixed(2)}
        {order.payment_method ? ` · Paid by ${order.payment_method}` : ''}
      </Typography>

      {done ? (
        <Typography variant="caption" color="success.main" display="block" mt={1}>
          Delivered on {new Date(order.delivered_at).toLocaleString('en-IN')}
        </Typography>
      ) : (
        <Box display="flex" gap={1} mt={2} flexWrap="wrap">
          {order.customer_phone && (
            <Button variant="outlined" startIcon={<PhoneIcon />} href={`tel:${order.customer_phone}`}>
              Call {order.customer_phone}
            </Button>
          )}
          <Button variant="outlined" startIcon={<PlaceIcon />} href={mapsUrl(order.address)} target="_blank" rel="noreferrer">
            Open in Maps
          </Button>
          <Button variant="contained" disableElevation startIcon={<TaskAltIcon />} onClick={() => onDeliver(order)}>
            Delivered
          </Button>
        </Box>
      )}
    </Paper>
  );
}

export default function Deliveries() {
  const [data, setData] = useState({ toDeliver: [], delivered: [] });
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(0);
  const [target, setTarget] = useState(null);
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    deliveryService
      .getOrders()
      .then(setData)
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const openDialog = (order) => {
    setTarget(order);
    setOtp('');
    setError('');
  };

  const handleConfirm = async () => {
    setSaving(true);
    setError('');
    try {
      await deliveryService.deliver(target.id, otp);
      toast.success(`${target.order_number} delivered`);
      setTarget(null);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not confirm delivery');
    } finally {
      setSaving(false);
    }
  };

  const list = tab === 0 ? data.toDeliver : data.delivered;

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h5" fontWeight={700}>
          My Deliveries
        </Typography>
        <Button startIcon={<RefreshIcon />} onClick={load} disabled={loading}>
          Refresh
        </Button>
      </Box>

      <Paper sx={{ mb: 2 }}>
        <Tabs value={tab} onChange={(e, v) => setTab(v)} variant="fullWidth">
          <Tab label={`To deliver (${data.toDeliver.length})`} />
          <Tab label={`Delivered (${data.delivered.length})`} />
        </Tabs>
      </Paper>

      {loading && !list.length ? (
        <Loader height="20vh" />
      ) : list.length === 0 ? (
        <Alert severity="info">
          {tab === 0 ? 'No deliveries assigned to you right now.' : 'You have not delivered any orders yet.'}
        </Alert>
      ) : (
        list.map((o) => <DeliveryCard key={o.id} order={o} onDeliver={openDialog} />)
      )}

      <Dialog open={Boolean(target)} onClose={() => setTarget(null)} fullWidth maxWidth="xs">
        <DialogTitle>Confirm delivery</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" mb={2}>
            Hand over {target?.order_number} to {target?.customer_name}, then ask them for the 4-digit delivery OTP shown on their
            order page.
          </Typography>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          <TextField
            autoFocus
            fullWidth
            label="Customer's delivery OTP"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 4))}
            inputProps={{ inputMode: 'numeric', maxLength: 4, style: { letterSpacing: 8, fontSize: 24, textAlign: 'center' } }}
            onKeyDown={(e) => e.key === 'Enter' && otp.length === 4 && handleConfirm()}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setTarget(null)} disabled={saving}>
            Cancel
          </Button>
          <Button variant="contained" disableElevation onClick={handleConfirm} disabled={otp.length !== 4 || saving}>
            {saving ? 'Checking...' : 'Confirm Delivery'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
