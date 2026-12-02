import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Paper,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  Chip,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Link,
} from '@mui/material';
import { toast } from 'react-toastify';
import Loader from '../../components/Loader';
import OrderDetailsDialog from '../../components/OrderDetailsDialog';
import { orderService } from '../../services/orderService';

const CANCELLABLE = ['pending', 'paid'];

const statusColors = {
  pending: 'warning',
  paid: 'info',
  shipped: 'primary',
  completed: 'success',
  cancelled: 'error',
};

export default function OrderHistory() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [reason, setReason] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [detailsId, setDetailsId] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    orderService
      .getHistory()
      .then((res) => setOrders(res.orders))
      .finally(() => setLoading(false));
  }, []);

  const handleCancel = async () => {
    setCancelling(true);
    try {
      const res = await orderService.cancelOrder(cancelTarget.id, reason);
      setOrders((prev) => prev.map((o) => (o.id === res.order.id ? { ...o, status: res.order.status } : o)));
      toast.success('Order cancelled');
      setCancelTarget(null);
      setReason('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel order');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <Loader />;

  return (
    <Box>
      <Typography variant="h5" fontWeight={700} mb={3}>
        My Order History
      </Typography>

      {orders.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography color="text.secondary">You have not placed any orders yet.</Typography>
        </Paper>
      ) : (
        <Paper>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Order Number</TableCell>
                <TableCell>Date</TableCell>
                <TableCell align="right">Grand Total</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {orders.map((order) => (
                <TableRow key={order.id} hover>
                  <TableCell>
                    <Link component="button" underline="hover" onClick={() => setDetailsId(order.id)}>
                      {order.order_number}
                    </Link>
                  </TableCell>
                  <TableCell>{new Date(order.created_at).toLocaleString('en-IN')}</TableCell>
                  <TableCell align="right">₹{Number(order.grand_total).toFixed(2)}</TableCell>
                  <TableCell>
                    <Chip label={order.status} color={statusColors[order.status] || 'default'} size="small" />
                  </TableCell>
                  <TableCell align="right">
                    <Button size="small" onClick={() => navigate(`/orders/${order.id}/invoice`)}>
                      Invoice
                    </Button>
                    {CANCELLABLE.includes(order.status) && (
                      <Button size="small" color="error" onClick={() => setCancelTarget(order)}>
                        Cancel
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>
      )}

      <Dialog open={Boolean(cancelTarget)} onClose={() => setCancelTarget(null)} fullWidth maxWidth="xs">
        <DialogTitle>Cancel order {cancelTarget?.order_number}?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" mb={2}>
            Items go back to stock{cancelTarget?.status === 'paid' ? ' and your payment will be refunded' : ''}.
            This cannot be undone.
          </Typography>
          <TextField
            fullWidth
            multiline
            minRows={2}
            label="Reason (optional)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            inputProps={{ maxLength: 255 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCancelTarget(null)} disabled={cancelling}>
            Keep Order
          </Button>
          <Button color="error" variant="contained" disableElevation onClick={handleCancel} disabled={cancelling}>
            {cancelling ? 'Cancelling...' : 'Cancel Order'}
          </Button>
        </DialogActions>
      </Dialog>
      <OrderDetailsDialog orderId={detailsId} onClose={() => setDetailsId(null)} />
    </Box>
  );
}
