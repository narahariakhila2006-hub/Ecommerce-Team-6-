import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Loader from '../components/Loader';
import { getOverview } from '../services/analyticsService';
import { getLowStockProducts } from '../services/productService';
import { formatCurrency } from '../utils/formatters';
import { IndianRupee, Boxes, Package, AlertTriangle } from 'lucide-react';

const SellerDashboard = () => {
  const [overview, setOverview] = useState(null);
  const [lowStock, setLowStock] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [ovRes, lowRes] = await Promise.all([getOverview(), getLowStockProducts()]);
        setOverview(ovRes.data);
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

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">Seller Portal</h1>
            <p className="text-sm text-slate-400 mt-1">Track your store revenue, catalog stock levels, and fulfillment orders.</p>
          </div>
          <div className="flex gap-2">
            <Link to="/inventory/products"><Button size="sm">Manage My Products</Button></Link>
            <Link to="/orders"><Button size="sm" variant="outline">View Orders</Button></Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase text-slate-400">My Sales Revenue</p>
                <p className="text-2xl font-extrabold text-slate-100 mt-1">{formatCurrency(overview?.totalRevenue)}</p>
              </div>
              <IndianRupee className="text-emerald-400" size={24} />
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase text-slate-400">Active Products</p>
                <p className="text-2xl font-extrabold text-slate-100 mt-1">{overview?.totalProducts || 0}</p>
              </div>
              <Boxes className="text-indigo-400" size={24} />
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase text-slate-400">Store Orders</p>
                <p className="text-2xl font-extrabold text-slate-100 mt-1">{overview?.totalOrders || 0}</p>
              </div>
              <Package className="text-sky-400" size={24} />
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase text-slate-400">Low Stock Items</p>
                <p className="text-2xl font-extrabold text-slate-100 mt-1">{overview?.lowStockCount || 0}</p>
              </div>
              <AlertTriangle className="text-amber-400" size={24} />
            </div>
          </Card>
        </div>

        <Card title="Low Stock Warnings" subtitle="Items needing quick stock replenishment">
          {lowStock.length === 0 ? (
            <p className="text-sm text-emerald-400">All your products have healthy stock levels.</p>
          ) : (
            <div className="space-y-3">
              {lowStock.map((p) => (
                <div key={p._id} className="flex items-center justify-between p-3 rounded-lg bg-slate-800/40 border border-slate-800">
                  <div>
                    <p className="font-bold text-slate-100 text-sm">{p.name}</p>
                    <p className="text-xs text-slate-400">SKU: {p.sku}</p>
                  </div>
                  <Badge variant="danger">{p.stock} left (Min {p.reorderPoint})</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default SellerDashboard;
