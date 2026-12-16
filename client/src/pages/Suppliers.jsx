import React, { useState, useEffect, useCallback } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import Table from '../components/Table';
import Button from '../components/Button';
import Input from '../components/Input';
import SearchBar from '../components/SearchBar';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Loader from '../components/Loader';
import { getSuppliers, createSupplier, updateSupplier, deleteSupplier } from '../services/supplierService';
import { useToast } from '../context/ToastContext';
import { Plus, Edit, Trash2 } from 'lucide-react';

const EMPTY = { name: '', company: '', email: '', phone: '', address: '' };

const Suppliers = () => {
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
      const res = await getSuppliers({ search: search || undefined });
      setItems(res.data?.items || []);
    } catch {
      showToast('Failed to load suppliers', 'error');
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
      if (editing) {
        await updateSupplier(editing, form);
        showToast('Supplier updated');
      } else {
        await createSupplier(form);
        showToast('Supplier added');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      showToast(err.response?.data?.message || 'Save failed', 'error');
    }
  };

  const handleDelete = async () => {
    try {
      await deleteSupplier(confirmDelete.id);
      setConfirmDelete({ open: false, id: null });
      showToast('Supplier deleted', 'info');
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
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">Suppliers</h1>
            <p className="text-sm text-slate-400 mt-1">Manage vendor contacts and wholesale procurement partners.</p>
          </div>
          <Button
            onClick={() => {
              setEditing(null);
              setForm(EMPTY);
              setModalOpen(true);
            }}
            className="gap-1.5"
          >
            <Plus size={16} /> Add Supplier
          </Button>
        </div>

        <SearchBar value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search supplier or company..." />

        {loading ? (
          <div className="py-16"><Loader /></div>
        ) : (
          <Table
            headers={['Company', 'Contact Person', 'Email', 'Phone', 'Address', 'Actions']}
            data={items}
            renderRow={(s) => (
              <tr key={s._id} className="hover:bg-slate-800/30 text-sm">
                <td className="px-6 py-4 font-bold text-slate-100">{s.company}</td>
                <td className="px-6 py-4 text-slate-300">{s.name}</td>
                <td className="px-6 py-4 text-slate-400">{s.email}</td>
                <td className="px-6 py-4 text-slate-400">{s.phone}</td>
                <td className="px-6 py-4 text-slate-400 text-xs">{s.address || '-'}</td>
                <td className="px-6 py-4">
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setEditing(s._id);
                        setForm({ name: s.name, company: s.company, email: s.email, phone: s.phone, address: s.address || '' });
                        setModalOpen(true);
                      }}
                    >
                      <Edit size={14} />
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => setConfirmDelete({ open: true, id: s._id })}>
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </td>
              </tr>
            )}
          />
        )}
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Supplier' : 'Add Supplier'}>
        <form onSubmit={handleSave} className="space-y-4">
          <Input label="Company Name" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} required />
          <Input label="Contact Person" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
          </div>
          <Input label="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Supplier</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={confirmDelete.open}
        title="Delete Supplier?"
        message="This will remove the supplier from the directory."
        confirmText="Delete"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete({ open: false, id: null })}
      />
    </DashboardLayout>
  );
};

export default Suppliers;
