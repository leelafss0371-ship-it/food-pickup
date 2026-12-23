'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { BellRing, CheckCircle2, ChefHat, Clock, MapPin, PackageCheck, Receipt } from 'lucide-react';
import { API_URL, apiFetch, formatUsd, formatUsDateTime, formatUsTime, tokenStorage } from '@/lib/api';
import { Order, OrderStatus } from '@/types';

const STEPS: { key: OrderStatus; label: string; icon: React.ReactNode }[] = [
  { key: 'placed', label: 'Order Placed', icon: <Receipt className="w-4 h-4" /> },
  { key: 'confirmed', label: 'Confirmed', icon: <CheckCircle2 className="w-4 h-4" /> },
  { key: 'preparing', label: 'Preparing', icon: <ChefHat className="w-4 h-4" /> },
  { key: 'ready', label: 'Ready for Pickup', icon: <BellRing className="w-4 h-4" /> },
  { key: 'picked_up', label: 'Picked Up', icon: <PackageCheck className="w-4 h-4" /> },
];

export default function OrderTrackingPage() {
  const params = useParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadOrder = useCallback(async () => {
    try {
      const data = await apiFetch<{ order: Order }>(`/api/orders/${params.id}`, { auth: 'user' });
      setOrder(data.order);
    } catch (err: any) {
      setError(err.message || 'Unable to load order.');
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  useEffect(() => {
    const token = tokenStorage.getUserAccess();
    if (!token || !params.id) return;

    const es = new EventSource(`${API_URL}/api/orders/${params.id}/stream?token=${encodeURIComponent(token)}`);
    es.addEventListener('order_updated', (ev) => {
      try {
        const update = JSON.parse((ev as MessageEvent).data);
        setOrder((prev) =>
          prev
            ? {
                ...prev,
                status: update.status,
                prepTimeMins: update.prepTimeMins,
                estimatedReadyAt: update.estimatedReadyAt,
                updatedAt: update.updatedAt,
              }
            : prev
        );
      } catch {}
    });

    const poll = setInterval(loadOrder, 20000);
    return () => {
      es.close();
      clearInterval(poll);
    };
  }, [params.id, loadOrder]);

  if (loading) {
    return <div className="py-24 text-center text-sm text-[#6E6E73]">Loading your pickup tracker...</div>;
  }

  if (error || !order) {
    return (
      <div className="max-w-lg mx-auto py-24 px-4 text-center space-y-4">
        <p className="text-red-600 font-medium text-sm">{error || 'Order not found'}</p>
        <Link href="/profile" className="inline-block px-6 py-2.5 rounded-full bg-[#1D1D1F] text-white text-xs font-semibold">
          View My Orders
        </Link>
      </div>
    );
  }

  const currentIdx = STEPS.findIndex((s) => s.key === order.status);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      {/* Token Header */}
      <div className="relative overflow-hidden bg-[#0A0A0C] text-white rounded-[32px] p-7 sm:p-9 shadow-[0_24px_60px_rgba(0,0,0,0.16)] border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="absolute -top-20 -right-20 w-64 h-64 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10">
          <span className="text-[11px] uppercase tracking-[0.18em] text-amber-400 font-semibold">
            Pickup Token Number
          </span>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white mt-1.5 tabular-nums">
            {order.tokenNumber}
          </h1>
          <p className="text-xs text-neutral-200 mt-2">
            Placed {formatUsDateTime(order.createdAt)} &middot; {order.pickupSlot}
          </p>
        </div>

        <div className="relative z-10 bg-white/[0.12] backdrop-blur-xl border border-white/25 rounded-[24px] px-6 py-4 text-center min-w-[200px]">
          {order.status === 'ready' ? (
            <>
              <BellRing className="w-6 h-6 text-amber-400 mx-auto mb-1.5" />
              <p className="font-bold text-amber-300 text-sm">READY FOR PICKUP</p>
              <p className="text-[11px] text-neutral-200 mt-0.5">Show token at counter</p>
            </>
          ) : order.status === 'picked_up' ? (
            <>
              <PackageCheck className="w-6 h-6 text-emerald-400 mx-auto mb-1.5" />
              <p className="font-bold text-emerald-300 text-sm">PICKED UP</p>
              <p className="text-[11px] text-neutral-200 mt-0.5">Thank you for ordering</p>
            </>
          ) : order.status === 'cancelled' ? (
            <p className="font-bold text-red-400 text-sm">ORDER CANCELLED</p>
          ) : (
            <>
              <Clock className="w-5 h-5 text-amber-400 mx-auto mb-1.5" />
              <p className="text-[11px] text-neutral-200">Est. Ready Time</p>
              <p className="font-display font-bold text-xl text-white tabular-nums">
                {formatUsTime(order.estimatedReadyAt)}
              </p>
              <p className="text-[11px] text-amber-300 mt-0.5">~{order.prepTimeMins} mins prep</p>
            </>
          )}
        </div>
      </div>

      {/* Live Progress Bar */}
      {order.status !== 'cancelled' && (
        <div className="bg-white rounded-[28px] border border-black/[0.06] p-6 shadow-[0_4px_20px_rgba(0,0,0,0.02)]">
          <h2 className="font-semibold text-[11px] uppercase tracking-[0.18em] text-[#6E6E73] mb-5">
            Live Kitchen Status
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            {STEPS.map((st, idx) => {
              const done = idx <= currentIdx;
              const active = idx === currentIdx;
              return (
                <div
                  key={st.key}
                  className={`p-3.5 rounded-2xl border text-center transition-all ${
                    active
                      ? 'bg-[#1D1D1F] border-[#1D1D1F] text-white shadow-sm'
                      : done
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-[#F5F5F7] border-black/[0.05] text-[#6E6E73]'
                  }`}
                >
                  <div className="flex justify-center mb-1.5">{st.icon}</div>
                  <p className="text-xs font-semibold">{st.label}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Pickup Location */}
      <div className="bg-white rounded-[24px] border border-black/[0.06] p-5 flex items-start gap-3.5 shadow-[0_4px_20px_rgba(0,0,0,0.02)]">
        <MapPin className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <h3 className="font-display font-bold text-sm text-[#1D1D1F]">
            India Mart Restaurant &amp; Halal Grill (Pickup Counter)
          </h3>
          <p className="text-xs text-[#6E6E73] mt-0.5">4210 Oakwood Blvd, Suite 104, Dallas, TX 75219</p>
        </div>
      </div>

      {/* Receipt */}
      <div className="bg-white rounded-[28px] border border-black/[0.06] p-6 space-y-4 shadow-[0_4px_20px_rgba(0,0,0,0.02)]">
        <h3 className="font-display font-bold text-base text-[#1D1D1F]">Order Items</h3>
        <div className="divide-y divide-black/[0.05] text-sm">
          {order.items.map((it) => (
            <div key={it.id} className="py-3 flex justify-between gap-2">
              <div>
                <p className="font-medium text-[#1D1D1F]">
                  {it.quantity}x {it.itemName}
                </p>
                <p className="text-xs text-[#6E6E73]">
                  Spice: {it.spiceLevel}
                  {it.addons.length > 0 ? ` • + ${it.addons.map((a) => a.name).join(', ')}` : ''}
                </p>
              </div>
              <span className="font-semibold tabular-nums">{formatUsd(it.lineTotalCents)}</span>
            </div>
          ))}
        </div>

        <div className="pt-3 border-t border-black/[0.06] space-y-1.5 text-xs">
          <div className="flex justify-between text-[#6E6E73]">
            <span>Subtotal</span>
            <span className="tabular-nums">{formatUsd(order.subtotalCents)}</span>
          </div>
          {order.discountCents > 0 && (
            <div className="flex justify-between text-emerald-700 font-medium">
              <span>Discount ({order.promoCode})</span>
              <span className="tabular-nums">-{formatUsd(order.discountCents)}</span>
            </div>
          )}
          <div className="flex justify-between text-[#6E6E73]">
            <span>US Sales Tax</span>
            <span className="tabular-nums">{formatUsd(order.taxCents)}</span>
          </div>
          <div className="flex justify-between text-[#6E6E73]">
            <span>Tip</span>
            <span className="tabular-nums">{formatUsd(order.tipCents)}</span>
          </div>
          <div className="flex justify-between font-bold text-base text-[#1D1D1F] pt-2.5 border-t border-black/[0.06]">
            <span>Total</span>
            <span className="tabular-nums">{formatUsd(order.totalCents)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
