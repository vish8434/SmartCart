import api from './api';

export const productService = {
  getProducts: (params) => api.get('/products', { params }).then((res) => res.data),
  getProductById: (id) => api.get(`/products/${id}`).then((res) => res.data),
  getProductBySKU: (sku) => api.get(`/products/scan/${sku}`).then((res) => res.data),
  getReviews: (id) => api.get(`/products/${id}/reviews`).then((res) => res.data),
  addReview: (id, data) => api.post(`/products/${id}/reviews`, data).then((res) => res.data),
  deleteReview: (id, reviewId) => api.delete(`/products/${id}/reviews/${reviewId}`).then((res) => res.data),
  createProduct: (formData) =>
    api
      .post('/products', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((res) => res.data),
  updateProduct: (id, formData) =>
    api
      .put(`/products/${id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((res) => res.data),
  deleteProduct: (id) => api.delete(`/products/${id}`).then((res) => res.data),
  addStock: (id, quantity, note) => api.put(`/products/${id}/stock`, { quantity, note }).then((res) => res.data),
};
