import React, { useState, useEffect, useCallback } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import Table from '../components/Table';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Input from '../components/Input';
import Select from '../components/Select';
import Textarea from '../components/Textarea';
import SearchBar from '../components/SearchBar';
import Pagination from '../components/Pagination';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Loader from '../components/Loader';
import {
  getProducts,
  createProduct,
  updateProduct,
  adjustProductStock,
  deleteProduct
} from '../services/productService';
import { getCategories } from '../services/categoryService';
import { getWarehouses } from '../services/warehouseService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { resolveImageUrl, formatCurrency } from '../utils/formatters';
import { Plus, Edit, Trash2, ArrowUpDown } from 'lucide-react';

const INITIAL_FORM = {
  name: '',
  sku: '',
  barcode: '',
  description: '',
  price: '',
  discountPrice: '',
  category: '',
  warehouse: '',
  stock: '0',
  reorderPoint: '10',
  image: ''
};

const ProductsManage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [stockModal, setStockModal] = useState({ open: false, product: null, quantityChange: '', note: '' });
  const [confirmDelete, setConfirmDelete] = useState({ open: false, id: null });

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getProducts({
        page,
        limit: 10,
        search: search || undefined,
        includeInactive: 'true',
        seller: user?.role === 'seller' ? user._id : undefined
      });
      setProducts(res.data?.items || []);
      setTotalPages(res.data?.pages || 1);
    } catch {
      showToast('Failed to load inventory products', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, user, showToast]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    Promise.all([getCategories(), getWarehouses()])
      .then(([catRes, whRes]) => {
        setCategories(catRes.data?.items || []);
        setWarehouses(whRes.data?.items || []);
      })
      .catch(() => {});
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(INITIAL_FORM);
    setImageFile(null);
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditingId(p._id);
    setForm({
      name: p.name || '',
      sku: p.sku || '',
      barcode: p.barcode || '',
      description: p.description || '',
      price: String(p.price ?? ''),
      discountPrice: p.discountPrice ? String(p.discountPrice) : '',
      category: p.category?._id || '',
      warehouse: p.warehouse?._id || '',
      stock: String(p.stock ?? 0),
      reorderPoint: String(p.reorderPoint ?? 10),
      image: p.image || ''
    });
    setImageFile(null);
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (editingId && k === 'stock') return; // stock adjusted separately
        fd.append(k, v);
      });
      if (imageFile) {
        fd.append('image', imageFile);
      }

      if (editingId) {
        await updateProduct(editingId, fd);
        showToast('Product updated');
      } else {
        await createProduct(fd);
        showToast('Product created');
      }
      setModalOpen(false);
      loadProducts();
    } catch (err) {
      showToast(err.response?.data?.message || 'Save failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdjustStock = async (e) => {
    e.preventDefault();
    try {
      await adjustProductStock(stockModal.product._id, {
        quantityChange: Number(stockModal.quantityChange),
        note: stockModal.note || 'Manual adjustment'
      });
      setStockModal({ open: false, product: null, quantityChange: '', note: '' });
      showToast('Stock updated & logged');
      loadProducts();
    } catch (err) {
      showToast(err.response?.data?.message || 'Stock adjustment failed', 'error');
    }
  };

  const handleDelete = async () => {
    try {
      await deleteProduct(confirmDelete.id);
      setConfirmDelete({ open: false, id: null });
      showToast('Product deleted', 'info');
      loadProducts();
    } catch (err) {
      showToast(err.response?.data?.message || 'Delete failed', 'error');
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">Products &amp; Inventory</h1>
            <p className="text-sm text-slate-400 mt-1">Manage catalog items, barcodes, warehouses, and stock levels.</p>
          </div>
          <Button onClick={openCreate} className="gap-1.5">
            <Plus size={16} /> Add Product
          </Button>
        </div>

        <SearchBar
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search by name, SKU, or barcode..."
        />

        {loading ? (
          <div className="py-16"><Loader /></div>
        ) : (
          <>
            <Table
              headers={['Product', 'SKU / Barcode', 'Price', 'Stock', 'Warehouse', 'Actions']}
              data={products}
              emptyMessage="No products found."
              renderRow={(p) => (
                <tr key={p._id} className="hover:bg-slate-800/30">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={resolveImageUrl(p.image)}
                        alt={p.name}
                        className="h-10 w-10 rounded-lg object-cover bg-slate-800"
                      />
                      <div>
                        <p className="font-bold text-sm text-slate-100">{p.name}</p>
                        <p className="text-xs text-slate-400">{p.category?.name}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-300 font-mono">
                    <div>{p.sku}</div>
                    {p.barcode && <div className="text-slate-500">{p.barcode}</div>}
                  </td>
                  <td className="px-6 py-4 text-sm font-semibold text-slate-200">
                    {formatCurrency(p.discountPrice || p.price)}
                  </td>
                  <td className="px-6 py-4">
                    <Badge variant={p.stock <= 0 ? 'danger' : p.stock <= p.reorderPoint ? 'warning' : 'success'}>
                      {p.stock} units
                    </Badge>
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-400">{p.warehouse?.code || '-'}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setStockModal({ open: true, product: p, quantityChange: '', note: '' })}
                        title="Adjust Stock"
                      >
                        <ArrowUpDown size={14} />
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => openEdit(p)}>
                        <Edit size={14} />
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => setConfirmDelete({ open: true, id: p._id })}>
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </td>
                </tr>
              )}
            />
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Product' : 'Add New Product'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Product Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <Input label="SKU" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} required />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Barcode Number" value={form.barcode} onChange={(e) => setForm({ ...form, barcode: e.target.value })} placeholder="8901234560999" />
            <Select
              label="Category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              options={categories.map((c) => ({ value: c._id, label: c.name }))}
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input label="Price (₹)" type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
            <Input label="Discount Price (₹)" type="number" value={form.discountPrice} onChange={(e) => setForm({ ...form, discountPrice: e.target.value })} />
            <Select
              label="Warehouse"
              value={form.warehouse}
              onChange={(e) => setForm({ ...form, warehouse: e.target.value })}
              options={warehouses.map((w) => ({ value: w._id, label: `${w.name} (${w.code})` }))}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {!editingId && (
              <Input label="Initial Stock" type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} required />
            )}
            <Input label="Reorder Point (Low Stock Alert)" type="number" value={form.reorderPoint} onChange={(e) => setForm({ ...form, reorderPoint: e.target.value })} />
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Upload Image (or URL below)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                className="text-xs text-slate-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-indigo-600 file:text-white"
              />
            </div>
          </div>
          <Input label="Image URL (optional)" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} />
          <Textarea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={submitting}>{submitting ? 'Saving...' : 'Save Product'}</Button>
          </div>
        </form>
      </Modal>

      {/* Adjust Stock Modal */}
      <Modal
        isOpen={stockModal.open}
        onClose={() => setStockModal({ open: false, product: null, quantityChange: '', note: '' })}
        title={`Adjust Stock: ${stockModal.product?.name || ''}`}
      >
        <form onSubmit={handleAdjustStock} className="space-y-4">
          <p className="text-xs text-slate-400">
            Current Stock: <strong className="text-slate-200">{stockModal.product?.stock}</strong>. Enter a positive number to add stock or negative number to deduct.
          </p>
          <Input
            label="Quantity Change (+/-)"
            type="number"
            value={stockModal.quantityChange}
            onChange={(e) => setStockModal({ ...stockModal, quantityChange: e.target.value })}
            placeholder="e.g. 15 or -3"
            required
          />
          <Input
            label="Reason / Note"
            value={stockModal.note}
            onChange={(e) => setStockModal({ ...stockModal, note: e.target.value })}
            placeholder="Cycle count adjustment"
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setStockModal({ open: false, product: null, quantityChange: '', note: '' })}>Cancel</Button>
            <Button type="submit">Apply Adjustment</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={confirmDelete.open}
        title="Delete Product?"
        message="This will permanently remove the product from the catalog."
        confirmText="Delete"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete({ open: false, id: null })}
      />
    </DashboardLayout>
  );
};

export default ProductsManage;
