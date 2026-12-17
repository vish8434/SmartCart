import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Typography, Button } from '@mui/material';
import { toast } from 'react-toastify';
import RatingBadge from './RatingBadge';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import { getDiscount } from '../utils/pricing';

export default function ProductCard({ product }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const discount = getDiscount(product);

  const handleAddToCart = async (e) => {
    e.stopPropagation();
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      await addToCart(product.id, 1);
      toast.success(`${product.name} added to cart`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add to cart');
    }
  };

  return (
    <Box
      onClick={() => navigate(`/products/${product.id}`)}
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        cursor: 'pointer',
        bgcolor: '#fff',
        p: 2,
        borderRadius: 5,
        border: '1px solid #e2e8f0',
        transition: 'transform .2s, box-shadow .2s',
        '&:hover': { transform: 'translateY(-4px)', boxShadow: '0 12px 28px rgba(15,23,42,0.12)' },
        '&:hover .pc-name': { color: '#0d9488' },
      }}
    >
      <Box
        component="img"
        src={product.image || '/uploads/products/placeholder.png'}
        alt={product.name}
        sx={{ width: '100%', height: 180, objectFit: 'contain', mb: 1.5, bgcolor: '#f1f5f9', borderRadius: 4, p: 1 }}
      />
      <Typography variant="caption" color="text.secondary" noWrap>
        {product.category_name || 'Uncategorized'}
      </Typography>
      <Typography className="pc-name" variant="body1" fontWeight={500} noWrap>
        {product.name}
      </Typography>
      <Box display="flex" alignItems="center" gap={1} my={0.5} minHeight={22}>
        {product.rating_count > 0 ? (
          <>
            <RatingBadge rating={product.rating} />
            <Typography variant="caption" color="text.secondary">
              ({product.rating_count.toLocaleString('en-IN')})
            </Typography>
          </>
        ) : (
          <Typography variant="caption" color="text.secondary">
            No ratings yet
          </Typography>
        )}
      </Box>
      <Box display="flex" alignItems="baseline" gap={1} flexWrap="wrap">
        <Typography variant="h6" fontWeight={700}>
          ₹{Number(product.price).toLocaleString('en-IN')}
        </Typography>
        {discount > 0 && (
          <>
            <Typography variant="body2" color="text.secondary" sx={{ textDecoration: 'line-through' }}>
              ₹{Number(product.mrp).toLocaleString('en-IN')}
            </Typography>
            <Typography variant="body2" fontWeight={600} sx={{ color: '#0d9488' }}>
              {discount}% off
            </Typography>
          </>
        )}
      </Box>
      <Box flexGrow={1} />
      {product.stock <= 0 ? (
        <Typography variant="body2" color="error" fontWeight={600} mt={1}>
          Out of Stock
        </Typography>
      ) : (
        <>
          {product.stock <= 5 && (
            <Typography variant="caption" color="error" mt={0.5}>
              Only {product.stock} left
            </Typography>
          )}
          <Button
            size="small"
            variant="contained"
            disableElevation
            sx={{
              mt: 1,
              alignSelf: 'center',
              px: 3,
              py: 0.6,
              fontSize: 14,
              fontWeight: 600,
              textTransform: 'none',
              bgcolor: '#0d9488',
              borderRadius: 3,
              '&:hover': { bgcolor: '#0f766e' },
            }}
            onClick={handleAddToCart}
          >
            Add to Cart
          </Button>
        </>
      )}
    </Box>
  );
}
