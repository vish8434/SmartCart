import React, { useEffect, useState } from 'react';
import { Box, Typography, Chip, Link, Button, ToggleButtonGroup, ToggleButton } from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import TaskAltIcon from '@mui/icons-material/TaskAlt';
import { toast } from 'react-toastify';
import Loader from '../../components/Loader';
import OrderDetailsDialog from '../../components/OrderDetailsDialog';
import ShipOrderDialog from '../../components/ShipOrderDialog';
import AssignDeliveryDialog from '../../components/AssignDeliveryDialog';
import ReturnPickupDialog from '../../components/ReturnPickupDialog';
import { orderService } from '../../services/orderService';

const statusColors = {
  pending: 'warning',
  paid: 'info',
  shipped: 'primary',
  completed: 'success',
  cancelled: 'error',
  returned: 'default',
};

const FILTERS = ['all', 'pending', 'paid', 'shipped', 'completed', 'returned', 'cancelled'];

export default function ManageOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [detailsId, setDetailsId] = useState(null);
  const [shipTarget, setShipTarget] = useState(null);
  const [assignTarget, setAssignTarget] = useState(null);
  const [returnTarget, setReturnTarget] = useState(null);
  const [filter, setFilter] = useState('all');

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

  const changeStatus = async (order, status, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    try {
      await orderService.updateOrderStatus(order.id, status);
      toast.success(`Order ${order.order_number} is now ${status}`);
      loadOrders();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  const resolveReturn = async (order, approve) => {
    if (approve) {
      setReturnTarget(order);
      return;
    }
    const note = window.prompt(`Reason for rejecting the return of ${order.order_number} (shown to the customer):`);
    if (note === null) return;
    try {
      await orderService.resolveReturn(order.id, false, note);
      toast.success('Return rejected');
      loadOrders();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to resolve return');
    }
  };

  // Each status offers only its valid next step, so orders can't skip stages.
  const renderActions = ({ row }) => {
    if (row.status === 'completed' && row.return_request) {
      if (row.return_request.status === 'requested') {
        return (
          <>
            <Button size="small" color="success" onClick={() => resolveReturn(row, true)}>
              Approve Return
            </Button>
            <Button size="small" color="error" onClick={() => resolveReturn(row, false)}>
              Reject
            </Button>
          </>
        );
      }
      if (row.return_request.status === 'approved') {
        return (
          <Typography variant="caption" color="text.secondary">
            Pickup by {row.return_request.pickup_assigned_name || 'delivery staff'}
          </Typography>
        );
      }
      return <Typography variant="caption" color="text.secondary">Return {row.return_request.status}</Typography>;
    }
    switch (row.status) {
      case 'pending':
        return (
          <Button size="small" onClick={() => changeStatus(row, 'paid', `Mark ${row.order_number} as paid?`)}>
            Mark Paid
          </Button>
        );
      case 'paid':
        return (
          <>
            <Button size="small" startIcon={<LocalShippingIcon />} onClick={() => setShipTarget(row)}>
              Ship
            </Button>
            <Button
              size="small"
              color="error"
              onClick={() => changeStatus(row, 'cancelled', `Cancel ${row.order_number}? Stock will be restored and the payment refunded.`)}
            >
              Cancel
            </Button>
          </>
        );
      case 'shipped':
        return (
          <>
            <Button size="small" onClick={() => setAssignTarget(row)}>
              {row.assigned_name ? 'Reassign' : 'Assign'}
            </Button>
            <Button
              size="small"
              color="success"
              startIcon={<TaskAltIcon />}
              onClick={() => changeStatus(row, 'completed', `Confirm ${row.order_number} was delivered to the customer? (Delivery staff normally confirm this with the customer's OTP.)`)}
            >
              Delivered
            </Button>
          </>
        );
      default:
        return <Typography variant="caption" color="text.secondary">—</Typography>;
    }
  };

  const columns = [
    {
      field: 'order_number',
      headerName: 'Order Number',
      width: 180,
      renderCell: (params) => (
        <Link component="button" underline="hover" onClick={() => setDetailsId(params.row.id)}>
          {params.value}
        </Link>
      ),
    },
    { field: 'customer_name', headerName: 'Customer', flex: 1, minWidth: 130 },
    {
      field: 'grand_total',
      headerName: 'Grand Total (₹)',
      width: 130,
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
      width: 120,
      renderCell: (params) => <Chip label={params.value} color={statusColors[params.value]} size="small" />,
    },
    {
      field: 'courier_name',
      headerName: 'Courier / Tracking',
      width: 200,
      sortable: false,
      valueGetter: (value, row) => (row.courier_name ? `${row.courier_name} · ${row.tracking_number}` : ''),
      renderCell: (params) => params.value || <span style={{ color: '#94a3b8' }}>—</span>,
    },
    {
      field: 'assigned_name',
      headerName: 'Delivery by',
      width: 150,
      valueGetter: (value) => value || '',
      renderCell: (params) => params.value || <span style={{ color: '#94a3b8' }}>—</span>,
    },
    {
      field: 'created_at',
      headerName: 'Date',
      width: 170,
      valueFormatter: (value) => new Date(value).toLocaleString('en-IN'),
    },
    { field: 'actions', headerName: 'Next step', width: 260, sortable: false, renderCell: renderActions },
  ];

  if (loading && !orders.length) return <Loader />;

  const counts = FILTERS.reduce((acc, f) => ({ ...acc, [f]: f === 'all' ? orders.length : orders.filter((o) => o.status === f).length }), {});
  const visible = filter === 'all' ? orders : orders.filter((o) => o.status === filter);

  return (
    <Box>
      <Typography variant="h5" fontWeight={700} mb={1}>
        Manage Orders
      </Typography>
      <Typography variant="body2" color="text.secondary" mb={2}>
        Flow: Paid → Ship (courier + tracking number) → Mark Delivered. Orders can only be cancelled before they ship.
      </Typography>

      <ToggleButtonGroup
        exclusive
        size="small"
        color="primary"
        value={filter}
        onChange={(e, v) => v && setFilter(v)}
        sx={{ mb: 2, flexWrap: 'wrap' }}
      >
        {FILTERS.map((f) => (
          <ToggleButton key={f} value={f} sx={{ textTransform: 'capitalize', px: 2 }}>
            {f} ({counts[f]})
          </ToggleButton>
        ))}
      </ToggleButtonGroup>

      <Box sx={{ height: 560, bgcolor: 'background.paper' }}>
        <DataGrid
          rows={visible}
          columns={columns}
          pageSizeOptions={[10, 25, 50]}
          initialState={{ pagination: { paginationModel: { pageSize: 10 } } }}
          loading={loading}
        />
      </Box>

      <OrderDetailsDialog orderId={detailsId} onClose={() => setDetailsId(null)} />
      <AssignDeliveryDialog
        order={assignTarget}
        onClose={() => setAssignTarget(null)}
        onSaved={() => {
          setAssignTarget(null);
          loadOrders();
        }}
      />
      <ReturnPickupDialog
        order={returnTarget}
        onClose={() => setReturnTarget(null)}
        onSaved={() => {
          setReturnTarget(null);
          loadOrders();
        }}
      />
      <ShipOrderDialog
        order={shipTarget}
        onClose={() => setShipTarget(null)}
        onShipped={() => {
          setShipTarget(null);
          loadOrders();
        }}
      />
    </Box>
  );
}
