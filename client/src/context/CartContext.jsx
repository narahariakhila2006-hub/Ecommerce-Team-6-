import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import * as cartService from '../services/cartService';
import * as notificationService from '../services/notificationService';

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const { user } = useAuth();
  const [cart, setCart] = useState({ items: [] });
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const refreshCart = useCallback(async () => {
    if (!user) {
      setCart({ items: [] });
      return;
    }
    try {
      const res = await cartService.getCart();
      setCart(res.data || { items: [] });
    } catch {
      setCart({ items: [] });
    }
  }, [user]);

  const refreshNotificationsCount = useCallback(async () => {
    if (!user) {
      setUnreadNotifications(0);
      return;
    }
    try {
      const res = await notificationService.getNotifications();
      setUnreadNotifications(res.data?.unreadCount || 0);
    } catch {
      setUnreadNotifications(0);
    }
  }, [user]);

  useEffect(() => {
    refreshCart();
    refreshNotificationsCount();
  }, [refreshCart, refreshNotificationsCount]);

  const cartCount = (cart.items || []).reduce((sum, item) => sum + (item.quantity || 0), 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        setCart,
        cartCount,
        refreshCart,
        unreadNotifications,
        refreshNotificationsCount
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};
