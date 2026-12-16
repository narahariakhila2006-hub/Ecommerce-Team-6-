import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Input from '../components/Input';
import Button from '../components/Button';
import Badge from '../components/Badge';
import { MapPin, Plus, Trash2 } from 'lucide-react';

const EMPTY_ADDR = { label: 'Home', street: '', city: '', state: '', postalCode: '', country: 'India', isDefault: false };

const Profile = () => {
  const { user, updateProfile } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [storeName, setStoreName] = useState('');
  const [password, setPassword] = useState('');
  const [addresses, setAddresses] = useState([]);
  const [newAddress, setNewAddress] = useState(EMPTY_ADDR);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setPhone(user.phone || '');
      setStoreName(user.storeName || '');
      setAddresses(user.addresses || []);
    }
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = { name, phone, addresses };
    if (user?.role === 'seller') payload.storeName = storeName;
    if (password.trim().length >= 6) payload.password = password.trim();

    const res = await updateProfile(payload);
    setSaving(false);
    if (res.success) {
      setPassword('');
      showToast('Profile saved successfully');
    } else {
      showToast(res.message, 'error');
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    if (!newAddress.street || !newAddress.city || !newAddress.state || !newAddress.postalCode) {
      showToast('Please fill in all address fields', 'error');
      return;
    }
    const updatedList = [...addresses, newAddress];
    const res = await updateProfile({ addresses: updatedList });
    if (res.success) {
      setAddresses(res.user.addresses || updatedList);
      setNewAddress(EMPTY_ADDR);
      showToast('Address added');
    } else {
      showToast(res.message, 'error');
    }
  };

  const handleRemoveAddress = async (index) => {
    const updatedList = addresses.filter((_, i) => i !== index);
    const res = await updateProfile({ addresses: updatedList });
    if (res.success) {
      setAddresses(res.user.addresses || updatedList);
      showToast('Address removed', 'info');
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-4xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">My Account &amp; Addresses</h1>
            <p className="text-sm text-slate-400 mt-1">Manage your profile information and delivery addresses.</p>
          </div>
          <Badge variant="primary" className="uppercase">{user?.role}</Badge>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card title="Profile Details" subtitle={`Email: ${user?.email || ''}`}>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <Input label="Full Name" value={name} onChange={(e) => setName(e.target.value)} required />
              <Input label="Phone Number" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 9876543210" />
              {user?.role === 'seller' && (
                <Input label="Store Name" value={storeName} onChange={(e) => setStoreName(e.target.value)} />
              )}
              <Input
                label="New Password (optional)"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 6 characters to change"
              />
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </form>
          </Card>

          <Card title="Saved Shipping Addresses" subtitle="Used for one-click checkout">
            <div className="space-y-3 mb-5">
              {addresses.length === 0 ? (
                <p className="text-sm text-slate-500">No saved addresses yet.</p>
              ) : (
                addresses.map((addr, idx) => (
                  <div key={addr._id || idx} className="flex items-start justify-between gap-3 p-3 rounded-lg bg-slate-800/50 border border-slate-700/60">
                    <div className="text-xs space-y-0.5">
                      <div className="flex items-center gap-2">
                        <MapPin size={14} className="text-indigo-400" />
                        <span className="font-bold text-slate-200">{addr.label || 'Address'}</span>
                      </div>
                      <p className="text-slate-300">{addr.street}</p>
                      <p className="text-slate-400">{addr.city}, {addr.state} - {addr.postalCode}</p>
                    </div>
                    <button
                      onClick={() => handleRemoveAddress(idx)}
                      className="text-slate-400 hover:text-red-400 p-1"
                      title="Delete address"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleAddAddress} className="space-y-3 pt-4 border-t border-slate-800">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Add New Address</p>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  placeholder="Label (Home/Work)"
                  value={newAddress.label}
                  onChange={(e) => setNewAddress({ ...newAddress, label: e.target.value })}
                />
                <Input
                  placeholder="Postal Code"
                  value={newAddress.postalCode}
                  onChange={(e) => setNewAddress({ ...newAddress, postalCode: e.target.value })}
                />
              </div>
              <Input
                placeholder="Street Address"
                value={newAddress.street}
                onChange={(e) => setNewAddress({ ...newAddress, street: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  placeholder="City"
                  value={newAddress.city}
                  onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                />
                <Input
                  placeholder="State"
                  value={newAddress.state}
                  onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                />
              </div>
              <Button type="submit" variant="secondary" size="sm" className="gap-1.5">
                <Plus size={14} /> Add Address
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Profile;
