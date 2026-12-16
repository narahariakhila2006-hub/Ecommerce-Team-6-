import React, { useState, useEffect, useCallback } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import Table from '../components/Table';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Input from '../components/Input';
import Select from '../components/Select';
import SearchBar from '../components/SearchBar';
import Pagination from '../components/Pagination';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Loader from '../components/Loader';
import { getUsers, createUser, updateUser, deleteUser } from '../services/userService';
import { useToast } from '../context/ToastContext';
import { Plus, Trash2, Edit } from 'lucide-react';

const UsersManage = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [editUserModal, setEditUserModal] = useState({ open: false, user: null, role: 'user', isActive: true });
  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', role: 'delivery', phone: '', storeName: '' });
  const [confirmDelete, setConfirmDelete] = useState({ open: false, id: null });
  const { showToast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getUsers({ page, limit: 10, search: search || undefined, role: roleFilter || undefined });
      setUsers(res.data?.items || []);
      setTotalPages(res.data?.pages || 1);
    } catch {
      showToast('Failed to load users', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, roleFilter, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await createUser(newUser);
      setCreateOpen(false);
      setNewUser({ name: '', email: '', password: '', role: 'delivery', phone: '', storeName: '' });
      showToast('User created');
      load();
    } catch (err) {
      showToast(err.response?.data?.message || 'Create failed', 'error');
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      await updateUser(editUserModal.user._id, {
        role: editUserModal.role,
        isActive: editUserModal.isActive
      });
      setEditUserModal({ open: false, user: null, role: 'user', isActive: true });
      showToast('User updated');
      load();
    } catch (err) {
      showToast(err.response?.data?.message || 'Update failed', 'error');
    }
  };

  const handleDelete = async () => {
    try {
      await deleteUser(confirmDelete.id);
      setConfirmDelete({ open: false, id: null });
      showToast('User deleted', 'info');
      load();
    } catch (err) {
      showToast(err.response?.data?.message || 'Delete failed', 'error');
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">Users, Sellers &amp; Delivery Partners</h1>
            <p className="text-sm text-slate-400 mt-1">Manage accounts, assign roles, and activate or deactivate access.</p>
          </div>
          <Button onClick={() => setCreateOpen(true)} className="gap-1.5">
            <Plus size={16} /> Create Staff / User
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <SearchBar
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search name, email, store..."
            className="sm:col-span-2"
          />
          <Select
            value={roleFilter}
            onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}
            placeholder="All Roles"
            options={[
              { value: 'user', label: 'Customer' },
              { value: 'seller', label: 'Seller' },
              { value: 'delivery', label: 'Delivery Partner' },
              { value: 'admin', label: 'Admin' }
            ]}
          />
        </div>

        {loading ? (
          <div className="py-16"><Loader /></div>
        ) : (
          <>
            <Table
              headers={['Name', 'Email', 'Role', 'Status', 'Actions']}
              data={users}
              renderRow={(u) => (
                <tr key={u._id} className="hover:bg-slate-800/30 text-sm">
                  <td className="px-6 py-4 font-bold text-slate-100">
                    {u.name}
                    {u.storeName && <span className="block text-xs font-normal text-indigo-400">{u.storeName}</span>}
                  </td>
                  <td className="px-6 py-4 text-slate-400">{u.email}</td>
                  <td className="px-6 py-4">
                    <Badge variant={u.role === 'admin' ? 'danger' : u.role === 'seller' ? 'primary' : 'info'}>
                      {u.role}
                    </Badge>
                  </td>
                  <td className="px-6 py-4">
                    <Badge variant={u.isActive ? 'success' : 'secondary'}>{u.isActive ? 'Active' : 'Inactive'}</Badge>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setEditUserModal({ open: true, user: u, role: u.role, isActive: u.isActive })}
                      >
                        <Edit size={14} />
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => setConfirmDelete({ open: true, id: u._id })}>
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

      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="Create Account">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Name" value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} required />
          <Input label="Email" type="email" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} required />
          <Input label="Password" type="password" value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} required />
          <Select
            label="Role"
            value={newUser.role}
            onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
            options={[
              { value: 'delivery', label: 'Delivery Partner' },
              { value: 'seller', label: 'Seller' },
              { value: 'user', label: 'Customer' }
            ]}
          />
          {newUser.role === 'seller' && (
            <Input label="Store Name" value={newUser.storeName} onChange={(e) => setNewUser({ ...newUser, storeName: e.target.value })} />
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit">Create User</Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={editUserModal.open}
        onClose={() => setEditUserModal({ open: false, user: null, role: 'user', isActive: true })}
        title={`Edit ${editUserModal.user?.name || ''}`}
      >
        <form onSubmit={handleUpdate} className="space-y-4">
          <Select
            label="Role"
            value={editUserModal.role}
            onChange={(e) => setEditUserModal({ ...editUserModal, role: e.target.value })}
            options={[
              { value: 'user', label: 'Customer' },
              { value: 'seller', label: 'Seller' },
              { value: 'delivery', label: 'Delivery Partner' },
              { value: 'admin', label: 'Admin' }
            ]}
          />
          <label className="flex items-center gap-2 text-sm text-slate-300">
            <input
              type="checkbox"
              checked={editUserModal.isActive}
              onChange={(e) => setEditUserModal({ ...editUserModal, isActive: e.target.checked })}
            />
            Account Active
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEditUserModal({ open: false, user: null, role: 'user', isActive: true })}>Cancel</Button>
            <Button type="submit">Update User</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={confirmDelete.open}
        title="Delete User?"
        message="This will permanently remove this user account."
        confirmText="Delete"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete({ open: false, id: null })}
      />
    </DashboardLayout>
  );
};

export default UsersManage;
