import api from './api';

export const orderService = {
  createOrder: (payment_method, address_id, product_ids, payment_details) =>
    api.post('/orders/create', { payment_method, address_id, product_ids, payment_details }).then((res) => res.data),
  getHistory: () => api.get('/orders/history').then((res) => res.data),
  getOrderById: (id) => api.get(`/orders/${id}`).then((res) => res.data),
  getAllOrders: (params) => api.get('/orders', { params }).then((res) => res.data),
  updateOrderStatus: (id, status, extra = {}) =>
    api.put(`/orders/${id}/status`, { status, ...extra }).then((res) => res.data),
  cancelOrder: (id, reason) => api.put(`/orders/${id}/cancel`, { reason }).then((res) => res.data),
  requestReturn: (id, reason) => api.put(`/orders/${id}/return`, { reason }).then((res) => res.data),
  resolveReturn: (id, approve, note, assigned_to) =>
    api.put(`/orders/${id}/return/resolve`, { approve, note, assigned_to }).then((res) => res.data),
  assignOrder: (id, assigned_to) => api.put(`/orders/${id}/assign`, { assigned_to }).then((res) => res.data),
  downloadInvoiceUrl: (id) => `${api.defaults.baseURL}/orders/${id}/invoice`,
};
