import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Chip,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Link,
  Alert,
} from '@mui/material';
import { toast } from 'react-toastify';
import AccountLayout from '../../components/AccountLayout';
import Loader from '../../components/Loader';
import OrderDetailsDialog from '../../components/OrderDetailsDialog';
import DeliveryOtpNotice from '../../components/DeliveryOtpNotice';
import { orderService } from '../../services/orderService';

const CANCELLABLE = ['pending', 'paid'];
const RETURN_WINDOW_DAYS = 7;

const canReturn = (o) =>
  o.status === 'completed' &&
  !o.return_request &&
  Date.now() - new Date(o.delivered_at || o.updated_at).getTime() <= RETURN_WINDOW_DAYS * 24 * 60 * 60 * 1000;

const returnLabel = {
  requested: 'Return requested - waiting for approval',
  approved: 'Return approved - our delivery person will collect the item',
  picked_up: 'Return picked up - payment refunded',
  rejected: 'Return rejected',
};

const statusColors = {
  pending: 'warning',
  paid: 'info',
  shipped: 'primary',
  completed: 'success',
  cancelled: 'error',
  returned: 'default',
};

// "Coca Cola 750ml × 2, Sugar 1kg × 1, +1 more"
function itemSummary(items = []) {
  const shown = items.slice(0, 3).map((i) => `${i.product_name} × ${i.quantity}`);
  const more = items.length - shown.length;
  return more > 0 ? `${shown.join(', ')}, +${more} more` : shown.join(', ');
}

export default function OrderHistory() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [reason, setReason] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [detailsId, setDetailsId] = useState(null);
  const [returnTarget, setReturnTarget] = useState(null);
  const [returnReason, setReturnReason] = useState('');
  const [returning, setReturning] = useState(false);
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

  const handleReturn = async () => {
    if (!returnReason.trim()) {
      toast.error('Please enter a reason for the return');
      return;
    }
    setReturning(true);
    try {
      const res = await orderService.requestReturn(returnTarget.id, returnReason);
      setOrders((prev) => prev.map((o) => (o.id === res.order.id ? { ...o, return_request: res.order.return_request } : o)));
      toast.success('Return requested. We will review it shortly.');
      setReturnTarget(null);
      setReturnReason('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to request return');
    } finally {
      setReturning(false);
    }
  };

  return (
    <AccountLayout>
      <Typography variant="h6" fontWeight={700} mb={2}>
        My Orders
      </Typography>

      {loading ? (
        <Loader height="20vh" />
      ) : orders.length === 0 ? (
        <>
          <Alert severity="info" sx={{ mb: 2 }}>
            You have not placed any orders yet.
          </Alert>
          <Button variant="contained" disableElevation onClick={() => navigate('/products')}>
            Start Shopping
          </Button>
        </>
      ) : (
        orders.map((order) => (
          <Box key={order.id} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, p: 2, mb: 1.5 }}>
            <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
              <Chip label={order.status.toUpperCase()} color={statusColors[order.status] || 'default'} size="small" />
              <Typography variant="caption" color="text.secondary">
                {new Date(order.created_at).toLocaleString('en-IN')}
              </Typography>
            </Box>

            <Box display="flex" justifyContent="space-between" alignItems="baseline" gap={2} mt={1} flexWrap="wrap">
              <Typography fontWeight={700}>
                <Link component="button" underline="hover" onClick={() => setDetailsId(order.id)} sx={{ fontWeight: 700 }}>
                  {order.order_number}
                </Link>
              </Typography>
              <Typography fontWeight={700}>₹{Number(order.grand_total).toFixed(2)}</Typography>
            </Box>

            {order.items?.length > 0 && (
              <Typography variant="body2" color="text.secondary" mt={0.5}>
                {itemSummary(order.items)}
              </Typography>
            )}

            {order.status === 'shipped' && order.courier_name && (
              <Typography variant="body2" mt={0.5} sx={{ color: 'primary.main', fontWeight: 600 }}>
                Shipped via {order.courier_name} · Tracking no. {order.tracking_number}
              </Typography>
            )}
            {order.status === 'shipped' && <DeliveryOtpNotice otp={order.delivery_otp} />}
            {order.status === 'completed' && order.delivered_at && (
              <Typography variant="body2" mt={0.5} sx={{ color: 'success.main', fontWeight: 600 }}>
                Delivered on {new Date(order.delivered_at).toLocaleDateString('en-IN')}
              </Typography>
            )}
            {order.return_request && (
              <Typography
                variant="body2"
                mt={0.5}
                sx={{ fontWeight: 600, color: order.return_request.status === 'rejected' ? 'error.main' : 'warning.main' }}
              >
                {returnLabel[order.return_request.status]}
                {order.return_request.status === 'rejected' && order.return_request.admin_note
                  ? ` - ${order.return_request.admin_note}`
                  : ''}
              </Typography>
            )}
            {order.return_request?.status === 'approved' && (
              <DeliveryOtpNotice
                otp={order.return_request.pickup_otp}
                label="Return pickup OTP"
                hint="Share this code only with the delivery person when you hand over the item."
              />
            )}

            <Box mt={1}>
              <Button size="small" onClick={() => setDetailsId(order.id)}>
                Details
              </Button>
              <Button size="small" onClick={() => navigate(`/orders/${order.id}/invoice`)}>
                Invoice
              </Button>
              {CANCELLABLE.includes(order.status) && (
                <Button size="small" color="error" onClick={() => setCancelTarget(order)}>
                  Cancel
                </Button>
              )}
              {canReturn(order) && (
                <Button size="small" color="warning" onClick={() => setReturnTarget(order)}>
                  Return
                </Button>
              )}
            </Box>
          </Box>
        ))
      )}

      <Dialog open={Boolean(returnTarget)} onClose={() => setReturnTarget(null)} fullWidth maxWidth="xs">
        <DialogTitle>Return order {returnTarget?.order_number}?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" mb={2}>
            Returns are accepted within {RETURN_WINDOW_DAYS} days of delivery. Once approved, your payment is refunded.
          </Typography>
          <TextField
            fullWidth
            multiline
            minRows={2}
            required
            label="Reason for return"
            value={returnReason}
            onChange={(e) => setReturnReason(e.target.value)}
            inputProps={{ maxLength: 255 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setReturnTarget(null)} disabled={returning}>
            Close
          </Button>
          <Button color="warning" variant="contained" disableElevation onClick={handleReturn} disabled={returning}>
            {returning ? 'Submitting...' : 'Request Return'}
          </Button>
        </DialogActions>
      </Dialog>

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
    </AccountLayout>
  );
}
