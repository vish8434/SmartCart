import api from './api';

export const paymentService = {
  createPayment: (order_id, payment_method) =>
    api.post('/payment/create', { order_id, payment_method }).then((res) => res.data),
};
