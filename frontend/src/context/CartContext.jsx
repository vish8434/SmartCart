import React, { createContext, useState, useCallback, useContext, useMemo } from 'react';
import { cartService } from '../services/cartService';
import { AuthContext } from './AuthContext';

export const CartContext = createContext(null);

function calcSummary(cart) {
  const totalAmount = cart.reduce((sum, i) => sum + Number(i.subtotal), 0);
  const gstAmount = cart.reduce((sum, i) => sum + (Number(i.subtotal) * Number(i.gst_percent)) / 100, 0);
  return { totalAmount, gstAmount, grandTotal: totalAmount + gstAmount };
}

export function CartProvider({ children }) {
  const { user } = useContext(AuthContext);
  const [cart, setCart] = useState([]);
  const summary = useMemo(() => calcSummary(cart), [cart]);
  const [loading, setLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!user) {
      setCart([]);
      return;
    }
    setLoading(true);
    try {
      const res = await cartService.getCart();
      setCart(res.cart);
    } finally {
      setLoading(false);
    }
  }, [user]);

  const addToCart = useCallback(async (productId, quantity = 1) => {
    const res = await cartService.addToCart(productId, quantity);
    setCart(res.cart);
    return res;
  }, []);

  const updateQuantity = useCallback(async (productId, quantity) => {
    const res = await cartService.updateCart(productId, quantity);
    setCart(res.cart);
    return res;
  }, []);

  const removeItem = useCallback(async (productId) => {
    const res = await cartService.removeFromCart(productId);
    setCart(res.cart);
    return res;
  }, []);

  const clearLocalCart = useCallback(() => {
    setCart([]);
  }, []);

  const value = useMemo(
    () => ({ cart, summary, loading, refreshCart, addToCart, updateQuantity, removeItem, clearLocalCart }),
    [cart, summary, loading, refreshCart, addToCart, updateQuantity, removeItem, clearLocalCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
