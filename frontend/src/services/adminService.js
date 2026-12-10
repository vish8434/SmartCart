import api from './api';

export const adminService = {
  getDashboard: () => api.get('/admin/dashboard').then((res) => res.data),
  getUsers: (params) => api.get('/admin/users', { params }).then((res) => res.data),
  getReviews: () => api.get('/admin/reviews').then((res) => res.data),
  getReports: () => api.get('/admin/reports').then((res) => res.data),
  getDeliveryStaff: () => api.get('/admin/delivery-staff').then((res) => res.data),
  getProducts: (params) => api.get('/admin/products', { params }).then((res) => res.data),
  createUser: (data) => api.post('/admin/users', data).then((res) => res.data),
  updateUserStatus: (id, is_active) =>
    api.put(`/admin/users/${id}/status`, { is_active }).then((res) => res.data),
  updateUserRole: (id, role) => api.put(`/admin/users/${id}/role`, { role }).then((res) => res.data),
};
