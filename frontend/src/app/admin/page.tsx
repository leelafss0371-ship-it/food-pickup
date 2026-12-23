'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  BellRing,
  Film,
  Image as ImageIcon,
  LogOut,
  Plus,
  Sparkles,
  Tag,
  Trash2,
  Upload,
  UtensilsCrossed,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { API_URL, apiFetch, formatUsd, formatUsTime, resolveMediaUrl, tokenStorage } from '@/lib/api';
import { Category, FestivalOffer, HeroBanner, MenuItem, Order, OrderStatus } from '@/types';

export default function AdminDashboardPage() {
  const router = useRouter();
  const { admin, loading, logoutAdmin } = useAuth();
  const [tab, setTab] = useState<'orders' | 'menu' | 'banners' | 'offers'>('orders');

  const [orders, setOrders] = useState<Order[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [banners, setBanners] = useState<HeroBanner[]>([]);
  const [offers, setOffers] = useState<FestivalOffer[]>([]);
  const [statusMsg, setStatusMsg] = useState('');

  const [newItem, setNewItem] = useState({
    categoryId: '',
    name: '',
    description: '',
    priceUsd: '14.99',
    imageUrl: '',
    prepTimeMins: '15',
    isHalal: true,
    isVegetarian: false,
    isTodaysSpecial: false,
    specialPriceUsd: '',
  });

  const [newCatName, setNewCatName] = useState('');

  const [newBanner, setNewBanner] = useState({
    title: '',
    subtitle: '',
    badgeText: '',
    mediaType: 'image' as 'image' | 'video',
    mediaUrl: '',
    ctaLabel: 'Order Now',
  });

  const [newOffer, setNewOffer] = useState({
    title: '',
    description: '',
    promoCode: '',
    discountType: 'percent' as 'percent' | 'fixed',
    discountValue: '15',
    minOrderUsd: '25',
  });

  useEffect(() => {
    if (!loading && !admin) {
      router.replace('/admin/login');
    }
  }, [loading, admin, router]);

  const loadAll = useCallback(async () => {
    if (!admin) return;
    try {
      const [ordRes, menuRes, banRes] = await Promise.all([
        apiFetch<{ orders: Order[] }>('/api/orders/admin/all', { auth: 'admin' }),
        apiFetch<{ categories: Category[]; items: MenuItem[] }>('/api/menu/admin', { auth: 'admin' }),
        apiFetch<{ banners: HeroBanner[]; offers: FestivalOffer[] }>('/api/banners/admin', { auth: 'admin' }),
      ]);
      setOrders(ordRes.orders);
      setCategories(menuRes.categories);
      setItems(menuRes.items);
      setBanners(banRes.banners);
      setOffers(banRes.offers);
      if (menuRes.categories.length > 0 && !newItem.categoryId) {
        setNewItem((prev) => ({ ...prev, categoryId: menuRes.categories[0].id }));
      }
    } catch (err) {
      console.error(err);
    }
  }, [admin, newItem.categoryId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!admin) return;
    const token = tokenStorage.getAdminToken();
    if (!token) return;

    const es = new EventSource(`${API_URL}/api/orders/admin/stream?token=${encodeURIComponent(token)}`);
    es.addEventListener('new_order', (ev) => {
      try {
        const ord = JSON.parse((ev as MessageEvent).data) as Order;
        setOrders((prev) => [ord, ...prev]);
      } catch {}
    });
    es.addEventListener('order_updated', () => {
      loadAll();
    });
    return () => es.close();
  }, [admin, loadAll]);

  const notify = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 3000);
  };

  const handleFileUpload = async (file: File, onUrl: (url: string, isVideo: boolean) => void) => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await apiFetch<{ url: string; mimetype: string }>('/api/menu/upload', {
      method: 'POST',
      auth: 'admin',
      body: fd,
    });
    onUrl(res.url, res.mimetype.startsWith('video/'));
    notify('Media uploaded successfully!');
  };

  const updateOrder = async (orderId: string, status: OrderStatus, prepTimeMins: number) => {
    await apiFetch(`/api/orders/admin/${orderId}`, {
      method: 'PATCH',
      auth: 'admin',
      body: JSON.stringify({ status, prepTimeMins }),
    });
    await loadAll();
    notify(status === 'ready' ? 'Order marked READY & user notified!' : `Order updated to ${status}`);
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    await apiFetch('/api/menu/categories', {
      method: 'POST',
      auth: 'admin',
      body: JSON.stringify({ name: newCatName.trim() }),
    });
    setNewCatName('');
    await loadAll();
    notify('Category added!');
  };

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/menu/items', {
      method: 'POST',
      auth: 'admin',
      body: JSON.stringify({
        categoryId: newItem.categoryId,
        name: newItem.name,
        description: newItem.description,
        priceCents: Math.round(Number(newItem.priceUsd) * 100),
        imageUrl: newItem.imageUrl,
        prepTimeMins: Number(newItem.prepTimeMins || 15),
        isHalal: newItem.isHalal,
        isVegetarian: newItem.isVegetarian,
        isTodaysSpecial: newItem.isTodaysSpecial,
        specialPriceCents: newItem.specialPriceUsd ? Math.round(Number(newItem.specialPriceUsd) * 100) : null,
      }),
    });
    setNewItem({
      categoryId: categories[0]?.id || '',
      name: '',
      description: '',
      priceUsd: '14.99',
      imageUrl: '',
      prepTimeMins: '15',
      isHalal: true,
      isVegetarian: false,
      isTodaysSpecial: false,
      specialPriceUsd: '',
    });
    await loadAll();
    notify('Menu item published!');
  };

  const toggleItemField = async (item: MenuItem, field: 'isAvailable' | 'isTodaysSpecial') => {
    await apiFetch(`/api/menu/items/${item.id}`, {
      method: 'PATCH',
      auth: 'admin',
      body: JSON.stringify({ [field]: !item[field] }),
    });
    await loadAll();
  };

  const handleCreateBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/banners', {
      method: 'POST',
      auth: 'admin',
      body: JSON.stringify(newBanner),
    });
    setNewBanner({ title: '', subtitle: '', badgeText: '', mediaType: 'image', mediaUrl: '', ctaLabel: 'Order Now' });
    await loadAll();
    notify('Hero banner added!');
  };

  const handleCreateOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    const val =
      newOffer.discountType === 'percent'
        ? Number(newOffer.discountValue)
        : Math.round(Number(newOffer.discountValue) * 100);

    await apiFetch('/api/banners/offers', {
      method: 'POST',
      auth: 'admin',
      body: JSON.stringify({
        title: newOffer.title,
        description: newOffer.description,
        promoCode: newOffer.promoCode,
        discountType: newOffer.discountType,
        discountValue: val,
        minOrderCents: Math.round(Number(newOffer.minOrderUsd || 0) * 100),
      }),
    });
    setNewOffer({ title: '', description: '', promoCode: '', discountType: 'percent', discountValue: '15', minOrderUsd: '25' });
    await loadAll();
    notify('Festival offer published!');
  };

  if (loading || !admin) {
    return <div className="py-24 text-center text-sm text-[#6E6E73]">Loading Admin Portal...</div>;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      {/* Header */}
      <div className="relative overflow-hidden bg-[#0A0A0C] text-white rounded-[32px] p-7 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_20px_50px_rgba(0,0,0,0.14)] border border-white/10">
        <div className="absolute -top-24 right-0 w-72 h-72 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10">
          <span className="text-[11px] uppercase tracking-[0.18em] text-amber-400 font-semibold">
            India Mart USA &middot; 3-Day Admin Session
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white mt-1">
            Restaurant Management
          </h1>
          <p className="text-xs text-neutral-200 mt-1">Signed in as {admin.email}</p>
        </div>
        <div className="relative z-10 flex items-center gap-2.5 self-start sm:self-auto">
          <a
            href="/"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold transition"
          >
            Storefront
          </a>
          <button
            onClick={() => {
              logoutAdmin();
              router.push('/admin/login');
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold transition"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-medium">
          {statusMsg}
        </div>
      )}

      {/* Segmented Navigation Tabs */}
      <div className="inline-flex flex-wrap gap-1.5 p-1.5 rounded-full bg-[#F5F5F7] border border-black/[0.06]">
        {[
          { id: 'orders', label: `Pickup Orders (${orders.length})`, icon: <BellRing className="w-3.5 h-3.5" /> },
          { id: 'menu', label: `Menu & Specials (${items.length})`, icon: <UtensilsCrossed className="w-3.5 h-3.5" /> },
          { id: 'banners', label: `Hero Banners (${banners.length})`, icon: <ImageIcon className="w-3.5 h-3.5" /> },
          { id: 'offers', label: `Festival Offers (${offers.length})`, icon: <Tag className="w-3.5 h-3.5" /> },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as any)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition ${
              tab === t.id ? 'bg-white text-[#1D1D1F] shadow-xs' : 'text-[#6E6E73] hover:text-[#1D1D1F]'
            }`}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* 1. LIVE PICKUP ORDERS QUEUE */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-white rounded-[28px] border border-black/[0.06] p-12 text-center text-sm text-[#6E6E73]">
              No pickup orders yet. New orders appear here in real time!
            </div>
          ) : (
            orders.map((ord) => (
              <div
                key={ord.id}
                className="card-3d rounded-[24px] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono font-bold text-sm px-3 py-1 rounded-full bg-[#1D1D1F] text-white">
                      {ord.tokenNumber}
                    </span>
                    <span className="font-display font-bold text-base text-[#1D1D1F]">{ord.customerName}</span>
                    <span className="text-xs text-[#6E6E73]">{ord.customerPhone}</span>
                    <span className="text-[11px] font-semibold uppercase px-3 py-1 rounded-full bg-amber-100 text-amber-900">
                      {ord.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-sm text-[#1D1D1F]">
                    {ord.items.map((i) => `${i.quantity}x ${i.itemName} (${i.spiceLevel})`).join(' • ')}
                  </p>
                  <p className="text-xs text-[#6E6E73]">
                    Slot: <strong className="text-[#1D1D1F]">{ord.pickupSlot}</strong> &middot; Total:{' '}
                    <strong className="text-[#1D1D1F] tabular-nums">{formatUsd(ord.totalCents)}</strong> &middot; Est.
                    Ready: <strong className="text-[#1D1D1F]">{formatUsTime(ord.estimatedReadyAt)}</strong>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={ord.prepTimeMins}
                    onChange={(e) => updateOrder(ord.id, ord.status, Number(e.target.value))}
                    className="px-3 py-2 text-xs border border-black/[0.08] rounded-full bg-[#F5F5F7] font-medium"
                    aria-label="Prep time"
                  >
                    {[10, 15, 20, 25, 30, 45].map((m) => (
                      <option key={m} value={m}>
                        {m} mins prep
                      </option>
                    ))}
                  </select>

                  {(
                    [
                      { st: 'confirmed', label: 'Confirm', cls: 'bg-sky-600 text-white' },
                      { st: 'preparing', label: 'Preparing', cls: 'bg-amber-400 text-[#1D1D1F]' },
                      { st: 'ready', label: 'Ready & Notify', cls: 'bg-emerald-600 text-white' },
                      { st: 'picked_up', label: 'Picked Up', cls: 'bg-[#1D1D1F] text-white' },
                    ] as const
                  ).map((btn) => (
                    <button
                      key={btn.st}
                      onClick={() => updateOrder(ord.id, btn.st, ord.prepTimeMins)}
                      className={`px-3.5 py-2 rounded-full text-xs font-semibold transition hover:opacity-90 ${btn.cls}`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* 2. MENU & TODAY'S SPECIALS */}
      {tab === 'menu' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-[24px] border border-black/[0.06] p-4 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  {item.imageUrl && (
                    <img
                      src={resolveMediaUrl(item.imageUrl)}
                      alt={item.name}
                      className="w-14 h-14 rounded-2xl object-cover shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <h3 className="font-display font-bold text-sm text-[#1D1D1F] truncate">{item.name}</h3>
                    <p className="text-xs text-[#6E6E73] tabular-nums">
                      {item.categoryName} &middot; {formatUsd(item.priceCents)} &middot; {item.prepTimeMins}m
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => toggleItemField(item, 'isTodaysSpecial')}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition ${
                      item.isTodaysSpecial
                        ? 'bg-amber-400 text-[#1D1D1F]'
                        : 'bg-[#F5F5F7] text-[#6E6E73]'
                    }`}
                  >
                    <Sparkles className="w-3 h-3 inline mr-1" />
                    Special
                  </button>
                  <button
                    onClick={() => toggleItemField(item, 'isAvailable')}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-semibold ${
                      item.isAvailable ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {item.isAvailable ? 'Available' : 'Sold Out'}
                  </button>
                  <button
                    onClick={async () => {
                      await apiFetch(`/api/menu/items/${item.id}`, { method: 'DELETE', auth: 'admin' });
                      await loadAll();
                    }}
                    className="p-1.5 text-[#6E6E73] hover:text-red-600 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-6">
            <form
              onSubmit={handleCreateCategory}
              className="bg-white rounded-[28px] border border-black/[0.06] p-5 space-y-3"
            >
              <h3 className="font-display font-bold text-sm text-[#1D1D1F]">Add Menu Category</h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="e.g. Weekend Dosa Specials"
                  className="flex-1 px-4 py-2.5 text-sm bg-[#F5F5F7] border border-black/[0.06] rounded-full focus:outline-none focus:bg-white"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-full bg-[#1D1D1F] text-white text-xs font-semibold hover:bg-[#333336]"
                >
                  Add
                </button>
              </div>
            </form>

            <form
              onSubmit={handleCreateItem}
              className="bg-white rounded-[28px] border border-black/[0.06] p-6 space-y-3.5"
            >
              <h3 className="font-display font-bold text-base text-[#1D1D1F] flex items-center gap-1.5">
                <Plus className="w-4 h-4" /> Add New Dish
              </h3>
              <select
                value={newItem.categoryId}
                onChange={(e) => setNewItem({ ...newItem, categoryId: e.target.value })}
                className="w-full px-4 py-2.5 text-sm bg-[#F5F5F7] border border-black/[0.06] rounded-2xl"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                placeholder="Dish Name"
                value={newItem.name}
                onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                className="w-full px-4 py-2.5 text-sm bg-[#F5F5F7] border border-black/[0.06] rounded-2xl"
              />
              <textarea
                rows={2}
                placeholder="Description"
                value={newItem.description}
                onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                className="w-full px-4 py-2.5 text-sm bg-[#F5F5F7] border border-black/[0.06] rounded-2xl"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="Price ($ USD)"
                  value={newItem.priceUsd}
                  onChange={(e) => setNewItem({ ...newItem, priceUsd: e.target.value })}
                  className="px-4 py-2.5 text-sm bg-[#F5F5F7] border border-black/[0.06] rounded-2xl"
                />
                <input
                  type="number"
                  placeholder="Prep (mins)"
                  value={newItem.prepTimeMins}
                  onChange={(e) => setNewItem({ ...newItem, prepTimeMins: e.target.value })}
                  className="px-4 py-2.5 text-sm bg-[#F5F5F7] border border-black/[0.06] rounded-2xl"
                />
              </div>
              <div className="flex gap-2 items-center">
                <input
                  type="text"
                  placeholder="Image URL or upload"
                  value={newItem.imageUrl}
                  onChange={(e) => setNewItem({ ...newItem, imageUrl: e.target.value })}
                  className="flex-1 px-4 py-2.5 text-xs bg-[#F5F5F7] border border-black/[0.06] rounded-2xl"
                />
                <label className="px-3.5 py-2.5 rounded-full bg-[#F5F5F7] hover:bg-black/[0.08] text-xs font-semibold cursor-pointer inline-flex items-center gap-1">
                  <Upload className="w-3.5 h-3.5" /> Upload
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFileUpload(f, (url) => setNewItem((p) => ({ ...p, imageUrl: url })));
                    }}
                  />
                </label>
              </div>
              <div className="flex flex-wrap gap-3 text-xs">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={newItem.isHalal}
                    onChange={(e) => setNewItem({ ...newItem, isHalal: e.target.checked })}
                  />
                  Halal
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={newItem.isVegetarian}
                    onChange={(e) => setNewItem({ ...newItem, isVegetarian: e.target.checked })}
                  />
                  Vegetarian
                </label>
                <label className="flex items-center gap-1.5 font-semibold text-amber-700">
                  <input
                    type="checkbox"
                    checked={newItem.isTodaysSpecial}
                    onChange={(e) => setNewItem({ ...newItem, isTodaysSpecial: e.target.checked })}
                  />
                  Today&apos;s Special
                </label>
              </div>
              {newItem.isTodaysSpecial && (
                <input
                  type="number"
                  step="0.01"
                  placeholder="Special Discounted Price ($ USD)"
                  value={newItem.specialPriceUsd}
                  onChange={(e) => setNewItem({ ...newItem, specialPriceUsd: e.target.value })}
                  className="w-full px-4 py-2.5 text-sm bg-amber-50 border border-amber-300 rounded-2xl"
                />
              )}
              <button
                type="submit"
                className="w-full py-3 rounded-full bg-[#1D1D1F] hover:bg-[#333336] text-white font-semibold text-sm transition"
              >
                Publish Dish
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 3. HERO BANNERS / CAROUSELS */}
      {tab === 'banners' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {banners.map((b) => (
              <div
                key={b.id}
                className="bg-white rounded-[24px] border border-black/[0.06] p-4 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  {b.mediaType === 'video' ? (
                    <div className="w-24 h-16 rounded-2xl bg-[#0A0A0C] text-amber-400 flex items-center justify-center shrink-0">
                      <Film className="w-6 h-6" />
                    </div>
                  ) : (
                    <img
                      src={resolveMediaUrl(b.mediaUrl)}
                      alt={b.title}
                      className="w-24 h-16 rounded-2xl object-cover shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <span className="text-[10px] font-semibold uppercase px-2.5 py-0.5 rounded-full bg-[#F5F5F7] text-[#1D1D1F]">
                      {b.mediaType}
                    </span>
                    <h3 className="font-display font-bold text-sm mt-1 truncate">{b.title}</h3>
                    <p className="text-xs text-[#6E6E73] truncate">{b.badgeText || b.subtitle}</p>
                  </div>
                </div>
                <button
                  onClick={async () => {
                    await apiFetch(`/api/banners/${b.id}`, { method: 'DELETE', auth: 'admin' });
                    await loadAll();
                  }}
                  className="p-2 text-[#6E6E73] hover:text-red-600 transition"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleCreateBanner}
            className="bg-white rounded-[28px] border border-black/[0.06] p-6 space-y-3.5 h-fit"
          >
            <h3 className="font-display font-bold text-base text-[#1D1D1F]">Add Hero Banner (Image / Video)</h3>
            <input
              type="text"
              required
              placeholder="Headline Title"
              value={newBanner.title}
              onChange={(e) => setNewBanner({ ...newBanner, title: e.target.value })}
              className="w-full px-4 py-2.5 text-sm bg-[#F5F5F7] border border-black/[0.06] rounded-2xl"
            />
            <input
              type="text"
              placeholder="Subtitle"
              value={newBanner.subtitle}
              onChange={(e) => setNewBanner({ ...newBanner, subtitle: e.target.value })}
              className="w-full px-4 py-2.5 text-sm bg-[#F5F5F7] border border-black/[0.06] rounded-2xl"
            />
            <input
              type="text"
              placeholder="Badge (e.g. WEEKEND BIRYANI FEST)"
              value={newBanner.badgeText}
              onChange={(e) => setNewBanner({ ...newBanner, badgeText: e.target.value })}
              className="w-full px-4 py-2.5 text-sm bg-[#F5F5F7] border border-black/[0.06] rounded-2xl"
            />
            <select
              value={newBanner.mediaType}
              onChange={(e) => setNewBanner({ ...newBanner, mediaType: e.target.value as 'image' | 'video' })}
              className="w-full px-4 py-2.5 text-sm bg-[#F5F5F7] border border-black/[0.06] rounded-2xl"
            >
              <option value="image">Image Banner</option>
              <option value="video">Video Banner (MP4 / WebM)</option>
            </select>
            <div className="flex gap-2 items-center">
              <input
                type="text"
                required
                placeholder="Image/Video URL or upload"
                value={newBanner.mediaUrl}
                onChange={(e) => setNewBanner({ ...newBanner, mediaUrl: e.target.value })}
                className="flex-1 px-4 py-2.5 text-xs bg-[#F5F5F7] border border-black/[0.06] rounded-2xl"
              />
              <label className="px-3.5 py-2.5 rounded-full bg-[#F5F5F7] hover:bg-black/[0.08] text-xs font-semibold cursor-pointer inline-flex items-center gap-1">
                <Upload className="w-3.5 h-3.5" /> Upload
                <input
                  type="file"
                  accept="image/*,video/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      handleFileUpload(f, (url, isVideo) =>
                        setNewBanner((p) => ({ ...p, mediaUrl: url, mediaType: isVideo ? 'video' : 'image' }))
                      );
                    }
                  }}
                />
              </label>
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-full bg-[#1D1D1F] hover:bg-[#333336] text-white font-semibold text-sm transition"
            >
              Publish Banner
            </button>
          </form>
        </div>
      )}

      {/* 4. FESTIVAL OFFERS */}
      {tab === 'offers' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-3">
            {offers.map((o) => (
              <div
                key={o.id}
                className="bg-white rounded-[24px] border border-black/[0.06] p-4 flex items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono font-bold text-xs px-3 py-1 rounded-full bg-[#1D1D1F] text-white">
                      {o.promoCode}
                    </span>
                    <h3 className="font-display font-bold text-sm text-[#1D1D1F]">{o.title}</h3>
                  </div>
                  <p className="text-xs text-[#6E6E73] mt-1.5 tabular-nums">
                    {o.discountType === 'percent' ? `${o.discountValue}% Off` : `${formatUsd(o.discountValue)} Off`} &middot; Min
                    Order {formatUsd(o.minOrderCents)}
                  </p>
                </div>
                <button
                  onClick={async () => {
                    await apiFetch(`/api/banners/offers/${o.id}`, { method: 'DELETE', auth: 'admin' });
                    await loadAll();
                  }}
                  className="p-2 text-[#6E6E73] hover:text-red-600 transition"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleCreateOffer}
            className="bg-white rounded-[28px] border border-black/[0.06] p-6 space-y-3.5 h-fit"
          >
            <h3 className="font-display font-bold text-base text-[#1D1D1F]">Create Festival Offer</h3>
            <input
              type="text"
              required
              placeholder="Offer Title (e.g. Eid Mubarak 20% Off)"
              value={newOffer.title}
              onChange={(e) => setNewOffer({ ...newOffer, title: e.target.value })}
              className="w-full px-4 py-2.5 text-sm bg-[#F5F5F7] border border-black/[0.06] rounded-2xl"
            />
            <input
              type="text"
              placeholder="Description"
              value={newOffer.description}
              onChange={(e) => setNewOffer({ ...newOffer, description: e.target.value })}
              className="w-full px-4 py-2.5 text-sm bg-[#F5F5F7] border border-black/[0.06] rounded-2xl"
            />
            <input
              type="text"
              required
              placeholder="Promo Code (e.g. EID20)"
              value={newOffer.promoCode}
              onChange={(e) => setNewOffer({ ...newOffer, promoCode: e.target.value.toUpperCase() })}
              className="w-full px-4 py-2.5 text-sm font-mono bg-[#F5F5F7] border border-black/[0.06] rounded-2xl uppercase"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newOffer.discountType}
                onChange={(e) => setNewOffer({ ...newOffer, discountType: e.target.value as 'percent' | 'fixed' })}
                className="px-4 py-2.5 text-sm bg-[#F5F5F7] border border-black/[0.06] rounded-2xl"
              >
                <option value="percent">Percent (%)</option>
                <option value="fixed">Fixed ($ USD)</option>
              </select>
              <input
                type="number"
                required
                placeholder="Value"
                value={newOffer.discountValue}
                onChange={(e) => setNewOffer({ ...newOffer, discountValue: e.target.value })}
                className="px-4 py-2.5 text-sm bg-[#F5F5F7] border border-black/[0.06] rounded-2xl"
              />
            </div>
            <input
              type="number"
              placeholder="Min Order ($ USD)"
              value={newOffer.minOrderUsd}
              onChange={(e) => setNewOffer({ ...newOffer, minOrderUsd: e.target.value })}
              className="w-full px-4 py-2.5 text-sm bg-[#F5F5F7] border border-black/[0.06] rounded-2xl"
            />
            <button
              type="submit"
              className="w-full py-3 rounded-full bg-[#1D1D1F] hover:bg-[#333336] text-white font-semibold text-sm transition"
            >
              Publish Offer
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
