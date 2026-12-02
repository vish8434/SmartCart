import React, { useEffect, useState } from 'react';
import { Box, Typography, IconButton, Tooltip } from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import DeleteIcon from '@mui/icons-material/Delete';
import { toast } from 'react-toastify';
import Loader from '../../components/Loader';
import { adminService } from '../../services/adminService';
import { productService } from '../../services/productService';

export default function ManageReviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadReviews = () => {
    setLoading(true);
    adminService
      .getReviews()
      .then((res) => setReviews(res.reviews))
      .finally(() => setLoading(false));
  };

  useEffect(loadReviews, []);

  const handleDelete = async (review) => {
    if (!window.confirm('Delete this review?')) return;
    try {
      await productService.deleteReview(review.product_id, review.id);
      toast.success('Review deleted');
      loadReviews();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete review');
    }
  };

  const columns = [
    { field: 'product_name', headerName: 'Product', width: 200 },
    { field: 'user_name', headerName: 'Customer', width: 160 },
    {
      field: 'rating',
      headerName: 'Rating',
      width: 100,
      type: 'number',
      renderCell: (params) => `${params.value} ★`,
    },
    { field: 'comment', headerName: 'Comment', flex: 1, minWidth: 240, valueFormatter: (value) => value || '—' },
    {
      field: 'updated_at',
      headerName: 'Date',
      width: 120,
      valueFormatter: (value) => new Date(value).toLocaleDateString('en-IN'),
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 90,
      sortable: false,
      renderCell: (params) => (
        <Tooltip title="Delete">
          <IconButton size="small" color="error" onClick={() => handleDelete(params.row)}>
            <DeleteIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      ),
    },
  ];

  if (loading) return <Loader />;

  return (
    <Box>
      <Typography variant="h5" fontWeight={700} mb={3}>
        Customer Reviews
      </Typography>
      <Box sx={{ height: 560, bgcolor: 'background.paper' }}>
        <DataGrid
          rows={reviews}
          columns={columns}
          pageSizeOptions={[10, 25, 50]}
          initialState={{ pagination: { paginationModel: { pageSize: 10 } } }}
        />
      </Box>
    </Box>
  );
}
