'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Clock, MapPin, ShoppingBag } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { apiFetch, formatUsd } from '@/lib/api';
import { Order } from '@/types';

export default function CheckoutPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { items, subtotalCents, promoCode, promoDiscountCents, clearCart } = useCart();

  const [customerName, setCustomerName] = useState(user?.fullName || '');
  const [pickupSlot, setPickupSlot] = useState('ASAP');
  const [tipPercent, setTipPercent] = useState<number>(10);
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const taxableCents = Math.max(0, subtotalCents - promoDiscountCents);
  const taxCents = Math.round(taxableCents * 0.0825);
  const tipCents = Math.round((subtotalCents * tipPercent) / 100);
  const totalCents = taxableCents + taxCents + tipCents;

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-[#F5F5F7] flex items-center justify-center mx-auto">
          <ShoppingBag className="w-7 h-7 text-[#6E6E73]" />
        </div>
        <h1 className="font-display text-2xl font-bold text-[#1D1D1F]">Your pickup bag is empty</h1>
        <Link
          href="/#menu"
          className="inline-block px-6 py-3 rounded-full bg-[#1D1D1F] text-white font-semibold text-sm hover:bg-[#333336] transition"
        >
          Browse Menu
        </Link>
      </div>
    );
  }

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push('/login');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        customerName: customerName.trim() || user.fullName || 'Guest',
        pickupSlot,
        tipCents,
        promoCode,
        specialInstructions,
        items: items.map((entry) => ({
          menuItemId: entry.menuItem.id,
          itemName: entry.menuItem.name,
          quantity: entry.quantity,
          spiceLevel: entry.spiceLevel,
          addons: entry.addons.map((a) => a.name),
          specialInstructions: entry.specialInstructions,
        })),
      };

      const res = await apiFetch<{ order: Order }>('/api/orders', {
        method: 'POST',
        auth: 'user',
        body: JSON.stringify(payload),
      });

      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission().catch(() => {});
      }

      clearCart();
      router.push(`/orders/${res.order.id}`);
    } catch (err: any) {
      setError(err.message || 'Could not place order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8">
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F5F5F7] border border-black/[0.06] text-[#1D1D1F] text-xs font-semibold uppercase tracking-wider">
          <MapPin className="w-3.5 h-3.5 text-amber-600" /> Pickup Only Order
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#1D1D1F] mt-3">
          Pickup Checkout.
        </h1>
      </div>

      {!user && (
        <div className="mb-6 p-5 rounded-[24px] bg-amber-50/80 border border-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <p className="text-sm text-amber-950 font-medium">
            Sign in with your US mobile number to receive your live Order Token # and Ready-for-Pickup alerts.
          </p>
          <Link
            href="/login"
            className="px-5 py-2.5 rounded-full bg-[#1D1D1F] text-white text-xs font-semibold shrink-0 hover:bg-[#333336] transition"
          >
            Sign In with Mobile OTP
          </Link>
        </div>
      )}

      {error && (
        <div className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
      )}

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {/* Pickup Location */}
          <div className="bg-white rounded-[28px] border border-black/[0.06] p-6 space-y-2 shadow-[0_4px_20px_rgba(0,0,0,0.02)]">
            <h2 className="font-display font-bold text-base text-[#1D1D1F]">1. Pickup Location (USA)</h2>
            <p className="text-sm text-[#1D1D1F] font-medium">India Mart Restaurant &amp; Halal Grill</p>
            <p className="text-xs text-[#6E6E73]">
              4210 Oakwood Blvd, Suite 104, Dallas, TX 75219 &middot; +1 (469) 555-0192
            </p>
          </div>

          {/* Contact & Pickup Time */}
          <div className="bg-white rounded-[28px] border border-black/[0.06] p-6 space-y-5 shadow-[0_4px_20px_rgba(0,0,0,0.02)]">
            <h2 className="font-display font-bold text-base text-[#1D1D1F]">2. Pickup Details</h2>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#6E6E73] mb-1.5">
                Pickup Name
              </label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Name for counter pickup"
                className="w-full px-4 py-3 text-sm bg-[#F5F5F7] border border-black/[0.06] rounded-2xl focus:outline-none focus:bg-white focus:border-black/20 transition"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#6E6E73] mb-2">
                Pickup Time
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {['ASAP', 'In 30 mins', 'In 45 mins', 'In 1 hour'].map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setPickupSlot(slot)}
                    className={`py-2.5 px-3 rounded-full text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
                      pickupSlot === slot
                        ? 'bg-[#1D1D1F] text-white shadow-xs'
                        : 'bg-[#F5F5F7] text-[#6E6E73] hover:text-[#1D1D1F]'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#6E6E73] mb-1.5">
                Order Notes (Optional)
              </label>
              <textarea
                rows={2}
                value={specialInstructions}
                onChange={(e) => setSpecialInstructions(e.target.value)}
                placeholder="Utensils, extra napkins, curbside arrival note..."
                className="w-full p-3.5 text-sm bg-[#F5F5F7] border border-black/[0.06] rounded-2xl focus:outline-none focus:bg-white focus:border-black/20 transition"
              />
            </div>
          </div>

          {/* US Tip */}
          <div className="bg-white rounded-[28px] border border-black/[0.06] p-6 space-y-3 shadow-[0_4px_20px_rgba(0,0,0,0.02)]">
            <h2 className="font-display font-bold text-base text-[#1D1D1F]">
              3. Support Our Kitchen Staff (Optional Tip)
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[0, 10, 15, 18].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => setTipPercent(pct)}
                  className={`py-2.5 rounded-full text-xs font-semibold transition tabular-nums ${
                    tipPercent === pct
                      ? 'bg-[#1D1D1F] text-white shadow-xs'
                      : 'bg-[#F5F5F7] text-[#6E6E73] hover:text-[#1D1D1F]'
                  }`}
                >
                  {pct === 0 ? 'No Tip' : `${pct}% (${formatUsd(Math.round((subtotalCents * pct) / 100))})`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="bg-white rounded-[28px] border border-black/[0.06] p-6 h-fit space-y-4 shadow-[0_12px_36px_rgba(0,0,0,0.05)]">
          <h2 className="font-display font-bold text-lg text-[#1D1D1F]">Order Summary</h2>
          <div className="divide-y divide-black/[0.05] max-h-60 overflow-y-auto text-sm">
            {items.map((entry) => {
              const base =
                entry.menuItem.isTodaysSpecial && entry.menuItem.specialPriceCents
                  ? entry.menuItem.specialPriceCents
                  : entry.menuItem.priceCents;
              const unit = base + entry.addons.reduce((s, a) => s + a.price_cents, 0);
              return (
                <div key={entry.key} className="py-3 flex justify-between gap-2">
                  <div>
                    <p className="font-medium text-[#1D1D1F]">
                      {entry.quantity}x {entry.menuItem.name}
                    </p>
                    <p className="text-xs text-[#6E6E73]">{entry.spiceLevel}</p>
                  </div>
                  <span className="font-semibold tabular-nums">{formatUsd(unit * entry.quantity)}</span>
                </div>
              );
            })}
          </div>

          <div className="space-y-2 pt-3 border-t border-black/[0.06] text-xs">
            <div className="flex justify-between text-[#6E6E73]">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatUsd(subtotalCents)}</span>
            </div>
            {promoDiscountCents > 0 && (
              <div className="flex justify-between text-emerald-700 font-medium">
                <span>Promo ({promoCode})</span>
                <span className="tabular-nums">-{formatUsd(promoDiscountCents)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#6E6E73]">
              <span>US Sales Tax (8.25%)</span>
              <span className="tabular-nums">{formatUsd(taxCents)}</span>
            </div>
            <div className="flex justify-between text-[#6E6E73]">
              <span>Tip ({tipPercent}%)</span>
              <span className="tabular-nums">{formatUsd(tipCents)}</span>
            </div>
            <div className="flex justify-between font-bold text-base text-[#1D1D1F] pt-2.5 border-t border-black/[0.06]">
              <span>Total (USD)</span>
              <span className="tabular-nums">{formatUsd(totalCents)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-3d-amber w-full py-3.5 rounded-full font-bold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <CheckCircle2 className="w-4 h-4" />
            {submitting ? 'Placing Pickup Order...' : 'Place Pickup Order'}
          </button>
          <p className="text-[11px] text-center text-[#6E6E73]">
            Pay at counter upon pickup &middot; Instant Token # generated
          </p>
        </div>
      </form>
    </div>
  );
}
