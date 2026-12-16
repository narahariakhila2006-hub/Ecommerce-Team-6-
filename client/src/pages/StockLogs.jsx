import React, { useState, useEffect, useCallback } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import Table from '../components/Table';
import Select from '../components/Select';
import Badge from '../components/Badge';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import { getStockLogs } from '../services/stockLogService';
import { useToast } from '../context/ToastContext';

const TYPE_VARIANT = {
  sale: 'info',
  purchase: 'success',
  return: 'warning',
  cancel: 'secondary',
  adjustment: 'primary'
};

const StockLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [changeType, setChangeType] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const { showToast } = useToast();

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getStockLogs({ page, limit: 12, changeType: changeType || undefined });
      setLogs(res.data?.items || []);
      setTotalPages(res.data?.pages || 1);
    } catch {
      showToast('Failed to load stock logs', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, changeType, showToast]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">Inventory Stock Logs</h1>
            <p className="text-sm text-slate-400 mt-1">Complete audit trail of sales, supplier purchases, returns, and manual adjustments.</p>
          </div>
          <div className="w-56">
            <Select
              value={changeType}
              onChange={(e) => { setChangeType(e.target.value); setPage(1); }}
              placeholder="All Movement Types"
              options={[
                { value: 'sale', label: 'Sale' },
                { value: 'purchase', label: 'Purchase' },
                { value: 'return', label: 'Return' },
                { value: 'cancel', label: 'Cancel' },
                { value: 'adjustment', label: 'Adjustment' }
              ]}
            />
          </div>
        </div>

        {loading ? (
          <div className="py-16"><Loader /></div>
        ) : (
          <>
            <Table
              headers={['Date', 'Product', 'Type', 'Change', 'Stock (Before → After)', 'Reference / Note']}
              data={logs}
              emptyMessage="No stock movement logs yet."
              renderRow={(log) => (
                <tr key={log._id} className="hover:bg-slate-800/30 text-sm">
                  <td className="px-6 py-3.5 text-xs text-slate-400">{new Date(log.createdAt).toLocaleString()}</td>
                  <td className="px-6 py-3.5">
                    <p className="font-semibold text-slate-200">{log.product?.name || 'Product'}</p>
                    <p className="text-xs text-slate-500 font-mono">{log.product?.sku}</p>
                  </td>
                  <td className="px-6 py-3.5">
                    <Badge variant={TYPE_VARIANT[log.changeType] || 'info'}>{log.changeType}</Badge>
                  </td>
                  <td className={`px-6 py-3.5 font-bold ${log.quantityChange >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {log.quantityChange >= 0 ? `+${log.quantityChange}` : log.quantityChange}
                  </td>
                  <td className="px-6 py-3.5 text-xs text-slate-300">
                    {log.previousStock} → <span className="font-bold text-slate-100">{log.newStock}</span>
                  </td>
                  <td className="px-6 py-3.5 text-xs text-slate-400">
                    {log.referenceId && <span className="font-mono text-indigo-400 mr-1.5">{log.referenceId}</span>}
                    {log.note}
                  </td>
                </tr>
              )}
            />
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default StockLogs;
