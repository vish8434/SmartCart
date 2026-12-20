import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Paper,
  Button,
  Divider,
} from '@mui/material';
import { toast } from 'react-toastify';
import CartItem from '../../components/CartItem';
import PaymentMethodSelector, { EMPTY_PAYMENT, validatePaymentDetails } from '../../components/PaymentMethodSelector';
import Loader from '../../components/Loader';
import AddressPicker from '../../components/AddressPicker';
import { useCart } from '../../hooks/useCart';
import { orderService } from '../../services/orderService';

export default function Checkout() {
  const { cart: fullCart, loading, refreshCart, clearLocalCart, updateQuantity, removeItem } = useCart();
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [paymentDetails, setPaymentDetails] = useState(EMPTY_PAYMENT);
  const [showErrors, setShowErrors] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [addressId, setAddressId] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();
  const buyNowProductId = location.state?.buyNowProductId ?? null;

  const cart = useMemo(
    () =>
      buyNowProductId === null
        ? fullCart
        : fullCart.filter((i) => Number(i.product_id) === Number(buyNowProductId)),
    [fullCart, buyNowProductId]
  );
  const summary = useMemo(() => {
    const totalAmount = cart.reduce((sum, i) => sum + Number(i.subtotal), 0);
    const gstAmount = cart.reduce((sum, i) => sum + (Number(i.subtotal) * Number(i.gst_percent)) / 100, 0);
    return { totalAmount, gstAmount, grandTotal: totalAmount + gstAmount };
  }, [cart]);

  useEffect(() => {
    refreshCart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleQuantity = async (productId, quantity) => {
    try {
      await updateQuantity(productId, quantity);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update quantity');
    }
  };

  const handleRemove = async (productId) => {
    try {
      await removeItem(productId);
      toast.info('Item removed');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove item');
    }
  };

  const handlePlaceOrder = async () => {
    if (!addressId) {
      toast.error('Please select or add a delivery address');
      return;
    }
    if (Object.keys(validatePaymentDetails(paymentMethod, paymentDetails)).length > 0) {
      setShowErrors(true);
      toast.error('Please check your payment details');
      return;
    }
    setPlacing(true);
    try {
      const res = await orderService.createOrder(
        paymentMethod,
        addressId,
        buyNowProductId === null ? undefined : [buyNowProductId],
        paymentDetails
      );
      if (buyNowProductId === null) clearLocalCart();
      else await refreshCart();
      toast.success('Order placed successfully!');
      navigate(`/orders/${res.order.id}/invoice`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to place order');
    } finally {
      setPlacing(false);
    }
  };

  if (loading) return <Loader />;

  if (cart.length === 0) {
    return (
      <Paper sx={{ p: 4, textAlign: 'center' }}>
        <Typography color="text.secondary" mb={2}>
          Your cart is empty. Add products before checking out.
        </Typography>
        <Button variant="contained" onClick={() => navigate('/products')}>
          Browse Products
        </Button>
      </Paper>
    );
  }

  return (
    <Box display="flex" flexDirection={{ xs: 'column', md: 'row' }} gap={3}>
      <Box flex={2}>
        <AddressPicker selectedId={addressId} onSelect={setAddressId} />

        <Paper sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6" fontWeight={700} mb={2}>
            Order Items
          </Typography>
          {cart.map((item) => (
            <CartItem
              key={item.cart_id}
              item={item}
              onUpdateQuantity={handleQuantity}
              onRemove={handleRemove}
            />
          ))}
        </Paper>

        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" fontWeight={700} mb={2}>
            Payment Method
          </Typography>
          <PaymentMethodSelector
            method={paymentMethod}
            onMethodChange={setPaymentMethod}
            details={paymentDetails}
            onDetailsChange={setPaymentDetails}
            showErrors={showErrors}
          />
        </Paper>
      </Box>

      <Box flex={1}>
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" fontWeight={700} mb={2}>
            Bill Summary
          </Typography>
          <Box display="flex" justifyContent="space-between" mb={1}>
            <Typography>Subtotal</Typography>
            <Typography>₹{summary.totalAmount.toFixed(2)}</Typography>
          </Box>
          <Box display="flex" justifyContent="space-between" mb={1}>
            <Typography>GST</Typography>
            <Typography>₹{summary.gstAmount.toFixed(2)}</Typography>
          </Box>
          <Divider sx={{ my: 1 }} />
          <Box display="flex" justifyContent="space-between" mb={2}>
            <Typography variant="h6">Grand Total</Typography>
            <Typography variant="h6" color="primary.main">
              ₹{summary.grandTotal.toFixed(2)}
            </Typography>
          </Box>
          <Button fullWidth variant="contained" size="large" disabled={placing} onClick={handlePlaceOrder}>
            {placing ? 'Placing Order...' : 'Place Order'}
          </Button>
        </Paper>
      </Box>
    </Box>
  );
}
