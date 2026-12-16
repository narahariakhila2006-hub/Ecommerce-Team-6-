import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Button from '../components/Button';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { getWishlist, toggleWishlist } from '../services/wishlistService';
import { addToCart } from '../services/cartService';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { resolveImageUrl, formatCurrency } from '../utils/formatters';
import { Heart, ShoppingCart, Trash2 } from 'lucide-react';

const Wishlist = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const { refreshCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const loadWishlist = async () => {
    setLoading(true);
    try {
      const res = await getWishlist();
      setProducts(res.data?.products || []);
    } catch {
      showToast('Failed to load wishlist', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWishlist();
  }, []);

  const handleRemove = async (id) => {
    try {
      const res = await toggleWishlist(id);
      setProducts(res.data?.products || []);
      showToast('Removed from wishlist', 'info');
    } catch {
      showToast('Failed to update wishlist', 'error');
    }
  };

  const handleMoveToCart = async (productId) => {
    try {
      await addToCart({ productId, quantity: 1 });
      await refreshCart();
      showToast('Added to cart');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not add to cart', 'error');
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">My Wishlist</h1>
          <p className="text-sm text-slate-400 mt-1">Saved products for quick future checkout.</p>
        </div>

        {loading ? (
          <div className="py-16"><Loader /></div>
        ) : products.length === 0 ? (
          <EmptyState
            icon={Heart}
            title="Your wishlist is empty"
            description="Tap the heart icon on any product in the store to save it here."
            actionText="Browse Store"
            onAction={() => navigate('/shop')}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {products.map((p) => {
              const price = p.discountPrice && p.discountPrice < p.price ? p.discountPrice : p.price;
              return (
                <Card key={p._id} className="flex flex-col justify-between">
                  <div>
                    <Link to={`/products/${p._id}`} className="block h-40 rounded-lg overflow-hidden bg-slate-800 mb-3">
                      <img src={resolveImageUrl(p.image)} alt={p.name} className="w-full h-full object-cover" />
                    </Link>
                    <p className="text-xs text-indigo-400 font-semibold">{p.category?.name}</p>
                    <Link to={`/products/${p._id}`} className="font-bold text-slate-100 hover:text-indigo-400 block truncate">
                      {p.name}
                    </Link>
                    <p className="text-lg font-extrabold text-slate-100 mt-1">{formatCurrency(price)}</p>
                  </div>
                  <div className="flex items-center gap-2 mt-4">
                    <Button size="sm" className="flex-1 gap-1.5" disabled={p.stock <= 0} onClick={() => handleMoveToCart(p._id)}>
                      <ShoppingCart size={14} /> Add to Cart
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleRemove(p._id)}>
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Wishlist;
