import api from './api';

export const getWarehouses = (params) => api.get('/warehouses', { params }).then((r) => r.data);
export const createWarehouse = (data) => api.post('/warehouses', data).then((r) => r.data);
export const updateWarehouse = (id, data) => api.put(`/warehouses/${id}`, data).then((r) => r.data);
export const deleteWarehouse = (id) => api.delete(`/warehouses/${id}`).then((r) => r.data);
