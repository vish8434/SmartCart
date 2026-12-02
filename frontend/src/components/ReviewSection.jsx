import React, { useEffect, useState } from 'react';
import { Box, Typography, Button, Paper, Rating, TextField, Divider, IconButton, Avatar, LinearProgress } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import { toast } from 'react-toastify';
import { productService } from '../services/productService';
import { useAuth } from '../hooks/useAuth';
import RatingBadge from './RatingBadge';

export default function ReviewSection({ productId, onChanged }) {
  const { user } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [form, setForm] = useState({ rating: 0, comment: '' });
  const [submitting, setSubmitting] = useState(false);

  const load = () =>
    productService.getReviews(productId).then((res) => {
      setReviews(res.reviews);
      const mine = user && res.reviews.find((r) => r.user_id === user.id);
      if (mine) setForm({ rating: mine.rating, comment: mine.comment || '' });
    });

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId, user?.id]);

  const myReview = user && reviews.find((r) => r.user_id === user.id);
  const average = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.rating) {
      toast.error('Please select a star rating');
      return;
    }
    setSubmitting(true);
    try {
      await productService.addReview(productId, form);
      toast.success(myReview ? 'Review updated' : 'Thanks for your review!');
      await load();
      onChanged?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save review');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (review) => {
    try {
      await productService.deleteReview(productId, review.id);
      toast.info('Review deleted');
      if (review.user_id === user?.id) setForm({ rating: 0, comment: '' });
      await load();
      onChanged?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete review');
    }
  };

  return (
    <Paper elevation={0} sx={{ mt: 2, p: { xs: 2, md: 3 } }}>
      <Typography variant="h6" mb={2}>
        Ratings & Reviews
      </Typography>

      <Box display="flex" gap={4} flexWrap="wrap" mb={2}>
        <Box minWidth={160}>
          <Typography variant="h3" fontWeight={800}>
            {reviews.length ? average.toFixed(1) : '–'}
          </Typography>
          <Rating value={average} precision={0.1} readOnly />
          <Typography variant="body2" color="text.secondary">
            {reviews.length} review{reviews.length === 1 ? '' : 's'}
          </Typography>
        </Box>
        <Box flex={1} minWidth={220}>
          {[5, 4, 3, 2, 1].map((star) => {
            const count = reviews.filter((r) => r.rating === star).length;
            return (
              <Box key={star} display="flex" alignItems="center" gap={1} mb={0.5}>
                <Typography variant="body2" width={24}>
                  {star}★
                </Typography>
                <LinearProgress
                  variant="determinate"
                  value={reviews.length ? (count / reviews.length) * 100 : 0}
                  sx={{ flex: 1, height: 8, borderRadius: 4 }}
                />
                <Typography variant="body2" width={28} color="text.secondary">
                  {count}
                </Typography>
              </Box>
            );
          })}
        </Box>
      </Box>

      <Divider sx={{ my: 2 }} />

      {user ? (
        <Box component="form" onSubmit={handleSubmit} display="flex" flexDirection="column" gap={1.5} mb={3}>
          <Typography fontWeight={700}>{myReview ? 'Edit your review' : 'Write a review'}</Typography>
          <Rating value={form.rating} onChange={(e, v) => setForm({ ...form, rating: v || 0 })} size="large" />
          <TextField
            multiline
            minRows={2}
            placeholder="Share your experience with this product (optional)"
            value={form.comment}
            onChange={(e) => setForm({ ...form, comment: e.target.value })}
            inputProps={{ maxLength: 1000 }}
          />
          <Box>
            <Button type="submit" variant="contained" disableElevation disabled={submitting}>
              {myReview ? 'Update Review' : 'Submit Review'}
            </Button>
          </Box>
        </Box>
      ) : (
        <Typography color="text.secondary" mb={3}>
          Please log in to write a review.
        </Typography>
      )}

      {reviews.length === 0 ? (
        <Typography color="text.secondary">No reviews yet. Be the first to review this product!</Typography>
      ) : (
        reviews.map((r) => (
          <Box key={r.id} py={2} borderTop="1px solid #e2e8f0" display="flex" gap={2}>
            <Avatar sx={{ bgcolor: '#ccfbf1', color: '#0f766e' }}>{r.user_name?.charAt(0).toUpperCase()}</Avatar>
            <Box flex={1}>
              <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
                <RatingBadge rating={r.rating} />
                <Typography fontWeight={600}>{r.user_name}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {new Date(r.updated_at).toLocaleDateString('en-IN')}
                </Typography>
              </Box>
              {r.comment && (
                <Typography mt={0.5} sx={{ whiteSpace: 'pre-wrap' }}>
                  {r.comment}
                </Typography>
              )}
            </Box>
            {user && (user.id === r.user_id || user.role === 'admin') && (
              <IconButton size="small" color="error" onClick={() => handleDelete(r)} aria-label="Delete review">
                <DeleteIcon fontSize="small" />
              </IconButton>
            )}
          </Box>
        ))
      )}
    </Paper>
  );
}
