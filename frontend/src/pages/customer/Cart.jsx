import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Typography, Paper, Button, Divider } from '@mui/material';
import { toast } from 'react-toastify';
import CartItem from '../../components/CartItem';
import Loader from '../../components/Loader';
import { useCart } from '../../hooks/useCart';

export default function Cart() {
  const { cart, summary, loading, refreshCart, updateQuantity, removeItem } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    refreshCart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUpdateQuantity = async (productId, quantity) => {
    try {
      await updateQuantity(productId, quantity);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update quantity');
    }
  };

  const handleRemove = async (productId) => {
    try {
      await removeItem(productId);
      toast.info('Item removed from cart');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove item');
    }
  };

  if (loading) return <Loader />;

  return (
    <Box>
      <Typography variant="h5" fontWeight={700} mb={3}>
        Your Cart
      </Typography>

      {cart.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography color="text.secondary" mb={2}>
            Your cart is empty.
          </Typography>
          <Button variant="contained" onClick={() => navigate('/products')}>
            Browse Products
          </Button>
        </Paper>
      ) : (
        <Box display="flex" flexDirection={{ xs: 'column', md: 'row' }} gap={3}>
          <Box flex={2}>
            {cart.map((item) => (
              <CartItem
                key={item.cart_id}
                item={item}
                onUpdateQuantity={handleUpdateQuantity}
                onRemove={handleRemove}
              />
            ))}
          </Box>
          <Box flex={1}>
            <Paper elevation={0} sx={{ position: 'sticky', top: 90 }}>
              <Typography variant="overline" fontWeight={700} color="text.secondary" sx={{ display: 'block', p: 2, pb: 1 }}>
                Price Details
              </Typography>
              <Divider />
              <Box p={2}>
                <Box display="flex" justifyContent="space-between" mb={1.5}>
                  <Typography>Price ({cart.length} item{cart.length > 1 ? 's' : ''})</Typography>
                  <Typography>₹{summary.totalAmount.toFixed(2)}</Typography>
                </Box>
                <Box display="flex" justifyContent="space-between" mb={1.5}>
                  <Typography>GST</Typography>
                  <Typography>₹{summary.gstAmount.toFixed(2)}</Typography>
                </Box>
                <Box display="flex" justifyContent="space-between" mb={1.5}>
                  <Typography>Delivery Charges</Typography>
                  <Typography sx={{ color: '#0d9488' }}>Free</Typography>
                </Box>
                <Divider sx={{ borderStyle: 'dashed', my: 1.5 }} />
                <Box display="flex" justifyContent="space-between">
                  <Typography variant="h6" fontWeight={700}>
                    Total Amount
                  </Typography>
                  <Typography variant="h6" fontWeight={700}>
                    ₹{summary.grandTotal.toFixed(2)}
                  </Typography>
                </Box>
              </Box>
              <Divider />
              <Box p={2}>
                <Button
                  fullWidth
                  variant="contained"
                  disableElevation
                  size="large"
                  onClick={() => navigate('/checkout')}
                  sx={{ bgcolor: '#0d9488', '&:hover': { bgcolor: '#0f766e' }, fontWeight: 700 }}
                >
                  Place Order
                </Button>
              </Box>
            </Paper>
          </Box>
        </Box>
      )}
    </Box>
  );
}
