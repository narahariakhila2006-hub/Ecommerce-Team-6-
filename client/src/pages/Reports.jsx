import React, { useState, useEffect } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Loader from '../components/Loader';
import { getReports, getSalesPrediction } from '../services/analyticsService';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../utils/formatters';
import { BarChart3, TrendingUp } from 'lucide-react';

const Reports = () => {
  const { user } = useAuth();
  const [period, setPeriod] = useState('weekly');
  const [report, setReport] = useState(null);
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const repRes = await getReports(period);
        setReport(repRes.data);
        if (user?.role === 'admin') {
          const predRes = await getSalesPrediction();
          setPrediction(predRes.data);
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [period, user]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">Sales &amp; Stock Reports</h1>
            <p className="text-sm text-slate-400 mt-1">Daily, weekly, and monthly inventory movement and revenue summaries.</p>
          </div>
          <div className="flex gap-2">
            {['daily', 'weekly', 'monthly'].map((p) => (
              <Button
                key={p}
                size="sm"
                variant={period === p ? 'primary' : 'outline'}
                onClick={() => setPeriod(p)}
                className="capitalize"
              >
                {p}
              </Button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="py-16"><Loader /></div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <p className="text-xs font-bold uppercase text-slate-400">Period Revenue ({report?.period})</p>
                <p className="text-2xl font-extrabold text-emerald-400 mt-1">{formatCurrency(report?.periodRevenue)}</p>
              </Card>
              <Card>
                <p className="text-xs font-bold uppercase text-slate-400">Orders Processed</p>
                <p className="text-2xl font-extrabold text-indigo-400 mt-1">{report?.ordersCount || 0}</p>
              </Card>
              <Card>
                <p className="text-xs font-bold uppercase text-slate-400">Units Sold vs Purchased</p>
                <p className="text-2xl font-extrabold text-slate-100 mt-1">
                  {report?.stockSummary?.sale || 0} / {report?.stockSummary?.purchase || 0}
                </p>
              </Card>
            </div>

            <Card title="Inventory Movement Summary" subtitle={`Last ${report?.days} day(s)`}>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {Object.entries(report?.stockSummary || {}).map(([type, qty]) => (
                  <div key={type} className="p-3 rounded-lg bg-slate-800/50 border border-slate-800 text-center">
                    <p className="text-xs uppercase font-bold text-slate-400">{type}</p>
                    <p className="text-xl font-extrabold text-slate-100 mt-1">{qty}</p>
                  </div>
                ))}
              </div>
            </Card>

            {prediction && (
              <Card title="Restock Forecast Suggestions" subtitle="Products projected to run low based on 30-day sales velocity">
                {prediction.restockSuggestions?.length === 0 ? (
                  <p className="text-sm text-emerald-400">No urgent restock predictions.</p>
                ) : (
                  <div className="space-y-2">
                    {prediction.restockSuggestions.map((s) => (
                      <div key={s._id} className="flex flex-wrap items-center justify-between p-3 rounded-lg bg-slate-800/40 border border-slate-800">
                        <div className="flex items-center gap-2">
                          <TrendingUp size={16} className="text-amber-400" />
                          <span className="font-bold text-sm text-slate-100">{s.name}</span>
                          <span className="text-xs text-slate-500 font-mono">({s.sku})</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          <Badge variant="warning">Stock: {s.stock} / Min: {s.reorderPoint}</Badge>
                          <span className="text-slate-400">Sold (30d): {s.soldLast30Days}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Reports;
