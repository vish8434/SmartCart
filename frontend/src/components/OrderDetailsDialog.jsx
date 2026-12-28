import React, { useEffect, useState } from 'react';
import {
  Box,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Chip,
  Divider,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  Alert,
} from '@mui/material';
import Loader from './Loader';
import OrderTimeline from './OrderTimeline';
import DeliveryOtpNotice from './DeliveryOtpNotice';
import { orderService } from '../services/orderService';
import { formatAddress } from '../utils/address';

const statusColors = {
  pending: 'warning',
  paid: 'info',
  shipped: 'primary',
  completed: 'success',
  cancelled: 'error',
  returned: 'default',
};

const money = (value) => `₹${Number(value).toFixed(2)}`;

function Row({ label, value, bold }) {
  return (
    <Box display="flex" justifyContent="space-between" mb={0.5}>
      <Typography fontWeight={bold ? 700 : 400}>{label}</Typography>
      <Typography fontWeight={bold ? 700 : 400}>{value}</Typography>
    </Box>
  );
}

// Shows an order's items, totals, customer and payment info. Pass orderId=null to keep it closed.
export default function OrderDetailsDialog({ orderId, onClose }) {
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!orderId) return undefined;
    let active = true;
    setOrder(null);
    setError('');
    orderService
      .getOrderById(orderId)
      .then((res) => active && setOrder(res.order))
      .catch((err) => active && setError(err.response?.data?.message || 'Failed to load order'));
    return () => {
      active = false;
    };
  }, [orderId]);

  return (
    <Dialog open={Boolean(orderId)} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Order Details</DialogTitle>
      <DialogContent dividers>
        {error && <Alert severity="error">{error}</Alert>}
        {!order && !error && <Loader height="20vh" />}
        {order && (
          <>
            <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
              <Typography variant="h6">{order.order_number}</Typography>
              <Chip label={order.status} color={statusColors[order.status] || 'default'} size="small" />
            </Box>
            <Typography variant="body2" color="text.secondary">
              Placed on {new Date(order.created_at).toLocaleString('en-IN')}
            </Typography>
            <Typography variant="body2" color="text.secondary" mb={1}>
              {order.customer_name} ({order.customer_email})
            </Typography>

            <Box my={1.5} p={1.5} borderRadius={2} bgcolor="action.hover">
              <Typography variant="subtitle2" fontWeight={700}>
                Shipping Address{order.shipping_address ? ` (${order.shipping_address.type})` : ''}
              </Typography>
              {order.shipping_address ? (
                <>
                  <Typography variant="body2" fontWeight={600}>
                    {order.shipping_address.full_name} · {order.shipping_address.phone}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {formatAddress(order.shipping_address)}
                  </Typography>
                </>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  {order.customer_address || 'No address recorded'}
                </Typography>
              )}
            </Box>

            {order.status === 'cancelled' && (
              <Alert severity="error" sx={{ my: 1 }}>
                Cancelled{order.cancelled_at ? ` on ${new Date(order.cancelled_at).toLocaleString('en-IN')}` : ''}
                {order.cancel_reason ? ` — ${order.cancel_reason}` : ''}
              </Alert>
            )}

            {order.return_request && (
              <Alert
                severity={{ requested: 'warning', approved: 'info', picked_up: 'success', rejected: 'error' }[order.return_request.status]}
                sx={{ my: 1 }}
              >
                Return {order.return_request.status.replace('_', ' ')} - {order.return_request.reason}
                {order.return_request.admin_note ? ` (Admin: ${order.return_request.admin_note})` : ''}
              </Alert>
            )}

            <OrderTimeline order={order} />
            {order.status === 'shipped' && <DeliveryOtpNotice otp={order.delivery_otp} />}
            {order.assigned_name && order.status === 'shipped' && (
              <Typography variant="body2" color="text.secondary" mt={1}>
                Delivery person: <b>{order.assigned_name}</b>
                {order.assigned_phone ? ` · ${order.assigned_phone}` : ''}
              </Typography>
            )}

            <Table size="small" sx={{ my: 2 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Product</TableCell>
                  <TableCell align="right">Qty</TableCell>
                  <TableCell align="right">Price</TableCell>
                  <TableCell align="right">Subtotal</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(order.items || []).map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>{item.product_name}</TableCell>
                    <TableCell align="right">{item.quantity}</TableCell>
                    <TableCell align="right">{money(item.price)}</TableCell>
                    <TableCell align="right">{money(item.subtotal)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <Row label="Subtotal" value={money(order.total_amount)} />
            <Row label="GST" value={money(order.gst_amount)} />
            <Divider sx={{ my: 1 }} />
            <Row label="Grand Total" value={money(order.grand_total)} bold />

            {order.profit !== undefined && (
              <Box mt={2} p={1.5} borderRadius={2} bgcolor="rgba(13,148,136,0.08)">
                <Typography variant="subtitle2" fontWeight={700}>
                  Profit (admin only)
                </Typography>
                {order.profit === null ? (
                  <Typography variant="body2" color="text.secondary">
                    Cost price missing for one or more items.
                  </Typography>
                ) : order.status === 'cancelled' ? (
                  <Typography variant="body2" color="text.secondary">
                    No profit: order was cancelled.
                  </Typography>
                ) : (
                  <>
                    <Row label="Purchase cost" value={money(order.cost)} />
                    <Row label="Gross profit (excl. GST)" value={money(order.profit)} bold />
                  </>
                )}
              </Box>
            )}

            {order.payment && (
              <Box mt={2}>
                <Typography variant="subtitle2" fontWeight={700}>
                  Payment
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ textTransform: 'capitalize' }}>
                  {order.payment.payment_method} · {order.payment.payment_status}
                  {order.payment.transaction_id ? ` · ${order.payment.transaction_id}` : ''}
                </Typography>
              </Box>
            )}
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}
