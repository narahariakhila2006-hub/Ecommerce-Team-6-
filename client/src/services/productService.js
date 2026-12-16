import api from './api';

export const getProducts = (params) => api.get('/products', { params }).then((r) => r.data);
export const getRecommendations = () => api.get('/products/recommendations').then((r) => r.data);
export const getLowStockProducts = () => api.get('/products/low-stock').then((r) => r.data);
export const getProductById = (id) => api.get(`/products/${id}`).then((r) => r.data);

export const createProduct = (formData) =>
  api.post('/products', formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data);

export const updateProduct = (id, formData) =>
  api.put(`/products/${id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data);

export const adjustProductStock = (id, data) => api.patch(`/products/${id}/stock`, data).then((r) => r.data);
export const deleteProduct = (id) => api.delete(`/products/${id}`).then((r) => r.data);
