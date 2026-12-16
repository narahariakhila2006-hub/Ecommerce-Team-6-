import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Input from '../components/Input';
import Select from '../components/Select';
import SearchBar from '../components/SearchBar';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { getProducts, getRecommendations } from '../services/productService';
import { getCategories } from '../services/categoryService';
import { getBanners } from '../services/bannerService';
import { addToCart } from '../services/cartService';
import { getWishlist, toggleWishlist } from '../services/wishlistService';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { resolveImageUrl, formatCurrency } from '../utils/formatters';
import { Heart, ShoppingCart, Star, Sparkles, ShoppingBag } from 'lucide-react';

const Shop = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [banners, setBanners] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const { refreshCart } = useCart();
  const { showToast } = useToast();

  const fetchCatalog = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getProducts({
        page,
        limit: 8,
        search: search || undefined,
        category: category || undefined,
        minPrice: minPrice || undefined,
        maxPrice: maxPrice || undefined
      });
      setProducts(res.data?.items || []);
      setTotalPages(res.data?.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load products');
    } finally {
      setLoading(false);
    }
  }, [page, search, category, minPrice, maxPrice]);

  useEffect(() => {
    fetchCatalog();
  }, [fetchCatalog]);

  useEffect(() => {
    const loadMeta = async () => {
      try {
        const [catRes, banRes, wishRes, recRes] = await Promise.all([
          getCategories({ activeOnly: 'true' }),
          getBanners({ activeOnly: 'true' }),
          getWishlist(),
          getRecommendations()
        ]);
        setCategories(catRes.data?.items || []);
        setBanners(banRes.data || []);
        setWishlistIds((wishRes.data?.products || []).map((p) => p._id || p));
        setRecommendations(recRes.data || []);
      } catch {
        // Metadata errors fail gracefully so main catalog still renders
      }
    };
    loadMeta();
  }, []);

  const handleAddToCart = async (productId) => {
    try {
      await addToCart({ productId, quantity: 1 });
      await refreshCart();
      showToast('Added to cart');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not add to cart', 'error');
    }
  };

  const handleToggleWishlist = async (productId) => {
    try {
      const res = await toggleWishlist(productId);
      setWishlistIds((res.data?.products || []).map((p) => p._id || p));
      showToast(res.message, 'info');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update wishlist', 'error');
    }
  };

  const renderProductCard = (product) => {
    const inWishlist = wishlistIds.includes(product._id);
    const effectivePrice = product.discountPrice && product.discountPrice < product.price
      ? product.discountPrice
      : product.price;

    return (
      <Card key={product._id} className="flex flex-col justify-between p-0">
        <div>
          <Link to={`/products/${product._id}`} className="block relative h-44 bg-slate-800 overflow-hidden">
            <img
              src={resolveImageUrl(product.image)}
              alt={product.name}
              className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
            />
            {product.stock <= 0 ? (
              <Badge variant="danger" className="absolute top-3 left-3">Out of Stock</Badge>
            ) : product.stock <= product.reorderPoint ? (
              <Badge variant="warning" className="absolute top-3 left-3">Only {product.stock} left</Badge>
            ) : null}
          </Link>
          <div className="p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-400">
                {product.category?.name || 'General'}
              </span>
              <span className="flex items-center gap-1 text-xs text-amber-400">
                <Star size={12} className="fill-amber-400" />
                {product.averageRating || 'New'}
              </span>
            </div>
            <Link to={`/products/${product._id}`} className="block font-bold text-slate-100 hover:text-indigo-400 line-clamp-1">
              {product.name}
            </Link>
            <p className="text-xs text-slate-400 line-clamp-2">{product.description}</p>
            <div className="flex items-baseline gap-2 pt-1">
              <span className="text-lg font-extrabold text-slate-100">{formatCurrency(effectivePrice)}</span>
              {product.discountPrice && product.discountPrice < product.price && (
                <span className="text-xs text-slate-500 line-through">{formatCurrency(product.price)}</span>
              )}
            </div>
          </div>
        </div>
        <div className="px-4 pb-4 flex items-center gap-2">
          <Button
            size="sm"
            className="flex-1 gap-1.5"
            disabled={product.stock <= 0}
            onClick={() => handleAddToCart(product._id)}
          >
            <ShoppingCart size={14} /> Add to Cart
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleToggleWishlist(product._id)}
            title="Toggle Wishlist"
            className={inWishlist ? 'border-red-500/40 text-red-400' : ''}
          >
            <Heart size={14} className={inWishlist ? 'fill-red-400' : ''} />
          </Button>
        </div>
      </Card>
    );
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Promotional Banners */}
        {banners.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {banners.slice(0, 2).map((b) => (
              <div
                key={b._id}
                className="p-5 rounded-xl bg-gradient-to-br from-indigo-600/20 via-slate-900 to-violet-600/20 border border-indigo-500/30 flex flex-col justify-between"
              >
                <div className="space-y-1.5">
                  <Badge variant="primary">{b.badgeText || 'OFFER'}</Badge>
                  <h2 className="text-lg font-extrabold text-slate-100">{b.title}</h2>
                  <p className="text-xs text-slate-300">{b.subtitle}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Filters */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">ShopEZ Storefront</h1>
              <p className="text-sm text-slate-400">Browse products by name, SKU, barcode, category, or price.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <SearchBar
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search name, SKU, barcode..."
              className="lg:col-span-2"
            />
            <Select
              value={category}
              onChange={(e) => { setCategory(e.target.value); setPage(1); }}
              placeholder="All Categories"
              options={categories.map((c) => ({ value: c._id, label: c.name }))}
            />
            <Input
              type="number"
              placeholder="Min Price (₹)"
              value={minPrice}
              onChange={(e) => { setMinPrice(e.target.value); setPage(1); }}
            />
            <Input
              type="number"
              placeholder="Max Price (₹)"
              value={maxPrice}
              onChange={(e) => { setMaxPrice(e.target.value); setPage(1); }}
            />
          </div>
        </div>

        {/* Product Grid */}
        {loading ? (
          <div className="py-16"><Loader /></div>
        ) : error ? (
          <EmptyState title="Unable to load catalog" description={error} actionText="Retry" onAction={fetchCatalog} />
        ) : products.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="No products match your filters"
            description="Try clearing search keywords or selecting another category."
            actionText="Reset Filters"
            onAction={() => { setSearch(''); setCategory(''); setMinPrice(''); setMaxPrice(''); setPage(1); }}
          />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {products.map((p) => renderProductCard(p))}
            </div>
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}

        {/* AI-Style Personalized Recommendations */}
        {recommendations.length > 0 && (
          <div className="space-y-4 pt-4 border-t border-slate-800">
            <div className="flex items-center gap-2">
              <Sparkles size={18} className="text-indigo-400" />
              <h2 className="text-xl font-bold text-slate-100">Recommended For You</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {recommendations.map((p) => renderProductCard(p))}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Shop;
