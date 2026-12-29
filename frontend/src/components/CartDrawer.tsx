'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { apiFetch, formatUsd, getApiUrl, resolveMediaUrl } from '@/lib/api';
import { DEMO_OFFERS } from '@/lib/demoData';

export default function CartDrawer() {
  const router = useRouter();
  const {
    items,
    isOpen,
    closeCart,
    updateQty,
    removeItem,
    subtotalCents,
    promoCode,
    promoDiscountCents,
    setPromo,
    clearPromo,
  } = useCart();

  const [codeInput, setCodeInput] = useState('');
  const [promoMsg, setPromoMsg] = useState('');

  if (!isOpen) return null;

  const estimatedTax = Math.round(Math.max(0, subtotalCents - promoDiscountCents) * 0.0825);
  const estimatedTotal = Math.max(0, subtotalCents - promoDiscountCents) + estimatedTax;

  const handleApplyPromo = async () => {
    setPromoMsg('');
    const code = codeInput.trim().toUpperCase();
    if (!code) return;

    const applyDemoPromo = () => {
      const offer = DEMO_OFFERS.find((o) => o.promoCode === code && o.isActive);
      if (!offer) {
        setPromoMsg('Invalid or expired promo code.');
        return;
      }
      if (subtotalCents < offer.minOrderCents) {
        setPromoMsg(`Minimum order of ${formatUsd(offer.minOrderCents)} required for ${offer.promoCode}.`);
        return;
      }
      const discountCents =
        offer.discountType === 'percent'
          ? Math.round((subtotalCents * offer.discountValue) / 100)
          : Math.min(offer.discountValue, subtotalCents);
      setPromo(offer.promoCode, discountCents);
      setPromoMsg(`Applied ${offer.promoCode} (-${formatUsd(discountCents)})`);
    };

    if (!getApiUrl()) {
      applyDemoPromo();
      return;
    }

    try {
      const res = await apiFetch<{ valid: boolean; promoCode: string; discountCents: number; title: string }>(
        '/api/banners/offers/validate',
        {
          method: 'POST',
          body: JSON.stringify({ promoCode: code, subtotalCents }),
        }
      );
      setPromo(res.promoCode, res.discountCents);
      setPromoMsg(`Applied ${res.promoCode} (-${formatUsd(res.discountCents)})`);
    } catch (err: any) {
      if (err?.message?.includes('Failed to fetch')) {
        applyDemoPromo();
      } else {
        setPromoMsg(err.message || 'Invalid promo code');
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-black/40 backdrop-blur-md" onClick={closeCart} />
      <aside className="relative z-10 w-full max-w-md bg-white/95 backdrop-blur-2xl h-full flex flex-col shadow-[0_0_60px_rgba(0,0,0,0.2)] sm:rounded-l-[32px] overflow-hidden border-l border-black/[0.06]">
        <div className="px-6 py-5 bg-[#F5F5F7]/80 border-b border-black/[0.06] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#1D1D1F]" />
            <h2 className="font-display font-bold text-lg text-[#1D1D1F]">Your Pickup Bag</h2>
          </div>
          <button
            onClick={closeCart}
            className="p-2 rounded-full bg-black/[0.06] hover:bg-black/[0.12] text-[#1D1D1F] transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3.5">
          {items.length === 0 ? (
            <div className="text-center py-20 space-y-3">
              <div className="w-16 h-16 rounded-full bg-[#F5F5F7] flex items-center justify-center mx-auto">
                <ShoppingBag className="w-7 h-7 text-[#6E6E73]" />
              </div>
              <p className="text-[#1D1D1F] font-semibold text-sm">Your pickup bag is empty</p>
              <p className="text-xs text-[#6E6E73] max-w-xs mx-auto">
                Add fresh Halal curries, chaat, or biryani to get started.
              </p>
            </div>
          ) : (
            items.map((entry) => {
              const base =
                entry.menuItem.isTodaysSpecial && entry.menuItem.specialPriceCents
                  ? entry.menuItem.specialPriceCents
                  : entry.menuItem.priceCents;
              const unitCents = base + entry.addons.reduce((s, a) => s + a.price_cents, 0);

              return (
                <div
                  key={entry.key}
                  className="flex gap-3.5 p-3.5 rounded-2xl border border-black/[0.06] bg-[#F5F5F7]/70"
                >
                  {entry.menuItem.imageUrl && (
                    <img
                      src={resolveMediaUrl(entry.menuItem.imageUrl)}
                      alt={entry.menuItem.name}
                      className="w-16 h-16 rounded-xl object-cover shrink-0"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start gap-2">
                      <h3 className="font-semibold text-sm text-[#1D1D1F] truncate">{entry.menuItem.name}</h3>
                      <button
                        onClick={() => removeItem(entry.key)}
                        className="text-[#6E6E73] hover:text-red-600 transition"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-[#6E6E73] mt-0.5">Spice: {entry.spiceLevel}</p>
                    {entry.addons.length > 0 && (
                      <p className="text-xs text-[#6E6E73]">+ {entry.addons.map((a) => a.name).join(', ')}</p>
                    )}
                    {entry.specialInstructions && (
                      <p className="text-xs italic text-amber-700 mt-0.5">&ldquo;{entry.specialInstructions}&rdquo;</p>
                    )}

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center bg-white border border-black/[0.08] rounded-full p-0.5">
                        <button
                          onClick={() => updateQty(entry.key, -1)}
                          className="p-1.5 text-[#1D1D1F] hover:bg-[#F5F5F7] rounded-full transition"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2.5 text-xs font-semibold tabular-nums">{entry.quantity}</span>
                        <button
                          onClick={() => updateQty(entry.key, 1)}
                          className="p-1.5 text-[#1D1D1F] hover:bg-[#F5F5F7] rounded-full transition"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="font-bold text-sm text-[#1D1D1F] tabular-nums">
                        {formatUsd(unitCents * entry.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {items.length > 0 && (
          <div className="p-6 border-t border-black/[0.06] bg-white space-y-4">
            {/* Promo Code */}
            <div className="space-y-1.5">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-4 h-4 text-[#6E6E73] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={promoCode || codeInput}
                    onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                    disabled={Boolean(promoCode)}
                    placeholder="Promo code (e.g. DIWALI15)"
                    className="w-full pl-10 pr-3 py-2.5 text-xs bg-[#F5F5F7] border border-black/[0.06] rounded-full focus:outline-none focus:bg-white focus:border-black/20"
                  />
                </div>
                {promoCode ? (
                  <button
                    onClick={() => {
                      clearPromo();
                      setCodeInput('');
                      setPromoMsg('');
                    }}
                    className="px-4 py-2 text-xs font-semibold text-red-600 bg-red-50 rounded-full hover:bg-red-100 transition"
                  >
                    Remove
                  </button>
                ) : (
                  <button
                    onClick={handleApplyPromo}
                    className="px-5 py-2 text-xs font-semibold bg-[#1D1D1F] text-white rounded-full hover:bg-[#333336] transition"
                  >
                    Apply
                  </button>
                )}
              </div>
              {promoMsg && <p className="text-xs text-amber-700 font-medium pl-2">{promoMsg}</p>}
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-[#6E6E73]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatUsd(subtotalCents)}</span>
              </div>
              {promoDiscountCents > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Festival Discount ({promoCode})</span>
                  <span className="tabular-nums">-{formatUsd(promoDiscountCents)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#6E6E73]">
                <span>Est. US Sales Tax (8.25%)</span>
                <span className="tabular-nums">{formatUsd(estimatedTax)}</span>
              </div>
              <div className="flex justify-between font-bold text-base text-[#1D1D1F] pt-2 border-t border-black/[0.06]">
                <span>Estimated Total</span>
                <span className="tabular-nums">{formatUsd(estimatedTotal)}</span>
              </div>
            </div>

            <button
              onClick={() => {
                closeCart();
                router.push('/checkout');
              }}
              className="btn-3d-amber w-full py-3.5 rounded-full font-bold text-sm"
            >
              Proceed to Pickup Checkout
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
