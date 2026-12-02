import api from './api';

export const addressService = {
  getAddresses: () => api.get('/addresses').then((res) => res.data),
  createAddress: (data) => api.post('/addresses', data).then((res) => res.data),
  updateAddress: (id, data) => api.put(`/addresses/${id}`, data).then((res) => res.data),
  deleteAddress: (id) => api.delete(`/addresses/${id}`).then((res) => res.data),
};
