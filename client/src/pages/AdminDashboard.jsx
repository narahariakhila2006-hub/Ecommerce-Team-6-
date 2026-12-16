import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Loader from '../components/Loader';
import { getOverview, getSalesPrediction } from '../services/analyticsService';
import { getLowStockProducts } from '../services/productService';
import { formatCurrency } from '../utils/formatters';
import { IndianRupee, Package, AlertTriangle, Users, TrendingUp, Boxes } from 'lucide-react';

const AdminDashboard = () => {
  const [overview, setOverview] = useState(null);
  const [prediction, setPrediction] = useState(null);
  const [lowStock, setLowStock] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [ovRes, predRes, lowRes] = await Promise.all([
          getOverview(),
          getSalesPrediction(),
          getLowStockProducts()
        ]);
        setOverview(ovRes.data);
        setPrediction(predRes.data);
        setLowStock(lowRes.data || []);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="py-20"><Loader /></div>
      </DashboardLayout>
    );
  }

  const maxRev = Math.max(1, ...(overview?.salesSeries || []).map((s) => s.revenue));

  const kpis = [
    { label: 'Total Revenue', value: formatCurrency(overview?.totalRevenue), icon: IndianRupee, color: 'text-emerald-400' },
    { label: 'Total Orders', value: overview?.totalOrders || 0, icon: Package, color: 'text-indigo-400' },
    { label: 'Low Stock Alerts', value: overview?.lowStockCount || 0, icon: AlertTriangle, color: 'text-amber-400' },
    { label: 'Inventory Value', value: formatCurrency(overview?.inventoryValue), icon: Boxes, color: 'text-sky-400' }
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">Admin Command Center</h1>
            <p className="text-sm text-slate-400 mt-1">Platform revenue, inventory health, commissions, and AI sales forecasts.</p>
          </div>
          <div className="flex gap-2">
            <Link to="/inventory/products"><Button size="sm">Manage Products</Button></Link>
            <Link to="/reports"><Button size="sm" variant="outline">View Reports</Button></Link>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {kpis.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <Card key={kpi.label}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">{kpi.label}</p>
                    <p className="text-2xl font-extrabold text-slate-100 mt-1">{kpi.value}</p>
                  </div>
                  <div className={`p-3 rounded-xl bg-slate-800/70 ${kpi.color}`}>
                    <Icon size={22} />
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        {/* Sales Trend + AI Sales Prediction */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card title="Recent Daily Revenue" subtitle="Last 7 active days" className="lg:col-span-2">
            {overview?.salesSeries?.length > 0 ? (
              <div className="space-y-3">
                {overview.salesSeries.map((pt) => (
                  <div key={pt.date} className="space-y-1">
                    <div className="flex justify-between text-xs text-slate-300">
                      <span>{pt.date}</span>
                      <span className="font-bold">{formatCurrency(pt.revenue)}</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500"
                        style={{ width: `${Math.max(6, Math.round((pt.revenue / maxRev) * 100))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">No sales recorded yet.</p>
            )}
          </Card>

          <Card title="Sales Forecast &amp; Payouts" subtitle="Moving-average prediction + 10% commission">
            <div className="space-y-4">
              <div className="p-3 rounded-lg bg-indigo-500/10 border border-indigo-500/20">
                <div className="flex items-center gap-2 text-xs text-indigo-300 font-semibold">
                  <TrendingUp size={15} /> Predicted Next 7 Days
                </div>
                <p className="text-2xl font-extrabold text-slate-100 mt-1">
                  {formatCurrency(prediction?.predictedNext7Days)}
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  30-day projection: {formatCurrency(prediction?.predictedNext30Days)}
                </p>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">Platform Commission (10%)</span>
                  <span className="font-bold text-emerald-400">{formatCurrency(overview?.platformCommission)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Seller Payouts Pool</span>
                  <span className="font-bold text-slate-200">{formatCurrency(overview?.sellerPayoutEstimate)}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-800 text-xs text-slate-400">
                  <span className="flex items-center gap-1"><Users size={13} /> Ecosystem</span>
                  <span>{overview?.totalUsers} Customers • {overview?.totalSellers} Sellers • {overview?.totalDeliveryPartners} Delivery</span>
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Low Stock Alert Table */}
        <Card title="Low Stock Alerts" subtitle="Products at or below reorder threshold">
          {lowStock.length === 0 ? (
            <p className="text-sm text-emerald-400">All inventory items are adequately stocked.</p>
          ) : (
            <div className="space-y-3">
              {lowStock.map((item) => (
                <div key={item._id} className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg bg-slate-800/40 border border-slate-800">
                  <div>
                    <p className="font-bold text-sm text-slate-100">{item.name}</p>
                    <p className="text-xs text-slate-400">SKU: {item.sku} • Warehouse: {item.warehouse?.name || 'N/A'}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant="danger">{item.stock} left (Reorder ≤ {item.reorderPoint})</Badge>
                    <Link to="/admin/purchases">
                      <Button size="sm" variant="secondary">Restock PO</Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default AdminDashboard;
