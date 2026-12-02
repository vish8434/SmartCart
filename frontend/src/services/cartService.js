import api from './api';

export const cartService = {
  getCart: () => api.get('/cart').then((res) => res.data),
  addToCart: (product_id, quantity = 1) =>
    api.post('/cart/add', { product_id, quantity }).then((res) => res.data),
  updateCart: (product_id, quantity) =>
    api.put('/cart/update', { product_id, quantity }).then((res) => res.data),
  removeFromCart: (product_id) =>
    api.delete('/cart/remove', { data: { product_id } }).then((res) => res.data),
};
