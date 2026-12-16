import React, { useState, useEffect, useCallback } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import Table from '../components/Table';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Input from '../components/Input';
import Textarea from '../components/Textarea';
import SearchBar from '../components/SearchBar';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Loader from '../components/Loader';
import { getCategories, createCategory, updateCategory, deleteCategory } from '../services/categoryService';
import { useToast } from '../context/ToastContext';
import { Plus, Edit, Trash2 } from 'lucide-react';

const Categories = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', isActive: true });
  const [confirmDelete, setConfirmDelete] = useState({ open: false, id: null });
  const { showToast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getCategories({ search: search || undefined });
      setItems(res.data?.items || []);
    } catch {
      showToast('Failed to load categories', 'error');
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
        await updateCategory(editing, form);
        showToast('Category updated');
      } else {
        await createCategory(form);
        showToast('Category created');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      showToast(err.response?.data?.message || 'Save failed', 'error');
    }
  };

  const handleDelete = async () => {
    try {
      await deleteCategory(confirmDelete.id);
      setConfirmDelete({ open: false, id: null });
      showToast('Category deleted', 'info');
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
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">Categories</h1>
            <p className="text-sm text-slate-400 mt-1">Organize products into storefront categories.</p>
          </div>
          <Button
            onClick={() => {
              setEditing(null);
              setForm({ name: '', description: '', isActive: true });
              setModalOpen(true);
            }}
            className="gap-1.5"
          >
            <Plus size={16} /> Add Category
          </Button>
        </div>

        <SearchBar value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search categories..." />

        {loading ? (
          <div className="py-16"><Loader /></div>
        ) : (
          <Table
            headers={['Name', 'Slug', 'Description', 'Status', 'Actions']}
            data={items}
            renderRow={(c) => (
              <tr key={c._id} className="hover:bg-slate-800/30 text-sm">
                <td className="px-6 py-4 font-bold text-slate-100">{c.name}</td>
                <td className="px-6 py-4 text-xs font-mono text-slate-400">{c.slug}</td>
                <td className="px-6 py-4 text-slate-400">{c.description || '-'}</td>
                <td className="px-6 py-4">
                  <Badge variant={c.isActive ? 'success' : 'secondary'}>{c.isActive ? 'Active' : 'Inactive'}</Badge>
                </td>
                <td className="px-6 py-4">
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setEditing(c._id);
                        setForm({ name: c.name, description: c.description || '', isActive: c.isActive });
                        setModalOpen(true);
                      }}
                    >
                      <Edit size={14} />
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => setConfirmDelete({ open: true, id: c._id })}>
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </td>
              </tr>
            )}
          />
        )}
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Category' : 'New Category'}>
        <form onSubmit={handleSave} className="space-y-4">
          <Input label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <Textarea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <label className="flex items-center gap-2 text-sm text-slate-300">
            <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
            Active in storefront
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={confirmDelete.open}
        title="Delete Category?"
        message="This will remove the category."
        confirmText="Delete"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete({ open: false, id: null })}
      />
    </DashboardLayout>
  );
};

export default Categories;
