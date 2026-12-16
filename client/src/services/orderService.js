import api from './api';

export const getOrders = (params) => api.get('/orders', { params }).then((r) => r.data);
export const getOrderById = (id) => api.get(`/orders/${id}`).then((r) => r.data);
export const createOrder = (data) => api.post('/orders', data).then((r) => r.data);
export const payOrder = (id) => api.post(`/orders/${id}/pay`).then((r) => r.data);
export const updateOrderStatus = (id, data) => api.put(`/orders/${id}/status`, data).then((r) => r.data);
export const cancelOrder = (id, data) => api.post(`/orders/${id}/cancel`, data).then((r) => r.data);
export const requestReturn = (id, data) => api.post(`/orders/${id}/return`, data).then((r) => r.data);
