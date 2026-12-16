import api from './api';

export const getBanners = (params) => api.get('/banners', { params }).then((r) => r.data);
export const createBanner = (formData) =>
  api.post('/banners', formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data);
export const updateBanner = (id, formData) =>
  api.put(`/banners/${id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data);
export const deleteBanner = (id) => api.delete(`/banners/${id}`).then((r) => r.data);
