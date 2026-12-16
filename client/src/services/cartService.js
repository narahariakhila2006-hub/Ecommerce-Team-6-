import api from './api';

export const getCart = () => api.get('/cart').then((r) => r.data);
export const addToCart = (data) => api.post('/cart', data).then((r) => r.data);
export const updateCartItem = (productId, data) => api.put(`/cart/${productId}`, data).then((r) => r.data);
export const removeFromCart = (productId) => api.delete(`/cart/${productId}`).then((r) => r.data);
export const clearCart = () => api.delete('/cart').then((r) => r.data);
