import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  ShoppingCart,
  Heart,
  Package,
  Truck,
  Users,
  Tags,
  Warehouse,
  Boxes,
  History,
  Factory,
  ClipboardList,
  TicketPercent,
  BarChart3,
  Bell,
  User
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const ROLE_LINKS = {
  user: [
    { name: 'Shop Catalog', path: '/shop', icon: ShoppingBag },
    { name: 'Shopping Cart', path: '/cart', icon: ShoppingCart },
    { name: 'Wishlist', path: '/wishlist', icon: Heart },
    { name: 'My Orders', path: '/orders', icon: Package },
    { name: 'Notifications', path: '/notifications', icon: Bell },
    { name: 'Profile & Addresses', path: '/profile', icon: User }
  ],
  seller: [
    { name: 'Seller Dashboard', path: '/seller/dashboard', icon: LayoutDashboard },
    { name: 'My Products', path: '/inventory/products', icon: Boxes },
    { name: 'Seller Orders', path: '/orders', icon: Package },
    { name: 'Stock Logs', path: '/inventory/stock-logs', icon: History },
    { name: 'Sales Reports', path: '/reports', icon: BarChart3 },
    { name: 'Browse Shop', path: '/shop', icon: ShoppingBag },
    { name: 'Notifications', path: '/notifications', icon: Bell },
    { name: 'Profile', path: '/profile', icon: User }
  ],
  delivery: [
    { name: 'Assigned Deliveries', path: '/delivery/dashboard', icon: Truck },
    { name: 'Browse Catalog', path: '/shop', icon: ShoppingBag },
    { name: 'Notifications', path: '/notifications', icon: Bell },
    { name: 'Profile', path: '/profile', icon: User }
  ],
  admin: [
    { name: 'Admin Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
    { name: 'Products & Stock', path: '/inventory/products', icon: Boxes },
    { name: 'Categories', path: '/admin/categories', icon: Tags },
    { name: 'Warehouses', path: '/admin/warehouses', icon: Warehouse },
    { name: 'Orders & Fulfillment', path: '/orders', icon: Package },
    { name: 'Suppliers', path: '/admin/suppliers', icon: Factory },
    { name: 'Purchases (PO)', path: '/admin/purchases', icon: ClipboardList },
    { name: 'Stock Logs', path: '/inventory/stock-logs', icon: History },
    { name: 'Coupons & Banners', path: '/admin/promotions', icon: TicketPercent },
    { name: 'Users & Roles', path: '/admin/users', icon: Users },
    { name: 'Reports & Forecast', path: '/reports', icon: BarChart3 },
    { name: 'Shop Storefront', path: '/shop', icon: ShoppingBag },
    { name: 'Notifications', path: '/notifications', icon: Bell },
    { name: 'Profile', path: '/profile', icon: User }
  ]
};

const Sidebar = ({ isOpen }) => {
  const { user } = useAuth();
  const links = ROLE_LINKS[user?.role] || ROLE_LINKS.user;

  return (
    <aside
      className={`fixed md:sticky top-[65px] left-0 h-[calc(100vh-65px)] w-64 glass border-r border-slate-800 transition-transform duration-300 z-30 md:translate-x-0 overflow-y-auto ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      <div className="p-5 flex flex-col h-full justify-between gap-6">
        <div className="space-y-4">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-widest px-3 block">
            {user?.role ? `${user.role} Workspace` : 'Menu'}
          </span>
          <nav className="space-y-1">
            {links.map((link) => {
              const Icon = link.icon;
              return (
                <NavLink
                  key={link.path}
                  to={link.path}
                  className={({ isActive }) =>
                    `flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                      isActive
                        ? 'bg-indigo-600/15 text-indigo-400 border border-indigo-500/25'
                        : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                    }`
                  }
                >
                  <Icon size={17} />
                  <span>{link.name}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        {user && (
          <div className="border-t border-slate-800/80 pt-4 px-3">
            <p className="text-xs font-semibold text-slate-300 truncate">{user.name}</p>
            <p className="text-xs text-slate-500 truncate">{user.email}</p>
          </div>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;
