import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Button from '../components/Button';
import Input from '../components/Input';
import Select from '../components/Select';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { updateCartItem, removeFromCart } from '../services/cartService';
import { validateCoupon } from '../services/couponService';
import { createOrder, payOrder } from '../services/orderService';
import { resolveImageUrl, formatCurrency } from '../utils/formatters';
import { ShoppingCart, Trash2, Tag, CreditCard } from 'lucide-react';

const Cart = () => {
  const { cart, refreshCart } = useCart();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [placingOrder, setPlacingOrder] = useState(false);

  const [address, setAddress] = useState({
    street: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    phone: ''
  });

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await refreshCart();
      setLoading(false);
    };
    init();
  }, [refreshCart]);

  useEffect(() => {
    if (user) {
      const def = user.addresses?.[0];
      setAddress((prev) => ({
        street: def?.street || prev.street,
        city: def?.city || prev.city,
        state: def?.state || prev.state,
        postalCode: def?.postalCode || prev.postalCode,
        country: def?.country || 'India',
        phone: user.phone || prev.phone
      }));
    }
  }, [user]);

  const items = cart?.items || [];
  const subtotal = items.reduce((sum, item) => {
    const p = item.product;
    if (!p) return sum;
    const price = p.discountPrice && p.discountPrice < p.price ? p.discountPrice : p.price;
    return sum + price * item.quantity;
  }, 0);

  const discount = appliedCoupon?.discount || 0;
  const total = Math.max(0, subtotal - discount);

  const handleQtyChange = async (productId, newQty, variant) => {
    if (newQty < 1) return;
    try {
      await updateCartItem(productId, { quantity: newQty, variant });
      await refreshCart();
      setAppliedCoupon(null);
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update quantity', 'error');
    }
  };

  const handleRemove = async (productId) => {
    try {
      await removeFromCart(productId);
      await refreshCart();
      setAppliedCoupon(null);
      showToast('Item removed', 'info');
    } catch {
      showToast('Failed to remove item', 'error');
    }
  };

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    try {
      const res = await validateCoupon({ code: couponCode, subtotal });
      setAppliedCoupon(res.data);
      showToast(`Coupon ${res.data.code} applied! Saved ${formatCurrency(res.data.discount)}`);
    } catch (err) {
      setAppliedCoupon(null);
      showToast(err.response?.data?.message || 'Invalid coupon', 'error');
    }
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (!address.street || !address.city || !address.state || !address.postalCode || !address.phone) {
      showToast('Please enter complete shipping address and phone', 'error');
      return;
    }

    setPlacingOrder(true);
    try {
      const res = await createOrder({
        shippingAddress: address,
        paymentMethod,
        couponCode: appliedCoupon?.code || ''
      });

      const order = res.data;
      if (paymentMethod !== 'cod') {
        await payOrder(order._id);
        showToast(`Order ${order.orderNumber} placed & paid!`);
      } else {
        showToast(`Order ${order.orderNumber} placed (Cash on Delivery)!`);
      }

      await refreshCart();
      navigate('/orders');
    } catch (err) {
      showToast(err.response?.data?.message || 'Checkout failed', 'error');
    } finally {
      setPlacingOrder(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="py-20"><Loader /></div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">Shopping Cart &amp; Checkout</h1>
          <p className="text-sm text-slate-400 mt-1">Review items, apply promotional codes, and place your order.</p>
        </div>

        {items.length === 0 ? (
          <EmptyState
            icon={ShoppingCart}
            title="Your cart is empty"
            description="Browse the ShopEZ catalog and add products to get started."
            actionText="Explore Products"
            onAction={() => navigate('/shop')}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Cart Items */}
            <div className="lg:col-span-2 space-y-4">
              {items.map((item) => {
                const p = item.product;
                const price = p.discountPrice && p.discountPrice < p.price ? p.discountPrice : p.price;
                return (
                  <Card key={`${p._id}-${item.variant}`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <img
                          src={resolveImageUrl(p.image)}
                          alt={p.name}
                          className="h-16 w-16 rounded-lg object-cover bg-slate-800 border border-slate-700"
                        />
                        <div>
                          <h3 className="font-bold text-slate-100">{p.name}</h3>
                          {item.variant && <p className="text-xs text-slate-400">{item.variant}</p>}
                          <p className="text-sm font-semibold text-indigo-400 mt-0.5">{formatCurrency(price)}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 self-end sm:self-center">
                        <div className="flex items-center border border-slate-700 rounded-lg bg-slate-800">
                          <button
                            onClick={() => handleQtyChange(p._id, item.quantity - 1, item.variant)}
                            className="px-2.5 py-1 text-slate-300 hover:text-white"
                          >
                            -
                          </button>
                          <span className="px-3 text-sm font-semibold">{item.quantity}</span>
                          <button
                            onClick={() => handleQtyChange(p._id, item.quantity + 1, item.variant)}
                            className="px-2.5 py-1 text-slate-300 hover:text-white"
                          >
                            +
                          </button>
                        </div>
                        <span className="font-bold text-slate-100 w-24 text-right">
                          {formatCurrency(price * item.quantity)}
                        </span>
                        <button
                          onClick={() => handleRemove(p._id)}
                          className="text-slate-400 hover:text-red-400 p-1.5"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>

            {/* Order Summary & Checkout Form */}
            <Card title="Checkout Summary">
              <form onSubmit={handleCheckout} className="space-y-4">
                <div className="flex gap-2">
                  <Input
                    placeholder="Coupon (e.g. WELCOME10)"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                  />
                  <Button type="button" variant="secondary" onClick={handleApplyCoupon} className="shrink-0 gap-1">
                    <Tag size={14} /> Apply
                  </Button>
                </div>

                <div className="space-y-2 text-sm border-y border-slate-800 py-3">
                  <div className="flex justify-between text-slate-400">
                    <span>Subtotal</span>
                    <span>{formatCurrency(subtotal)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-emerald-400">
                      <span>Discount ({appliedCoupon?.code})</span>
                      <span>-{formatCurrency(discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-extrabold text-slate-100 pt-1">
                    <span>Total</span>
                    <span>{formatCurrency(total)}</span>
                  </div>
                </div>

                <div className="space-y-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Shipping Address</p>
                  <Input
                    placeholder="Street Address"
                    value={address.street}
                    onChange={(e) => setAddress({ ...address, street: e.target.value })}
                    required
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      placeholder="City"
                      value={address.city}
                      onChange={(e) => setAddress({ ...address, city: e.target.value })}
                      required
                    />
                    <Input
                      placeholder="State"
                      value={address.state}
                      onChange={(e) => setAddress({ ...address, state: e.target.value })}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      placeholder="Postal Code"
                      value={address.postalCode}
                      onChange={(e) => setAddress({ ...address, postalCode: e.target.value })}
                      required
                    />
                    <Input
                      placeholder="Phone"
                      value={address.phone}
                      onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                      required
                    />
                  </div>

                  <Select
                    label="Payment Method"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    options={[
                      { value: 'card', label: 'Credit / Debit Card (Instant Mock Pay)' },
                      { value: 'upi', label: 'UPI (Instant Mock Pay)' },
                      { value: 'cod', label: 'Cash on Delivery' }
                    ]}
                  />
                </div>

                <Button type="submit" className="w-full py-2.5 gap-2" disabled={placingOrder}>
                  <CreditCard size={16} />
                  {placingOrder ? 'Processing...' : paymentMethod === 'cod' ? 'Place Order (COD)' : `Pay ${formatCurrency(total)} & Order`}
                </Button>
              </form>
            </Card>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Cart;
