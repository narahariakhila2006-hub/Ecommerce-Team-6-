import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { CartProvider } from './context/CartContext';
import ProtectedRoute from './components/ProtectedRoute';

import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import Shop from './pages/Shop';
import ProductDetail from './pages/ProductDetail';
import Cart from './pages/Cart';
import Wishlist from './pages/Wishlist';
import Orders from './pages/Orders';
import Notifications from './pages/Notifications';
import SellerDashboard from './pages/SellerDashboard';
import ProductsManage from './pages/ProductsManage';
import StockLogs from './pages/StockLogs';
import DeliveryDashboard from './pages/DeliveryDashboard';
import AdminDashboard from './pages/AdminDashboard';
import Categories from './pages/Categories';
import Warehouses from './pages/Warehouses';
import Suppliers from './pages/Suppliers';
import Purchases from './pages/Purchases';
import CouponsBanners from './pages/CouponsBanners';
import UsersManage from './pages/UsersManage';
import Reports from './pages/Reports';
import NotFound from './pages/NotFound';

function App() {
  return (
    <Router>
      <AuthProvider>
        <ToastProvider>
          <CartProvider>
            <Routes>
              {/* Public Authentication Routes */}
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

              {/* Role-Aware Home Redirect */}
              <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />

              {/* Customer & Shared Routes */}
              <Route path="/shop" element={<ProtectedRoute><Shop /></ProtectedRoute>} />
              <Route path="/products/:id" element={<ProtectedRoute><ProductDetail /></ProtectedRoute>} />
              <Route path="/cart" element={<ProtectedRoute allowedRoles={['user', 'admin']}><Cart /></ProtectedRoute>} />
              <Route path="/wishlist" element={<ProtectedRoute allowedRoles={['user', 'admin']}><Wishlist /></ProtectedRoute>} />
              <Route path="/orders" element={<ProtectedRoute allowedRoles={['user', 'seller', 'admin']}><Orders /></ProtectedRoute>} />
              <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
              <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />

              {/* Seller & Inventory Routes */}
              <Route path="/seller/dashboard" element={<ProtectedRoute allowedRoles={['seller']}><SellerDashboard /></ProtectedRoute>} />
              <Route path="/inventory/products" element={<ProtectedRoute allowedRoles={['admin', 'seller']}><ProductsManage /></ProtectedRoute>} />
              <Route path="/inventory/stock-logs" element={<ProtectedRoute allowedRoles={['admin', 'seller']}><StockLogs /></ProtectedRoute>} />
              <Route path="/reports" element={<ProtectedRoute allowedRoles={['admin', 'seller']}><Reports /></ProtectedRoute>} />

              {/* Delivery Partner Route */}
              <Route path="/delivery/dashboard" element={<ProtectedRoute allowedRoles={['delivery']}><DeliveryDashboard /></ProtectedRoute>} />

              {/* Admin Routes */}
              <Route path="/admin/dashboard" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
              <Route path="/admin/categories" element={<ProtectedRoute allowedRoles={['admin']}><Categories /></ProtectedRoute>} />
              <Route path="/admin/warehouses" element={<ProtectedRoute allowedRoles={['admin']}><Warehouses /></ProtectedRoute>} />
              <Route path="/admin/suppliers" element={<ProtectedRoute allowedRoles={['admin']}><Suppliers /></ProtectedRoute>} />
              <Route path="/admin/purchases" element={<ProtectedRoute allowedRoles={['admin']}><Purchases /></ProtectedRoute>} />
              <Route path="/admin/promotions" element={<ProtectedRoute allowedRoles={['admin']}><CouponsBanners /></ProtectedRoute>} />
              <Route path="/admin/users" element={<ProtectedRoute allowedRoles={['admin']}><UsersManage /></ProtectedRoute>} />

              {/* Default Redirect & 404 */}
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </CartProvider>
        </ToastProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;
