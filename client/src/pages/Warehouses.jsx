import React, { useState, useEffect, useCallback } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import Table from '../components/Table';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Input from '../components/Input';
import SearchBar from '../components/SearchBar';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Loader from '../components/Loader';
import { getWarehouses, createWarehouse, updateWarehouse, deleteWarehouse } from '../services/warehouseService';
import { useToast } from '../context/ToastContext';
import { Plus, Edit, Trash2 } from 'lucide-react';

const EMPTY = { name: '', code: '', location: '', contactPhone: '', capacity: '1000', isActive: true };

const Warehouses = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [confirmDelete, setConfirmDelete] = useState({ open: false, id: null });
  const { showToast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getWarehouses({ search: search || undefined });
      setItems(res.data?.items || []);
    } catch {
      showToast('Failed to load warehouses', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form, capacity: Number(form.capacity) || 0 };
      if (editing) {
        await updateWarehouse(editing, payload);
        showToast('Warehouse updated');
      } else {
        await createWarehouse(payload);
        showToast('Warehouse created');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      showToast(err.response?.data?.message || 'Save failed', 'error');
    }
  };

  const handleDelete = async () => {
    try {
      await deleteWarehouse(confirmDelete.id);
      setConfirmDelete({ open: false, id: null });
      showToast('Warehouse deleted', 'info');
      load();
    } catch {
      showToast('Delete failed', 'error');
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">Warehouses</h1>
            <p className="text-sm text-slate-400 mt-1">Manage multiple storage and fulfillment locations.</p>
          </div>
          <Button
            onClick={() => {
              setEditing(null);
              setForm(EMPTY);
              setModalOpen(true);
            }}
            className="gap-1.5"
          >
            <Plus size={16} /> Add Warehouse
          </Button>
        </div>

        <SearchBar value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search warehouse name, code, city..." />

        {loading ? (
          <div className="py-16"><Loader /></div>
        ) : (
          <Table
            headers={['Code', 'Warehouse Name', 'Location', 'Capacity', 'Status', 'Actions']}
            data={items}
            renderRow={(w) => (
              <tr key={w._id} className="hover:bg-slate-800/30 text-sm">
                <td className="px-6 py-4 font-mono text-indigo-400 font-bold">{w.code}</td>
                <td className="px-6 py-4 font-bold text-slate-100">{w.name}</td>
                <td className="px-6 py-4 text-slate-400">{w.location}</td>
                <td className="px-6 py-4 text-slate-300">{w.capacity} units</td>
                <td className="px-6 py-4">
                  <Badge variant={w.isActive ? 'success' : 'secondary'}>{w.isActive ? 'Active' : 'Inactive'}</Badge>
                </td>
                <td className="px-6 py-4">
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setEditing(w._id);
                        setForm({
                          name: w.name,
                          code: w.code,
                          location: w.location,
                          contactPhone: w.contactPhone || '',
                          capacity: String(w.capacity || 0),
                          isActive: w.isActive
                        });
                        setModalOpen(true);
                      }}
                    >
                      <Edit size={14} />
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => setConfirmDelete({ open: true, id: w._id })}>
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </td>
              </tr>
            )}
          />
        )}
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Warehouse' : 'Add Warehouse'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input label="Warehouse Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <Input label="Code" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="WH-DEL" required />
          </div>
          <Input label="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} required />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Phone" value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} />
            <Input label="Capacity" type="number" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Warehouse</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={confirmDelete.open}
        title="Delete Warehouse?"
        message="This will remove the warehouse record."
        confirmText="Delete"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete({ open: false, id: null })}
      />
    </DashboardLayout>
  );
};

export default Warehouses;
