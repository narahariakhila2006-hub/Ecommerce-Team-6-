import api from './api';

export const getStockLogs = (params) => api.get('/stock-logs', { params }).then((r) => r.data);
