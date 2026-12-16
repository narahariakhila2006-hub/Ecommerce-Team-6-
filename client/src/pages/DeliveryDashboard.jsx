import React, { useState, useEffect, useCallback } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Input from '../components/Input';
import Modal from '../components/Modal';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { getOrders, updateOrderStatus } from '../services/orderService';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatStatusLabel, ORDER_STATUS_BADGE } from '../utils/formatters';
import { Truck, CheckCircle, RotateCcw } from 'lucide-react';

const DeliveryDashboard = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [otpModal, setOtpModal] = useState({ open: false, order: null, code: '' });
  const { showToast } = useToast();

  const loadAssigned = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getOrders({ limit: 50 });
      setOrders(res.data?.items || []);
    } catch {
      showToast('Failed to load assigned deliveries', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAssigned();
  }, [loadAssigned]);

  const handleStatusUpdate = async (orderId, orderStatus, deliveryCode = undefined) => {
    try {
      await updateOrderStatus(orderId, { orderStatus, deliveryCode });
      showToast(`Order updated to ${formatStatusLabel(orderStatus)}`);
      setOtpModal({ open: false, order: null, code: '' });
      loadAssigned();
    } catch (err) {
      showToast(err.response?.data?.message || 'Verification failed', 'error');
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">Delivery Partner Workspace</h1>
          <p className="text-sm text-slate-400 mt-1">Complete assigned deliveries with OTP verification and handle return pickups.</p>
        </div>

        {loading ? (
          <div className="py-16"><Loader /></div>
        ) : orders.length === 0 ? (
          <EmptyState icon={Truck} title="No deliveries assigned" description="Assigned customer orders will appear here." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {orders.map((order) => (
              <Card key={order._id}>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-slate-100">{order.orderNumber}</span>
                    <Badge variant={ORDER_STATUS_BADGE[order.orderStatus] || 'info'}>
                      {formatStatusLabel(order.orderStatus)}
                    </Badge>
                  </div>

                  <div className="text-xs text-slate-300 space-y-1 bg-slate-800/50 p-3 rounded-lg">
                    <p className="font-semibold text-indigo-300">Customer: {order.user?.name}</p>
                    <p>
                      {order.shippingAddress?.street}, {order.shippingAddress?.city}, {order.shippingAddress?.state} - {order.shippingAddress?.postalCode}
                    </p>
                    <p>Phone: {order.shippingAddress?.phone}</p>
                    <p>Payment: {order.paymentMethod?.toUpperCase()} ({order.paymentStatus}) • {formatCurrency(order.totalAmount)}</p>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    {['confirmed', 'packed', 'shipped'].includes(order.orderStatus) && (
                      <Button size="sm" onClick={() => handleStatusUpdate(order._id, 'out_for_delivery')} className="gap-1">
                        <Truck size={14} /> Mark Out for Delivery
                      </Button>
                    )}

                    {order.orderStatus === 'out_for_delivery' && (
                      <Button
                        size="sm"
                        variant="success"
                        onClick={() => setOtpModal({ open: true, order, code: '' })}
                        className="gap-1"
                      >
                        <CheckCircle size={14} /> Complete Delivery (OTP)
                      </Button>
                    )}

                    {order.orderStatus === 'return_requested' && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleStatusUpdate(order._id, 'returned')}
                        className="gap-1"
                      >
                        <RotateCcw size={14} /> Complete Return Pickup
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal
        isOpen={otpModal.open}
        onClose={() => setOtpModal({ open: false, order: null, code: '' })}
        title={`Verify Delivery (${otpModal.order?.orderNumber || ''})`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleStatusUpdate(otpModal.order._id, 'delivered', otpModal.code);
          }}
          className="space-y-4"
        >
          <p className="text-xs text-slate-400">
            Enter the 4-digit delivery verification code provided by the customer (demo OTP for seeded order SEZ-100402 is 7315).
          </p>
          <Input
            label="Customer Verification OTP"
            value={otpModal.code}
            onChange={(e) => setOtpModal({ ...otpModal, code: e.target.value })}
            placeholder="4-digit code"
            required
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOtpModal({ open: false, order: null, code: '' })}>
              Cancel
            </Button>
            <Button type="submit" variant="success">Confirm Delivery</Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

export default DeliveryDashboard;
