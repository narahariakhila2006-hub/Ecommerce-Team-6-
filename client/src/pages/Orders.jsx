import React, { useState, useEffect, useCallback } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Select from '../components/Select';
import SearchBar from '../components/SearchBar';
import Pagination from '../components/Pagination';
import Modal from '../components/Modal';
import Textarea from '../components/Textarea';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { getOrders, payOrder, updateOrderStatus, cancelOrder, requestReturn } from '../services/orderService';
import { getUsers } from '../services/userService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatStatusLabel, ORDER_STATUS_BADGE, PAYMENT_STATUS_BADGE } from '../utils/formatters';
import { Package, CreditCard, RotateCcw, XCircle, Truck } from 'lucide-react';

const Orders = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [orders, setOrders] = useState([]);
  const [deliveryPartners, setDeliveryPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [returnModal, setReturnModal] = useState({ open: false, orderId: '', reason: '' });
  const [manageModal, setManageModal] = useState({ open: false, order: null, orderStatus: '', deliveryPartner: '' });

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getOrders({
        page,
        limit: 8,
        search: search || undefined,
        status: statusFilter || undefined
      });
      setOrders(res.data?.items || []);
      setTotalPages(res.data?.pages || 1);
    } catch {
      showToast('Failed to load orders', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, showToast]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    if (user?.role === 'admin') {
      getUsers({ role: 'delivery', limit: 50 })
        .then((res) => setDeliveryPartners(res.data?.items || []))
        .catch(() => {});
    }
  }, [user]);

  const handleMockPay = async (orderId) => {
    try {
      await payOrder(orderId);
      showToast('Payment completed (mock gateway)');
      loadOrders();
    } catch (err) {
      showToast(err.response?.data?.message || 'Payment failed', 'error');
    }
  };

  const handleCancel = async (orderId) => {
    try {
      await cancelOrder(orderId, { reason: 'Cancelled by user' });
      showToast('Order cancelled & inventory restored', 'info');
      loadOrders();
    } catch (err) {
      showToast(err.response?.data?.message || 'Cannot cancel order', 'error');
    }
  };

  const handleRequestReturn = async (e) => {
    e.preventDefault();
    try {
      await requestReturn(returnModal.orderId, { reason: returnModal.reason });
      setReturnModal({ open: false, orderId: '', reason: '' });
      showToast('Return request submitted');
      loadOrders();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not request return', 'error');
    }
  };

  const handleUpdateOrder = async (e) => {
    e.preventDefault();
    try {
      await updateOrderStatus(manageModal.order._id, {
        orderStatus: manageModal.orderStatus,
        deliveryPartner: manageModal.deliveryPartner || undefined
      });
      setManageModal({ open: false, order: null, orderStatus: '', deliveryPartner: '' });
      showToast('Order updated');
      loadOrders();
    } catch (err) {
      showToast(err.response?.data?.message || 'Update failed', 'error');
    }
  };

  const statusOptions = user?.role === 'seller'
    ? [
        { value: 'confirmed', label: 'Confirmed' },
        { value: 'packed', label: 'Packed' },
        { value: 'shipped', label: 'Shipped' }
      ]
    : [
        { value: 'pending', label: 'Pending' },
        { value: 'confirmed', label: 'Confirmed' },
        { value: 'packed', label: 'Packed' },
        { value: 'shipped', label: 'Shipped' },
        { value: 'out_for_delivery', label: 'Out for Delivery' },
        { value: 'delivered', label: 'Delivered' },
        { value: 'returned', label: 'Returned (Restock)' }
      ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">
            {user?.role === 'user' ? 'My Orders & Tracking' : 'Order Management'}
          </h1>
          <p className="text-sm text-slate-400 mt-1">Track fulfillment stages, payments, delivery verification codes, and returns.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <SearchBar
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search order #..."
            className="sm:col-span-2"
          />
          <Select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            placeholder="All Statuses"
            options={[
              { value: 'pending', label: 'Pending' },
              { value: 'confirmed', label: 'Confirmed' },
              { value: 'packed', label: 'Packed' },
              { value: 'shipped', label: 'Shipped' },
              { value: 'out_for_delivery', label: 'Out for Delivery' },
              { value: 'delivered', label: 'Delivered' },
              { value: 'return_requested', label: 'Return Requested' },
              { value: 'returned', label: 'Returned' },
              { value: 'cancelled', label: 'Cancelled' }
            ]}
          />
        </div>

        {loading ? (
          <div className="py-16"><Loader /></div>
        ) : orders.length === 0 ? (
          <EmptyState icon={Package} title="No orders found" description="Orders will appear here once placed." />
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <Card key={order._id}>
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4 mb-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-extrabold text-slate-100">{order.orderNumber}</span>
                      <Badge variant={ORDER_STATUS_BADGE[order.orderStatus] || 'info'}>
                        {formatStatusLabel(order.orderStatus)}
                      </Badge>
                      <Badge variant={PAYMENT_STATUS_BADGE[order.paymentStatus] || 'warning'}>
                        {formatStatusLabel(order.paymentStatus)}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-400">
                      Placed on {new Date(order.createdAt).toLocaleString()}
                      {order.user?.name && user?.role !== 'user' ? ` • Customer: ${order.user.name}` : ''}
                      {order.deliveryPartner?.name ? ` • Partner: ${order.deliveryPartner.name}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-lg font-extrabold text-indigo-400 mr-2">
                      {formatCurrency(order.totalAmount)}
                    </span>

                    {order.paymentStatus === 'pending' && order.orderStatus !== 'cancelled' && (
                      <Button size="sm" variant="success" onClick={() => handleMockPay(order._id)} className="gap-1">
                        <CreditCard size={14} /> Pay Now
                      </Button>
                    )}

                    {['pending', 'confirmed', 'packed'].includes(order.orderStatus) && (user?.role === 'user' || user?.role === 'admin') && (
                      <Button size="sm" variant="danger" onClick={() => handleCancel(order._id)} className="gap-1">
                        <XCircle size={14} /> Cancel
                      </Button>
                    )}

                    {order.orderStatus === 'delivered' && user?.role === 'user' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setReturnModal({ open: true, orderId: order._id, reason: '' })}
                        className="gap-1"
                      >
                        <RotateCcw size={14} /> Return
                      </Button>
                    )}

                    {(user?.role === 'admin' || user?.role === 'seller') && !['cancelled', 'returned'].includes(order.orderStatus) && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          setManageModal({
                            open: true,
                            order,
                            orderStatus: order.orderStatus,
                            deliveryPartner: order.deliveryPartner?._id || ''
                          })
                        }
                        className="gap-1"
                      >
                        <Truck size={14} /> Manage
                      </Button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="space-y-1.5">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between text-slate-300">
                        <span>{item.quantity}x {item.name} {item.variant ? `(${item.variant})` : ''}</span>
                        <span className="font-semibold">{formatCurrency(item.price * item.quantity)}</span>
                      </div>
                    ))}
                    {order.transactionId && (
                      <p className="text-xs text-slate-500 pt-1">Txn ID: {order.transactionId}</p>
                    )}
                  </div>

                  <div className="text-xs text-slate-400 space-y-1 bg-slate-800/40 p-3 rounded-lg">
                    <p className="font-semibold text-slate-300">Delivery Address</p>
                    <p>
                      {order.shippingAddress?.street}, {order.shippingAddress?.city}, {order.shippingAddress?.state} - {order.shippingAddress?.postalCode}
                    </p>
                    <p>Phone: {order.shippingAddress?.phone}</p>
                    {user?.role === 'user' && order.deliveryCode && !['delivered', 'cancelled'].includes(order.orderStatus) && (
                      <p className="text-indigo-400 font-bold pt-1">
                        Delivery Verification OTP: {order.deliveryCode}
                      </p>
                    )}
                    {order.returnReason && (
                      <p className="text-amber-400">Return Reason: {order.returnReason}</p>
                    )}
                  </div>
                </div>
              </Card>
            ))}
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
          </div>
        )}
      </div>

      {/* Return Modal */}
      <Modal
        isOpen={returnModal.open}
        onClose={() => setReturnModal({ open: false, orderId: '', reason: '' })}
        title="Request Order Return"
      >
        <form onSubmit={handleRequestReturn} className="space-y-4">
          <Textarea
            label="Reason for Return"
            value={returnModal.reason}
            onChange={(e) => setReturnModal({ ...returnModal, reason: e.target.value })}
            placeholder="Describe the issue (e.g., damaged item, wrong size)..."
            required
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setReturnModal({ open: false, orderId: '', reason: '' })}>
              Cancel
            </Button>
            <Button type="submit">Submit Return Request</Button>
          </div>
        </form>
      </Modal>

      {/* Admin / Seller Order Status Modal */}
      <Modal
        isOpen={manageModal.open}
        onClose={() => setManageModal({ open: false, order: null, orderStatus: '', deliveryPartner: '' })}
        title={`Update Order ${manageModal.order?.orderNumber || ''}`}
      >
        <form onSubmit={handleUpdateOrder} className="space-y-4">
          <Select
            label="Order Status"
            value={manageModal.orderStatus}
            onChange={(e) => setManageModal({ ...manageModal, orderStatus: e.target.value })}
            options={statusOptions}
          />
          {user?.role === 'admin' && (
            <Select
              label="Assign Delivery Partner"
              value={manageModal.deliveryPartner}
              onChange={(e) => setManageModal({ ...manageModal, deliveryPartner: e.target.value })}
              placeholder="Unassigned"
              options={deliveryPartners.map((d) => ({ value: d._id, label: `${d.name} (${d.email})` }))}
            />
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setManageModal({ open: false, order: null, orderStatus: '', deliveryPartner: '' })}
            >
              Cancel
            </Button>
            <Button type="submit">Save Order Update</Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

export default Orders;
