import React, { useState, useEffect } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { getNotifications, markNotificationRead, markAllNotificationsRead } from '../services/notificationService';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { Bell, CheckCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

const Notifications = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const { refreshNotificationsCount } = useCart();
  const { showToast } = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const res = await getNotifications();
      setItems(res.data?.items || []);
    } catch {
      showToast('Failed to load notifications', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleMarkRead = async (id) => {
    try {
      await markNotificationRead(id);
      setItems((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      refreshNotificationsCount();
    } catch {
      showToast('Could not mark notification read', 'error');
    }
  };

  const handleMarkAll = async () => {
    try {
      await markAllNotificationsRead();
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      refreshNotificationsCount();
      showToast('All notifications marked as read');
    } catch {
      showToast('Action failed', 'error');
    }
  };

  const typeBadge = {
    low_stock: 'danger',
    order: 'info',
    delivery: 'warning',
    system: 'secondary'
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-4xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">Notifications</h1>
            <p className="text-sm text-slate-400 mt-1">Real-time inventory alerts, order updates, and delivery assignments.</p>
          </div>
          {items.some((i) => !i.isRead) && (
            <Button variant="outline" size="sm" onClick={handleMarkAll} className="gap-1.5">
              <CheckCheck size={15} /> Mark All Read
            </Button>
          )}
        </div>

        {loading ? (
          <div className="py-16"><Loader /></div>
        ) : items.length === 0 ? (
          <EmptyState icon={Bell} title="No notifications yet" description="You are all caught up." />
        ) : (
          <Card>
            <div className="divide-y divide-slate-800">
              {items.map((n) => (
                <div
                  key={n._id}
                  className={`py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    n.isRead ? 'opacity-65' : ''
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant={typeBadge[n.type] || 'info'}>{n.type.replace('_', ' ')}</Badge>
                      <h4 className="text-sm font-bold text-slate-100">{n.title}</h4>
                      {!n.isRead && <span className="h-2 w-2 rounded-full bg-indigo-500" />}
                    </div>
                    <p className="text-sm text-slate-400">{n.message}</p>
                    <p className="text-xs text-slate-500">{new Date(n.createdAt).toLocaleString()}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {n.link && (
                      <Link to={n.link}>
                        <Button size="sm" variant="secondary">View</Button>
                      </Link>
                    )}
                    {!n.isRead && (
                      <Button size="sm" variant="outline" onClick={() => handleMarkRead(n._id)}>
                        Mark Read
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Notifications;
