import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getRoleHomePath } from '../utils/formatters';
import Input from '../components/Input';
import Button from '../components/Button';
import Card from '../components/Card';
import { Store } from 'lucide-react';

const DEMO_ACCOUNTS = [
  { label: 'Customer', email: 'customer@shopez.com', password: 'Password@123' },
  { label: 'Seller', email: 'seller@shopez.com', password: 'Password@123' },
  { label: 'Delivery', email: 'delivery@shopez.com', password: 'Password@123' },
  { label: 'Admin', email: 'admin@shopez.com', password: 'Password@123' }
];

const Login = () => {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.email || !formData.password) {
      setError('Please fill in all fields.');
      return;
    }

    setIsSubmitting(true);
    const result = await login(formData.email, formData.password);
    setIsSubmitting(false);

    if (result.success) {
      navigate(getRoleHomePath(result.user.role));
    } else {
      setError(result.message || 'Invalid email or password.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 mb-3">
            <Store size={28} />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">
            ShopEZ Sign In
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            E-Commerce &amp; Inventory Management Platform
          </p>
        </div>

        <Card>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs px-4 py-3 rounded-lg">
                {error}
              </div>
            )}

            <Input
              label="Email Address"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="name@shopez.com"
              required
            />

            <Input
              label="Password"
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="••••••••"
              required
            />

            <Button type="submit" className="w-full py-2.5" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          {/* Quick-fill seeded credentials for demo & testing */}
          <div className="mt-5 pt-4 border-t border-slate-800">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Quick Demo Accounts
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.label}
                  type="button"
                  onClick={() => setFormData({ email: acc.email, password: acc.password })}
                  className="text-xs px-3 py-2 rounded-lg bg-slate-800/70 hover:bg-slate-800 border border-slate-700/70 text-slate-300 transition-colors text-left"
                >
                  <span className="font-semibold text-indigo-400 block">{acc.label}</span>
                  <span className="text-[11px] text-slate-400 truncate block">{acc.email}</span>
                </button>
              ))}
            </div>
          </div>
        </Card>

        <p className="text-center text-sm text-slate-400">
          Don't have an account?{' '}
          <Link to="/register" className="font-semibold text-indigo-400 hover:text-indigo-300 hover:underline">
            Register here
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
