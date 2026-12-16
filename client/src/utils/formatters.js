// Shared UI helpers to avoid duplicating formatting and status mappings across pages
const API_ORIGIN = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/api\/?$/, '');

export const resolveImageUrl = (url) => {
  if (!url) return 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&q=70';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${API_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
};

export const formatCurrency = (amount) => `₹${Number(amount || 0).toLocaleString('en-IN')}`;

export const ORDER_STATUS_BADGE = {
  pending: 'warning',
  confirmed: 'info',
  packed: 'primary',
  shipped: 'primary',
  out_for_delivery: 'info',
  delivered: 'success',
  cancelled: 'danger',
  return_requested: 'warning',
  returned: 'secondary'
};

export const PAYMENT_STATUS_BADGE = {
  pending: 'warning',
  paid: 'success',
  refunded: 'secondary'
};

export const formatStatusLabel = (status = '') =>
  status
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

export const getRoleHomePath = (role) => {
  switch (role) {
    case 'admin':
      return '/admin/dashboard';
    case 'seller':
      return '/seller/dashboard';
    case 'delivery':
      return '/delivery/dashboard';
    default:
      return '/shop';
  }
};
