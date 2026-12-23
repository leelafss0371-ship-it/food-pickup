'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogOut, MapPin, Package, Plus, Trash2, User } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { apiFetch, formatUsd, formatUsDateTime } from '@/lib/api';
import { Order } from '@/types';

interface Address {
  id: string;
  label: string;
  street: string;
  apt: string;
  city: string;
  state: string;
  zipCode: string;
  isDefault: boolean;
}

export default function UserProfilePage() {
  const router = useRouter();
  const { user, loading, logoutUser, refreshUser } = useAuth();
  const [tab, setTab] = useState<'orders' | 'addresses' | 'account'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [dietaryPrefs, setDietaryPrefs] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    street: '',
    apt: '',
    city: '',
    state: 'TX',
    zipCode: '',
  });

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    setFullName(user.fullName || '');
    setEmail(user.email || '');
    setDietaryPrefs(user.dietaryPrefs || '');

    apiFetch<{ orders: Order[] }>('/api/orders/my', { auth: 'user' })
      .then((d) => setOrders(d.orders))
      .catch(() => {});
    apiFetch<{ addresses: Address[] }>('/api/user/addresses', { auth: 'user' })
      .then((d) => setAddresses(d.addresses))
      .catch(() => {});
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/user/profile', {
      method: 'PATCH',
      auth: 'user',
      body: JSON.stringify({ fullName, email, dietaryPrefs }),
    });
    await refreshUser();
    setSavedMsg('Profile updated!');
    setTimeout(() => setSavedMsg(''), 2500);
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/user/addresses', {
      method: 'POST',
      auth: 'user',
      body: JSON.stringify(addrForm),
    });
    setAddrForm({ label: 'Home', street: '', apt: '', city: '', state: 'TX', zipCode: '' });
    const d = await apiFetch<{ addresses: Address[] }>('/api/user/addresses', { auth: 'user' });
    setAddresses(d.addresses);
  };

  const handleDeleteAddress = async (id: string) => {
    await apiFetch(`/api/user/addresses/${id}`, { method: 'DELETE', auth: 'user' });
    setAddresses((prev) => prev.filter((a) => a.id !== id));
  };

  if (loading || !user) return <div className="py-24 text-center text-sm text-[#6E6E73]">Loading profile...</div>;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      {/* Profile Hero Card */}
      <div className="relative overflow-hidden bg-[#0A0A0C] text-white rounded-[32px] p-7 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_20px_50px_rgba(0,0,0,0.14)] border border-white/10">
        <div className="absolute -top-20 -right-10 w-60 h-60 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
            {user.fullName || 'India Mart Guest'}
          </h1>
          <p className="text-sm text-neutral-200 mt-0.5">{user.phone}</p>
          <span className="inline-block mt-3 text-[11px] font-semibold px-3 py-1 rounded-full bg-white/15 border border-white/20 text-amber-300">
            30-Day Authenticated Session Active
          </span>
        </div>
        <button
          onClick={async () => {
            await logoutUser();
            router.push('/');
          }}
          className="relative z-10 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white self-start sm:self-auto transition"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>

      {/* Segmented Tabs */}
      <div className="inline-flex flex-wrap gap-1.5 p-1.5 rounded-full bg-[#F5F5F7] border border-black/[0.06]">
        {[
          { id: 'orders', label: 'Previous Orders', icon: <Package className="w-3.5 h-3.5" /> },
          { id: 'addresses', label: 'Saved Addresses', icon: <MapPin className="w-3.5 h-3.5" /> },
          { id: 'account', label: 'Account Details', icon: <User className="w-3.5 h-3.5" /> },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as any)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition ${
              tab === t.id ? 'bg-white text-[#1D1D1F] shadow-xs' : 'text-[#6E6E73] hover:text-[#1D1D1F]'
            }`}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* Orders Tab */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-white rounded-[28px] border border-black/[0.06] p-12 text-center space-y-3">
              <p className="text-[#6E6E73] text-sm">You haven&apos;t placed any pickup orders yet.</p>
              <Link
                href="/#menu"
                className="inline-block px-6 py-2.5 rounded-full bg-[#1D1D1F] text-white font-semibold text-sm hover:bg-[#333336] transition"
              >
                Order Now
              </Link>
            </div>
          ) : (
            orders.map((ord) => (
              <div
                key={ord.id}
                className="card-3d rounded-[24px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono font-bold text-sm px-3 py-1 rounded-full bg-[#1D1D1F] text-white">
                      {ord.tokenNumber}
                    </span>
                    <span className="text-[11px] font-semibold uppercase px-3 py-1 rounded-full bg-amber-100 text-amber-900">
                      {ord.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-[#6E6E73]">
                    {formatUsDateTime(ord.createdAt)} &middot; Pickup ({ord.pickupSlot})
                  </p>
                  <p className="text-sm text-[#1D1D1F] font-medium">
                    {ord.items.map((i) => `${i.quantity}x ${i.itemName}`).join(', ')}
                  </p>
                </div>
                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2">
                  <span className="font-bold text-lg text-[#1D1D1F] tabular-nums">{formatUsd(ord.totalCents)}</span>
                  <Link
                    href={`/orders/${ord.id}`}
                    className="px-4 py-2 rounded-full bg-[#F5F5F7] hover:bg-black/[0.08] text-[#1D1D1F] text-xs font-semibold transition"
                  >
                    Track Order &rarr;
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Addresses Tab */}
      {tab === 'addresses' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-base text-[#1D1D1F]">Your Saved US Addresses</h2>
            {addresses.length === 0 ? (
              <p className="text-sm text-[#6E6E73] bg-white p-6 rounded-[24px] border border-black/[0.06]">
                No saved addresses yet.
              </p>
            ) : (
              addresses.map((a) => (
                <div
                  key={a.id}
                  className="bg-white p-5 rounded-[24px] border border-black/[0.06] flex justify-between items-start"
                >
                  <div>
                    <span className="text-[11px] font-semibold uppercase px-2.5 py-0.5 rounded-full bg-[#F5F5F7] text-[#1D1D1F]">
                      {a.label}
                    </span>
                    <p className="text-sm font-medium text-[#1D1D1F] mt-2">
                      {a.street} {a.apt}
                    </p>
                    <p className="text-xs text-[#6E6E73]">
                      {a.city}, {a.state} {a.zipCode}
                    </p>
                  </div>
                  <button
                    onClick={() => handleDeleteAddress(a.id)}
                    className="text-[#6E6E73] hover:text-red-600 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleAddAddress}
            className="bg-white p-6 rounded-[28px] border border-black/[0.06] space-y-3 h-fit"
          >
            <h3 className="font-display font-bold text-base text-[#1D1D1F] flex items-center gap-1.5">
              <Plus className="w-4 h-4" /> Add New Address
            </h3>
            <input
              type="text"
              placeholder="Label (Home, Work)"
              value={addrForm.label}
              onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
              className="w-full px-4 py-2.5 text-sm bg-[#F5F5F7] border border-black/[0.06] rounded-2xl focus:outline-none focus:bg-white"
            />
            <input
              type="text"
              required
              placeholder="Street Address"
              value={addrForm.street}
              onChange={(e) => setAddrForm({ ...addrForm, street: e.target.value })}
              className="w-full px-4 py-2.5 text-sm bg-[#F5F5F7] border border-black/[0.06] rounded-2xl focus:outline-none focus:bg-white"
            />
            <input
              type="text"
              placeholder="Apt / Suite (Optional)"
              value={addrForm.apt}
              onChange={(e) => setAddrForm({ ...addrForm, apt: e.target.value })}
              className="w-full px-4 py-2.5 text-sm bg-[#F5F5F7] border border-black/[0.06] rounded-2xl focus:outline-none focus:bg-white"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                required
                placeholder="City"
                value={addrForm.city}
                onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                className="px-3 py-2.5 text-sm bg-[#F5F5F7] border border-black/[0.06] rounded-2xl focus:outline-none focus:bg-white"
              />
              <input
                type="text"
                required
                maxLength={2}
                placeholder="State"
                value={addrForm.state}
                onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                className="px-3 py-2.5 text-sm bg-[#F5F5F7] border border-black/[0.06] rounded-2xl uppercase focus:outline-none focus:bg-white"
              />
              <input
                type="text"
                required
                placeholder="ZIP"
                value={addrForm.zipCode}
                onChange={(e) => setAddrForm({ ...addrForm, zipCode: e.target.value })}
                className="px-3 py-2.5 text-sm bg-[#F5F5F7] border border-black/[0.06] rounded-2xl focus:outline-none focus:bg-white"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-full bg-[#1D1D1F] hover:bg-[#333336] text-white font-semibold text-sm transition"
            >
              Save Address
            </button>
          </form>
        </div>
      )}

      {/* Account Tab */}
      {tab === 'account' && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-white p-6 rounded-[28px] border border-black/[0.06] max-w-lg space-y-4"
        >
          <h2 className="font-display font-bold text-base text-[#1D1D1F]">Account Preferences</h2>
          {savedMsg && <p className="text-xs text-emerald-700 font-semibold">{savedMsg}</p>}
          <div>
            <label className="block text-[11px] font-semibold uppercase text-[#6E6E73] mb-1.5">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-4 py-2.5 text-sm bg-[#F5F5F7] border border-black/[0.06] rounded-2xl focus:outline-none focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase text-[#6E6E73] mb-1.5">
              Email (for receipts)
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 text-sm bg-[#F5F5F7] border border-black/[0.06] rounded-2xl focus:outline-none focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase text-[#6E6E73] mb-1.5">
              Dietary Preferences
            </label>
            <input
              type="text"
              value={dietaryPrefs}
              onChange={(e) => setDietaryPrefs(e.target.value)}
              placeholder="e.g. Halal Only, Mild Spice, Nut Allergy"
              className="w-full px-4 py-2.5 text-sm bg-[#F5F5F7] border border-black/[0.06] rounded-2xl focus:outline-none focus:bg-white"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-3 rounded-full bg-[#1D1D1F] hover:bg-[#333336] text-white font-semibold text-sm transition"
          >
            Save Changes
          </button>
        </form>
      )}
    </div>
  );
}
