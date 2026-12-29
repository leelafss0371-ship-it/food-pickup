'use client';

import React, { useEffect, useState } from 'react';
import { Copy, Check, Plus, Sparkles, Tag } from 'lucide-react';
import HeroCarousel from '@/components/HeroCarousel';
import MenuSection from '@/components/MenuSection';
import { Category, FestivalOffer, HeroBanner, MenuItem } from '@/types';
import { apiFetch, formatUsd, getApiUrl, resolveMediaUrl } from '@/lib/api';
import { DEMO_BANNERS, DEMO_CATEGORIES, DEMO_ITEMS, DEMO_OFFERS } from '@/lib/demoData';
import { useCart } from '@/context/CartContext';

export default function HomePage() {
  const { addItem } = useCart();
  const [banners, setBanners] = useState<HeroBanner[]>([]);
  const [offers, setOffers] = useState<FestivalOffer[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [specials, setSpecials] = useState<MenuItem[]>([]);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDemoFallback = () => {
      setCategories(DEMO_CATEGORIES);
      setItems(DEMO_ITEMS);
      setSpecials(DEMO_ITEMS.filter((i) => i.isTodaysSpecial));
      setBanners(DEMO_BANNERS);
      setOffers(DEMO_OFFERS);
    };

    (async () => {
      if (!getApiUrl()) {
        loadDemoFallback();
        setLoading(false);
        return;
      }

      try {
        const [menuData, bannerData] = await Promise.all([
          apiFetch<{ categories: Category[]; items: MenuItem[]; todaysSpecials: MenuItem[] }>('/api/menu'),
          apiFetch<{ banners: HeroBanner[]; offers: FestivalOffer[] }>('/api/banners'),
        ]);
        setCategories(menuData.categories);
        setItems(menuData.items);
        setSpecials(menuData.todaysSpecials);
        setBanners(bannerData.banners);
        setOffers(bannerData.offers);
      } catch {
        loadDemoFallback();
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const copyCode = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-9 h-9 border-[3px] border-black/10 border-t-[#1D1D1F] rounded-full animate-spin mx-auto" />
          <p className="text-xs font-medium text-[#6E6E73] tracking-wide">Loading India Mart USA Kitchen...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-12 sm:space-y-14">
      {/* Cinematic Rounded Hero */}
      <HeroCarousel banners={banners} />

      {/* Festival Offers Bento Strip */}
      {offers.length > 0 && (
        <section id="offers" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 mb-4">
            <Tag className="w-4 h-4 text-amber-600" />
            <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-[#3A3A40]">
              Festival Offers &amp; Pickup Promos
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {offers.map((offer) => (
              <div
                key={offer.id}
                className="relative overflow-hidden card-3d rounded-[24px] p-5 flex items-center justify-between gap-4"
              >
                <div className="absolute -right-8 -top-8 w-28 h-28 bg-amber-400/20 rounded-full blur-2xl pointer-events-none" />
                <div className="relative z-10">
                  <h3 className="font-display font-bold text-base text-[#0F0F12]">{offer.title}</h3>
                  <p className="text-xs font-medium text-[#3A3A40] mt-1 leading-relaxed">{offer.description}</p>
                </div>
                <button
                  onClick={() => copyCode(offer.promoCode)}
                  className="btn-3d-dark relative z-10 shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full font-mono font-semibold text-xs"
                >
                  {copiedCode === offer.promoCode ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-amber-400" /> {offer.promoCode}
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Apple-Style Dark Showcase: Today's Specials */}
      {specials.length > 0 && (
        <section id="specials" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-[32px] bg-[#0A0A0C] text-white p-6 sm:p-10 lg:p-12 shadow-[0_24px_60px_rgba(0,0,0,0.14)] border border-white/10">
            <div className="absolute -top-32 right-0 w-[420px] h-[420px] bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-32 left-0 w-[360px] h-[360px] bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-amber-400 mb-2">
                  <Sparkles className="w-3.5 h-3.5" /> Chef&apos;s Daily Picks
                </span>
                <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                  Today&apos;s Specials.
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-neutral-200 max-w-sm">
                Limited daily batches crafted with house-roasted spices at special pickup pricing.
              </p>
            </div>

            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {specials.map((item) => {
                const price = item.specialPriceCents || item.priceCents;
                return (
                  <div
                    key={item.id}
                    className="group card-3d-dark rounded-[24px] overflow-hidden flex flex-col"
                  >
                    <div className="relative h-44 bg-white/5 overflow-hidden">
                      {item.imageUrl && (
                        <img
                          src={resolveMediaUrl(item.imageUrl)}
                          alt={item.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                        />
                      )}
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-amber-400 text-[#0F0F12] text-[10px] font-extrabold uppercase tracking-wide shadow">
                        Special Deal
                      </span>
                    </div>
                    <div className="p-4 flex-1 flex flex-col">
                      <h3 className="font-display font-bold text-base text-white">{item.name}</h3>
                      <p className="text-xs text-neutral-200 mt-1 line-clamp-2 flex-1 leading-relaxed">
                        {item.description}
                      </p>
                      <div className="mt-4 flex items-center justify-between">
                        <div className="tabular-nums">
                          <span className="font-extrabold text-base text-white">{formatUsd(price)}</span>
                          {item.specialPriceCents && (
                            <span className="ml-1.5 text-xs text-neutral-400 line-through">
                              {formatUsd(item.priceCents)}
                            </span>
                          )}
                        </div>
                        <button
                          onClick={() => addItem(item)}
                          className="btn-3d-amber w-9 h-9 rounded-full flex items-center justify-center"
                          aria-label={`Add ${item.name}`}
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Full Menu by Category */}
      <MenuSection categories={categories} items={items} />
    </div>
  );
}
