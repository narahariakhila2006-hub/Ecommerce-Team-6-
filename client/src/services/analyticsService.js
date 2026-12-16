import api from './api';

export const getOverview = () => api.get('/analytics/overview').then((r) => r.data);
export const getReports = (period = 'weekly') => api.get('/analytics/reports', { params: { period } }).then((r) => r.data);
export const getSalesPrediction = () => api.get('/analytics/sales-prediction').then((r) => r.data);
