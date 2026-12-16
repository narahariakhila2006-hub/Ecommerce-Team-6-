import React, { useState, useEffect } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Table from '../components/Table';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Input from '../components/Input';
import Select from '../components/Select';
import Modal from '../components/Modal';
import Loader from '../components/Loader';
import { getCoupons, createCoupon, deleteCoupon } from '../services/couponService';
import { getBanners, createBanner, deleteBanner } from '../services/bannerService';
import { useToast } from '../context/ToastContext';
import { Plus, Trash2 } from 'lucide-react';

const CouponsBanners = () => {
  const [coupons, setCoupons] = useState([]);
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [couponModal, setCouponModal] = useState(false);
  const [bannerModal, setBannerModal] = useState(false);

  const [couponForm, setCouponForm] = useState({
    code: '',
    description: '',
    discountType: 'percentage',
    discountValue: '10',
    minOrderAmount: '500',
    expiryDate: ''
  });
  const [bannerForm, setBannerForm] = useState({ title: '', subtitle: '', badgeText: 'NEW OFFER' });
  const { showToast } = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const [cRes, bRes] = await Promise.all([getCoupons(), getBanners()]);
      setCoupons(cRes.data || []);
      setBanners(bRes.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    try {
      await createCoupon({
        ...couponForm,
        discountValue: Number(couponForm.discountValue),
        minOrderAmount: Number(couponForm.minOrderAmount)
      });
      setCouponModal(false);
      setCouponForm({ code: '', description: '', discountType: 'percentage', discountValue: '10', minOrderAmount: '500', expiryDate: '' });
      showToast('Coupon created');
      load();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not create coupon', 'error');
    }
  };

  const handleCreateBanner = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      Object.entries(bannerForm).forEach(([k, v]) => fd.append(k, v));
      await createBanner(fd);
      setBannerModal(false);
      setBannerForm({ title: '', subtitle: '', badgeText: 'NEW OFFER' });
      showToast('Banner created');
      load();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not create banner', 'error');
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">Coupons &amp; Store Banners</h1>
          <p className="text-sm text-slate-400 mt-1">Manage promotional discounts and homepage banners.</p>
        </div>

        {loading ? (
          <div className="py-16"><Loader /></div>
        ) : (
          <>
            <Card
              title="Discount Coupons"
              footer={
                <Button size="sm" onClick={() => setCouponModal(true)} className="gap-1.5">
                  <Plus size={14} /> Add Coupon
                </Button>
              }
            >
              <Table
                headers={['Code', 'Discount', 'Min Order', 'Expires', 'Status', 'Action']}
                data={coupons}
                renderRow={(c) => (
                  <tr key={c._id} className="text-sm">
                    <td className="px-6 py-3 font-mono font-bold text-indigo-400">{c.code}</td>
                    <td className="px-6 py-3 text-slate-200">
                      {c.discountType === 'percentage' ? `${c.discountValue}%` : `₹${c.discountValue}`}
                    </td>
                    <td className="px-6 py-3 text-slate-400">₹{c.minOrderAmount}</td>
                    <td className="px-6 py-3 text-slate-400 text-xs">{new Date(c.expiryDate).toLocaleDateString()}</td>
                    <td className="px-6 py-3">
                      <Badge variant={c.isActive ? 'success' : 'secondary'}>{c.isActive ? 'Active' : 'Inactive'}</Badge>
                    </td>
                    <td className="px-6 py-3">
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={async () => {
                          await deleteCoupon(c._id);
                          showToast('Coupon deleted', 'info');
                          load();
                        }}
                      >
                        <Trash2 size={14} />
                      </Button>
                    </td>
                  </tr>
                )}
              />
            </Card>

            <Card
              title="Promotional Banners"
              footer={
                <Button size="sm" onClick={() => setBannerModal(true)} className="gap-1.5">
                  <Plus size={14} /> Add Banner
                </Button>
              }
            >
              <div className="space-y-3">
                {banners.map((b) => (
                  <div key={b._id} className="flex items-center justify-between p-3 rounded-lg bg-slate-800/40 border border-slate-800">
                    <div>
                      <Badge variant="primary" className="mb-1">{b.badgeText}</Badge>
                      <h4 className="font-bold text-slate-100">{b.title}</h4>
                      <p className="text-xs text-slate-400">{b.subtitle}</p>
                    </div>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={async () => {
                        await deleteBanner(b._id);
                        showToast('Banner deleted', 'info');
                        load();
                      }}
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                ))}
              </div>
            </Card>
          </>
        )}
      </div>

      <Modal isOpen={couponModal} onClose={() => setCouponModal(false)} title="Create Coupon">
        <form onSubmit={handleCreateCoupon} className="space-y-4">
          <Input label="Code" value={couponForm.code} onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value })} placeholder="SAVE20" required />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Type"
              value={couponForm.discountType}
              onChange={(e) => setCouponForm({ ...couponForm, discountType: e.target.value })}
              options={[
                { value: 'percentage', label: 'Percentage (%)' },
                { value: 'flat', label: 'Flat (₹)' }
              ]}
            />
            <Input label="Value" type="number" value={couponForm.discountValue} onChange={(e) => setCouponForm({ ...couponForm, discountValue: e.target.value })} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Min Order (₹)" type="number" value={couponForm.minOrderAmount} onChange={(e) => setCouponForm({ ...couponForm, minOrderAmount: e.target.value })} />
            <Input label="Expiry Date" type="date" value={couponForm.expiryDate} onChange={(e) => setCouponForm({ ...couponForm, expiryDate: e.target.value })} required />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCouponModal(false)}>Cancel</Button>
            <Button type="submit">Create Coupon</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={bannerModal} onClose={() => setBannerModal(false)} title="Create Banner">
        <form onSubmit={handleCreateBanner} className="space-y-4">
          <Input label="Title" value={bannerForm.title} onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })} required />
          <Input label="Subtitle" value={bannerForm.subtitle} onChange={(e) => setBannerForm({ ...bannerForm, subtitle: e.target.value })} />
          <Input label="Badge Text" value={bannerForm.badgeText} onChange={(e) => setBannerForm({ ...bannerForm, badgeText: e.target.value })} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setBannerModal(false)}>Cancel</Button>
            <Button type="submit">Create Banner</Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

export default CouponsBanners;
