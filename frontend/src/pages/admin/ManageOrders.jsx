import React, { useEffect, useState } from 'react';
import { Box, Typography, Chip, MenuItem, Select, Link } from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import { toast } from 'react-toastify';
import Loader from '../../components/Loader';
import OrderDetailsDialog from '../../components/OrderDetailsDialog';
import { orderService } from '../../services/orderService';

const statusColors = {
  pending: 'warning',
  paid: 'info',
  shipped: 'primary',
  completed: 'success',
  cancelled: 'error',
};

const STATUS_OPTIONS = ['pending', 'paid', 'shipped', 'completed', 'cancelled'];

export default function ManageOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [detailsId, setDetailsId] = useState(null);

  const loadOrders = () => {
    setLoading(true);
    orderService
      .getAllOrders({ limit: 100 })
      .then((res) => setOrders(res.orders))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleStatusChange = async (id, status) => {
    try {
      await orderService.updateOrderStatus(id, status);
      toast.success('Order status updated');
      loadOrders();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  const columns = [
    { field: 'order_number', headerName: 'Order Number', width: 180, renderCell: (params) => (
        <Link component="button" underline="hover" onClick={() => setDetailsId(params.row.id)}>
          {params.value}
        </Link>
      ),
    },
    { field: 'customer_name', headerName: 'Customer', flex: 1 },
    { field: 'customer_email', headerName: 'Email', flex: 1 },
    {
      field: 'grand_total',
      headerName: 'Grand Total (₹)',
      width: 140,
      valueFormatter: (value) => Number(value).toFixed(2),
    },
    {
      field: 'profit',
      headerName: 'Profit (₹)',
      width: 120,
      type: 'number',
      renderCell: (params) =>
        params.value === null || params.value === undefined ? (
          <span style={{ color: '#94a3b8' }}>—</span>
        ) : (
          <span style={{ color: params.value > 0 ? '#0f766e' : '#64748b', fontWeight: 600 }}>
            {Number(params.value).toFixed(2)}
          </span>
        ),
    },
    {
      field: 'status',
      headerName: 'Status',
      width: 180,
      renderCell: (params) => (
        <Select
          size="small"
          value={params.value}
          onChange={(e) => handleStatusChange(params.row.id, e.target.value)}
        >
          {STATUS_OPTIONS.map((s) => (
            <MenuItem key={s} value={s}>
              <Chip label={s} color={statusColors[s]} size="small" />
            </MenuItem>
          ))}
        </Select>
      ),
    },
    {
      field: 'created_at',
      headerName: 'Date',
      width: 180,
      valueFormatter: (value) => new Date(value).toLocaleString('en-IN'),
    },
  ];

  if (loading) return <Loader />;

  return (
    <Box>
      <Typography variant="h5" fontWeight={700} mb={3}>
        Manage Orders
      </Typography>
      <Box sx={{ height: 560, bgcolor: 'background.paper' }}>
        <DataGrid
          rows={orders}
          columns={columns}
          pageSizeOptions={[10, 25, 50]}
          initialState={{ pagination: { paginationModel: { pageSize: 10 } } }}
        />
      </Box>
      <OrderDetailsDialog orderId={detailsId} onClose={() => setDetailsId(null)} />
    </Box>
  );
}
