import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { LogOut, User as UserIcon, Menu, ShoppingCart, Bell, Store } from 'lucide-react';
import Button from './Button';
import Badge from './Badge';
import { getRoleHomePath } from '../utils/formatters';

const Navbar = ({ onToggleSidebar }) => {
  const { user, logout } = useAuth();
  const { cartCount, unreadNotifications } = useCart();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="glass border-b border-slate-800 sticky top-0 z-40 px-4 sm:px-6 py-3.5 flex items-center justify-between">
      <div className="flex items-center space-x-3">
        {user && (
          <button
            onClick={onToggleSidebar}
            aria-label="Toggle navigation"
            className="md:hidden text-slate-400 hover:text-slate-100 p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <Menu size={20} />
          </button>
        )}
        <Link
          to={user ? getRoleHomePath(user.role) : '/login'}
          className="flex items-center gap-2 text-xl font-extrabold bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent tracking-tight"
        >
          <Store size={22} className="text-indigo-400" />
          <span>ShopEZ</span>
        </Link>
      </div>

      <div className="flex items-center space-x-3 sm:space-x-4">
        {user ? (
          <>
            {(user.role === 'user' || user.role === 'admin') && (
              <Link
                to="/cart"
                className="relative p-2 rounded-lg text-slate-300 hover:text-indigo-400 hover:bg-slate-800/70 transition-colors"
                title="Shopping Cart"
              >
                <ShoppingCart size={19} />
                {cartCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 bg-indigo-600 text-white text-[10px] font-bold h-4 min-w-[16px] px-1 rounded-full flex items-center justify-center">
                    {cartCount}
                  </span>
                )}
              </Link>
            )}

            <Link
              to="/notifications"
              className="relative p-2 rounded-lg text-slate-300 hover:text-indigo-400 hover:bg-slate-800/70 transition-colors"
              title="Notifications"
            >
              <Bell size={19} />
              {unreadNotifications > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[10px] font-bold h-4 min-w-[16px] px-1 rounded-full flex items-center justify-center">
                  {unreadNotifications}
                </span>
              )}
            </Link>

            <Link
              to="/profile"
              className="flex items-center space-x-2 text-sm text-slate-300 hover:text-indigo-400 transition-colors"
            >
              <div className="h-8 w-8 rounded-full bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                <UserIcon size={16} />
              </div>
              <span className="hidden sm:inline font-semibold">{user.name}</span>
              <Badge variant="primary" className="hidden md:inline-flex uppercase text-[10px]">
                {user.role}
              </Badge>
            </Link>

            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              className="flex items-center space-x-1.5 border-slate-700 text-slate-300 hover:bg-slate-800/80"
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">Logout</span>
            </Button>
          </>
        ) : (
          <div className="space-x-3">
            <Link to="/login" className="text-sm font-medium text-slate-300 hover:text-indigo-400 transition-colors">
              Login
            </Link>
            <Link to="/register">
              <Button size="sm">Register</Button>
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
