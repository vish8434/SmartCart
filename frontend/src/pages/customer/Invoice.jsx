import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Box, Typography, Paper, Button, Divider, Table, TableHead, TableBody, TableRow, TableCell } from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import Loader from '../../components/Loader';
import { orderService } from '../../services/orderService';
import api from '../../services/api';

export default function Invoice() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    orderService
      .getOrderById(id)
      .then((res) => setOrder(res.order))
      .finally(() => setLoading(false));
  }, [id]);

  const handleDownload = async () => {
    const response = await api.get(`/orders/${id}/invoice`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `invoice-${order.order_number}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  if (loading) return <Loader />;
  if (!order) return <Typography>Order not found.</Typography>;

  return (
    <Box display="flex" justifyContent="center">
      <Paper sx={{ p: 4, width: '100%', maxWidth: 700 }}>
        <Box display="flex" alignItems="center" gap={1} mb={2} color="success.main">
          <CheckCircleIcon fontSize="large" />
          <Typography variant="h5" fontWeight={700}>
            Order Placed Successfully
          </Typography>
        </Box>

        <Typography color="text.secondary">Order Number: {order.order_number}</Typography>
        <Typography color="text.secondary" mb={2}>
          Date: {new Date(order.created_at).toLocaleString('en-IN')}
        </Typography>

        <Divider sx={{ my: 2 }} />

        <Table size="small">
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
                <TableCell align="right">₹{Number(item.price).toFixed(2)}</TableCell>
                <TableCell align="right">₹{Number(item.subtotal).toFixed(2)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        <Divider sx={{ my: 2 }} />

        <Box display="flex" justifyContent="space-between">
          <Typography>Subtotal</Typography>
          <Typography>₹{Number(order.total_amount).toFixed(2)}</Typography>
        </Box>
        <Box display="flex" justifyContent="space-between">
          <Typography>GST</Typography>
          <Typography>₹{Number(order.gst_amount).toFixed(2)}</Typography>
        </Box>
        <Box display="flex" justifyContent="space-between" mt={1}>
          <Typography variant="h6">Grand Total</Typography>
          <Typography variant="h6" color="primary.main">
            ₹{Number(order.grand_total).toFixed(2)}
          </Typography>
        </Box>

        <Box display="flex" gap={2} mt={4}>
          <Button variant="contained" startIcon={<DownloadIcon />} onClick={handleDownload}>
            Download PDF Invoice
          </Button>
          <Button variant="outlined" onClick={() => navigate('/orders')}>
            View Order History
          </Button>
        </Box>
      </Paper>
    </Box>
  );
}
