import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Select from '../components/Select';
import Textarea from '../components/Textarea';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { getProductById } from '../services/productService';
import { getProductReviews, createReview } from '../services/reviewService';
import { addToCart } from '../services/cartService';
import { toggleWishlist } from '../services/wishlistService';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { resolveImageUrl, formatCurrency } from '../utils/formatters';
import { ArrowLeft, Heart, ShoppingCart, Star, Barcode, Warehouse } from 'lucide-react';

const ProductDetail = () => {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedVariant, setSelectedVariant] = useState('');
  const [quantity, setQuantity] = useState(1);

  const [rating, setRating] = useState('5');
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const { refreshCart } = useCart();
  const { showToast } = useToast();

  const loadData = async () => {
    setLoading(true);
    try {
      const [prodRes, revRes] = await Promise.all([
        getProductById(id),
        getProductReviews(id)
      ]);
      const p = prodRes.data;
      setProduct(p);
      if (p?.variants?.length > 0) {
        setSelectedVariant(`${p.variants[0].name}: ${p.variants[0].value}`);
      }
      setReviews(revRes.data || []);
    } catch {
      setProduct(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const handleAddToCart = async () => {
    try {
      await addToCart({ productId: product._id, quantity, variant: selectedVariant });
      await refreshCart();
      showToast('Added to shopping cart');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to add to cart', 'error');
    }
  };

  const handleWishlist = async () => {
    try {
      const res = await toggleWishlist(product._id);
      showToast(res.message, 'info');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update wishlist', 'error');
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setSubmittingReview(true);
    try {
      await createReview({ productId: product._id, rating: Number(rating), comment });
      setComment('');
      showToast('Review submitted');
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not submit review', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="py-20"><Loader /></div>
      </DashboardLayout>
    );
  }

  if (!product) {
    return (
      <DashboardLayout>
        <EmptyState title="Product not found" description="This product may have been removed." />
      </DashboardLayout>
    );
  }

  const effectivePrice = product.discountPrice && product.discountPrice < product.price
    ? product.discountPrice
    : product.price;

  return (
    <DashboardLayout>
      <div className="space-y-8 max-w-5xl mx-auto">
        <Link to="/shop" className="inline-flex items-center gap-2 text-sm text-indigo-400 hover:underline">
          <ArrowLeft size={16} /> Back to Shop
        </Link>

        <Card>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="rounded-xl overflow-hidden bg-slate-800 border border-slate-700/60 h-80">
              <img
                src={resolveImageUrl(product.image)}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="primary">{product.category?.name}</Badge>
                <Badge variant={product.stock > 0 ? 'success' : 'danger'}>
                  {product.stock > 0 ? `In Stock (${product.stock})` : 'Out of Stock'}
                </Badge>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">{product.name}</h1>

              <div className="flex items-center gap-2 text-sm text-amber-400">
                <Star size={16} className="fill-amber-400" />
                <span className="font-bold">{product.averageRating || 0}</span>
                <span className="text-slate-400">({product.numReviews || 0} reviews)</span>
              </div>

              <div className="flex items-baseline gap-3">
                <span className="text-3xl font-extrabold text-slate-100">{formatCurrency(effectivePrice)}</span>
                {product.discountPrice && product.discountPrice < product.price && (
                  <span className="text-base text-slate-500 line-through">{formatCurrency(product.price)}</span>
                )}
              </div>

              <p className="text-sm text-slate-300 leading-relaxed">{product.description}</p>

              <div className="grid grid-cols-2 gap-3 text-xs text-slate-400 bg-slate-800/50 p-3 rounded-lg border border-slate-800">
                <div className="flex items-center gap-1.5">
                  <Barcode size={14} className="text-indigo-400" />
                  <span>SKU: {product.sku}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Warehouse size={14} className="text-indigo-400" />
                  <span>{product.warehouse?.name || 'Central Hub'}</span>
                </div>
                {product.barcode && <div className="col-span-2">Barcode: {product.barcode}</div>}
              </div>

              {product.variants?.length > 0 && (
                <Select
                  label="Select Variant"
                  value={selectedVariant}
                  onChange={(e) => setSelectedVariant(e.target.value)}
                  options={product.variants.map((v) => ({
                    value: `${v.name}: ${v.value}`,
                    label: `${v.name}: ${v.value}`
                  }))}
                />
              )}

              <div className="flex items-center gap-3 pt-2">
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, product.stock)}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                  className="w-20 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100"
                />
                <Button className="flex-1 gap-2" disabled={product.stock <= 0} onClick={handleAddToCart}>
                  <ShoppingCart size={16} /> Add to Cart
                </Button>
                <Button variant="outline" onClick={handleWishlist} title="Save to Wishlist">
                  <Heart size={16} />
                </Button>
              </div>
            </div>
          </div>
        </Card>

        {/* Reviews & Ratings */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card title="Customer Reviews" subtitle={`${reviews.length} verified review(s)`}>
            {reviews.length === 0 ? (
              <p className="text-sm text-slate-500">No reviews yet. Be the first to review this product!</p>
            ) : (
              <div className="space-y-4">
                {reviews.map((r) => (
                  <div key={r._id} className="p-3 rounded-lg bg-slate-800/40 border border-slate-800 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-slate-200">{r.user?.name || 'Customer'}</span>
                      <span className="flex items-center gap-1 text-xs text-amber-400 font-semibold">
                        <Star size={12} className="fill-amber-400" /> {r.rating}/5
                      </span>
                    </div>
                    <p className="text-sm text-slate-300">{r.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card title="Write a Review" subtitle="Share your experience with other shoppers">
            <form onSubmit={handleSubmitReview} className="space-y-4">
              <Select
                label="Rating"
                value={rating}
                onChange={(e) => setRating(e.target.value)}
                options={[
                  { value: '5', label: '5 Stars — Excellent' },
                  { value: '4', label: '4 Stars — Very Good' },
                  { value: '3', label: '3 Stars — Average' },
                  { value: '2', label: '2 Stars — Poor' },
                  { value: '1', label: '1 Star — Very Poor' }
                ]}
              />
              <Textarea
                label="Your Feedback"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Write what you liked or disliked..."
                required
              />
              <Button type="submit" disabled={submittingReview}>
                {submittingReview ? 'Submitting...' : 'Submit Review'}
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ProductDetail;
