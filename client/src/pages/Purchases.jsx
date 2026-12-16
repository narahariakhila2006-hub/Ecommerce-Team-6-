import React, { useState, useEffect, useCallback } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import Table from '../components/Table';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Input from '../components/Input';
import Select from '../components/Select';
import Modal from '../components/Modal';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import { getPurchases, createPurchase, receivePurchase } from '../services/purchaseService';
import { getSuppliers } from '../services/supplierService';
import { getWarehouses } from '../services/warehouseService';
import { getProducts } from '../services/productService';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/formatters';
import { Plus, PackageCheck } from 'lucide-react';

const Purchases = () => {
  const [purchases, setPurchases] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    supplier: '',
    warehouse: '',
    product: '',
    quantity: '10',
    unitCost: '1000',
    notes: '',
    receiveImmediately: false
  });
  const { showToast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getPurchases({ page, limit: 10 });
      setPurchases(res.data?.items || []);
      setTotalPages(res.data?.pages || 1);
    } catch {
      showToast('Failed to load purchase orders', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    Promise.all([getSuppliers({ limit: 50 }), getWarehouses({ limit: 50 }), getProducts({ limit: 50, includeInactive: 'true' })])
      .then(([s, w, p]) => {
        setSuppliers(s.data?.items || []);
        setWarehouses(w.data?.items || []);
        setProducts(p.data?.items || []);
      })
      .catch(() => {});
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await createPurchase({
        supplier: form.supplier,
        warehouse: form.warehouse,
        items: [{ product: form.product, quantity: Number(form.quantity), unitCost: Number(form.unitCost) }],
        notes: form.notes,
        receiveImmediately: form.receiveImmediately
      });
      setModalOpen(false);
      showToast('Purchase order created');
      load();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to create purchase order', 'error');
    }
  };

  const handleReceive = async (id) => {
    try {
      await receivePurchase(id);
      showToast('Stock received & inventory incremented!');
      load();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to receive purchase', 'error');
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">Supplier Purchases</h1>
            <p className="text-sm text-slate-400 mt-1">Record supplier purchase orders and automatically restock warehouses upon receipt.</p>
          </div>
          <Button onClick={() => setModalOpen(true)} className="gap-1.5">
            <Plus size={16} /> New Purchase Order
          </Button>
        </div>

        {loading ? (
          <div className="py-16"><Loader /></div>
        ) : (
          <>
            <Table
              headers={['PO Number', 'Supplier', 'Warehouse', 'Items', 'Total Cost', 'Status', 'Action']}
              data={purchases}
              renderRow={(po) => (
                <tr key={po._id} className="hover:bg-slate-800/30 text-sm">
                  <td className="px-6 py-4 font-mono font-bold text-indigo-400">{po.purchaseNumber}</td>
                  <td className="px-6 py-4 text-slate-200">{po.supplier?.company || '-'}</td>
                  <td className="px-6 py-4 text-slate-400 text-xs">{po.warehouse?.code || '-'}</td>
                  <td className="px-6 py-4 text-xs text-slate-300">
                    {po.items?.map((i, idx) => (
                      <div key={idx}>{i.quantity}x {i.product?.name}</div>
                    ))}
                  </td>
                  <td className="px-6 py-4 font-bold text-slate-100">{formatCurrency(po.totalCost)}</td>
                  <td className="px-6 py-4">
                    <Badge variant={po.status === 'received' ? 'success' : po.status === 'ordered' ? 'warning' : 'danger'}>
                      {po.status}
                    </Badge>
                  </td>
                  <td className="px-6 py-4">
                    {po.status === 'ordered' && (
                      <Button size="sm" variant="success" onClick={() => handleReceive(po._id)} className="gap-1">
                        <PackageCheck size={14} /> Receive Stock
                      </Button>
                    )}
                  </td>
                </tr>
              )}
            />
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Create Supplier Purchase Order">
        <form onSubmit={handleCreate} className="space-y-4">
          <Select
            label="Supplier"
            value={form.supplier}
            onChange={(e) => setForm({ ...form, supplier: e.target.value })}
            options={suppliers.map((s) => ({ value: s._id, label: s.company }))}
            required
          />
          <Select
            label="Destination Warehouse"
            value={form.warehouse}
            onChange={(e) => setForm({ ...form, warehouse: e.target.value })}
            options={warehouses.map((w) => ({ value: w._id, label: `${w.name} (${w.code})` }))}
            required
          />
          <Select
            label="Product"
            value={form.product}
            onChange={(e) => setForm({ ...form, product: e.target.value })}
            options={products.map((p) => ({ value: p._id, label: `${p.name} (${p.sku})` }))}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Quantity" type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} required />
            <Input label="Unit Cost (₹)" type="number" value={form.unitCost} onChange={(e) => setForm({ ...form, unitCost: e.target.value })} required />
          </div>
          <Input label="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          <label className="flex items-center gap-2 text-sm text-slate-300">
            <input
              type="checkbox"
              checked={form.receiveImmediately}
              onChange={(e) => setForm({ ...form, receiveImmediately: e.target.checked })}
            />
            Mark as received immediately (adds stock now)
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Create PO</Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

export default Purchases;
