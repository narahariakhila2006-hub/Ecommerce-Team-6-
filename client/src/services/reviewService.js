import api from './api';

export const getProductReviews = (productId) => api.get(`/reviews/product/${productId}`).then((r) => r.data);
export const createReview = (data) => api.post('/reviews', data).then((r) => r.data);
export const deleteReview = (id) => api.delete(`/reviews/${id}`).then((r) => r.data);
