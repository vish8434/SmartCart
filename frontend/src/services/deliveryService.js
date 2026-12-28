import api from './api';

export const deliveryService = {
  getOrders: () => api.get('/delivery/orders').then((res) => res.data),
  deliver: (id, otp) => api.put(`/delivery/orders/${id}/deliver`, { otp }).then((res) => res.data),
  pickup: (id, otp) => api.put(`/delivery/orders/${id}/pickup`, { otp }).then((res) => res.data),
};
