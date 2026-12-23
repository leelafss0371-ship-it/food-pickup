'use client';

import React, { useMemo, useState } from 'react';
import { Clock, Flame, Leaf, Plus, Search, Sparkles, X } from 'lucide-react';
import { Category, MenuAddon, MenuItem } from '@/types';
import { useCart } from '@/context/CartContext';
import { formatUsd, resolveMediaUrl } from '@/lib/api';

interface MenuSectionProps {
  categories: Category[];
  items: MenuItem[];
}

export default function MenuSection({ categories, items }: MenuSectionProps) {
  const { addItem } = useCart();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [dietFilter, setDietFilter] = useState<'all' | 'veg' | 'vegan' | 'gf'>('all');

  const [modalItem, setModalItem] = useState<MenuItem | null>(null);
  const [spiceLevel, setSpiceLevel] = useState('Medium');
  const [selectedAddons, setSelectedAddons] = useState<MenuAddon[]>([]);
  const [notes, setNotes] = useState('');
  const [qty, setQty] = useState(1);

  const openCustomize = (item: MenuItem) => {
    setModalItem(item);
    setSpiceLevel(item.spiceLevels?.[0] || 'Medium');
    setSelectedAddons([]);
    setNotes('');
    setQty(1);
  };

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (selectedCategory !== 'all' && item.categoryId !== selectedCategory) return false;
      if (dietFilter === 'veg' && !item.isVegetarian) return false;
      if (dietFilter === 'vegan' && !item.isVegan) return false;
      if (dietFilter === 'gf' && !item.isGlutenFree) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          (item.categoryName || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, selectedCategory, dietFilter, search]);

  const toggleAddon = (addon: MenuAddon) => {
    setSelectedAddons((prev) =>
      prev.some((a) => a.name === addon.name) ? prev.filter((a) => a.name !== addon.name) : [...prev, addon]
    );
  };

  return (
    <section id="menu" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-7">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-600 block mb-1.5">
            Crafted Fresh Daily
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F0F12]">
            Explore the Menu.
          </h2>
          <p className="text-sm font-medium text-[#3A3A40] mt-1.5">
            Prepared to order for fast counter pickup &middot; 100% Zabiha Halal &middot; USD Pricing
          </p>
        </div>

        {/* Search & Segmented Dietary Control */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#3A3A40] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search biryani, chaat, naan..."
              className="pl-10 pr-4 py-2.5 text-sm bg-white border border-black/15 rounded-full w-full sm:w-64 text-[#0F0F12] placeholder:text-[#52525B] shadow-xs focus:outline-none focus:border-black/30 focus:ring-4 focus:ring-black/[0.05] transition"
            />
          </div>

          <div className="inline-flex items-center p-1 rounded-full bg-[#EAEAEE] border border-black/[0.08] shrink-0 overflow-x-auto no-scrollbar max-w-full">
            {[
              { id: 'all', label: 'All' },
              { id: 'veg', label: 'Vegetarian' },
              { id: 'vegan', label: 'Vegan' },
              { id: 'gf', label: 'Gluten-Free' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setDietFilter(f.id as any)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                  dietFilter === f.id
                    ? 'bg-white text-[#0F0F12] shadow-sm'
                    : 'text-[#3A3A40] hover:text-[#0F0F12]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-3 mb-7">
        <button
          onClick={() => setSelectedCategory('all')}
          className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap ${
            selectedCategory === 'all' ? 'btn-3d-dark' : 'btn-3d-light'
          }`}
        >
          All Dishes
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap ${
              selectedCategory === cat.id ? 'btn-3d-dark' : 'btn-3d-light'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Items Grid */}
      {filteredItems.length === 0 ? (
        <div className="text-center py-20 bg-[#F5F5F7] rounded-[28px] border border-black/[0.05]">
          <p className="text-[#6E6E73] font-medium text-sm">No dishes match your current filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {filteredItems.map((item) => {
            const effectivePrice =
              item.isTodaysSpecial && item.specialPriceCents ? item.specialPriceCents : item.priceCents;

            return (
              <div
                key={item.id}
                className="group card-3d rounded-[28px] overflow-hidden flex flex-col"
              >
                <div className="relative h-52 bg-[#F5F5F7] overflow-hidden">
                  {item.imageUrl ? (
                    <img
                      src={resolveMediaUrl(item.imageUrl)}
                      alt={item.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#6E6E73] text-sm">
                      India Mart Kitchen
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                  <div className="absolute top-3.5 left-3.5 flex flex-wrap gap-1.5">
                    {item.isTodaysSpecial && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-400 text-[#1D1D1F] text-[11px] font-bold shadow-sm">
                        <Sparkles className="w-3 h-3" />
                        Special
                      </span>
                    )}
                    {item.isHalal && (
                      <span className="px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-white text-[10px] font-semibold tracking-wide">
                        HALAL
                      </span>
                    )}
                    {item.isVegetarian && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600/90 backdrop-blur-md text-white text-[10px] font-semibold">
                        <Leaf className="w-2.5 h-2.5" /> VEG
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex justify-between items-start gap-3">
                    <h3 className="font-display font-bold text-lg text-[#0F0F12] leading-snug">{item.name}</h3>
                    <div className="text-right shrink-0 tabular-nums">
                      <span className="font-extrabold text-base text-[#0F0F12]">{formatUsd(effectivePrice)}</span>
                      {item.isTodaysSpecial && item.specialPriceCents && (
                        <span className="block text-xs text-[#52525B] line-through">
                          {formatUsd(item.priceCents)}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-xs font-medium text-[#3A3A40] mt-2 line-clamp-2 leading-relaxed flex-1">
                    {item.description}
                  </p>

                  <div className="mt-4 pt-3.5 border-t border-black/[0.08] flex items-center justify-between text-xs text-[#3A3A40] font-semibold">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-amber-600" />
                      {item.prepTimeMins} min prep
                    </span>
                    {item.calories && <span className="tabular-nums">{item.calories} cal</span>}
                  </div>

                  <div className="mt-4 flex gap-3">
                    <button
                      onClick={() => openCustomize(item)}
                      className="btn-3d-light flex-1 py-2.5 px-3 rounded-full text-xs font-bold"
                    >
                      Customize
                    </button>
                    <button
                      onClick={() => addItem(item)}
                      className="btn-3d-amber flex-1 py-2.5 px-3 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add to Bag
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Apple-style Customize Modal */}
      {modalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-md">
          <div className="bg-white rounded-[28px] max-w-md w-full overflow-hidden shadow-[0_32px_64px_rgba(0,0,0,0.22)] border border-black/[0.08] animate-scale-in">
            <div className="px-6 py-4 bg-[#F5F5F7] border-b border-black/[0.06] flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-[#1D1D1F]">{modalItem.name}</h3>
              <button
                onClick={() => setModalItem(null)}
                className="p-1.5 rounded-full bg-black/[0.06] hover:bg-black/[0.12] text-[#1D1D1F] transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              <p className="text-sm text-[#6E6E73] leading-relaxed">{modalItem.description}</p>

              {/* Spice Level */}
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6E73] flex items-center gap-1.5 mb-2.5">
                  <Flame className="w-3.5 h-3.5 text-amber-600" /> Spice Level
                </label>
                <div className="flex flex-wrap gap-2">
                  {(modalItem.spiceLevels || ['Mild', 'Medium', 'Hot']).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setSpiceLevel(lvl)}
                      className={`px-4 py-2 rounded-full text-xs font-semibold transition-all ${
                        spiceLevel === lvl
                          ? 'bg-[#1D1D1F] text-white shadow-xs'
                          : 'bg-[#F5F5F7] text-[#6E6E73] hover:text-[#1D1D1F]'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              {/* Add-ons */}
              {modalItem.addons && modalItem.addons.length > 0 && (
                <div>
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6E73] block mb-2.5">
                    Optional Add-ons
                  </label>
                  <div className="space-y-2">
                    {modalItem.addons.map((addon) => {
                      const checked = selectedAddons.some((a) => a.name === addon.name);
                      return (
                        <label
                          key={addon.name}
                          className={`flex items-center justify-between p-3 rounded-2xl border cursor-pointer transition ${
                            checked
                              ? 'bg-amber-50/70 border-amber-400'
                              : 'bg-[#F5F5F7]/70 border-black/[0.06] hover:bg-[#F5F5F7]'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleAddon(addon)}
                              className="accent-[#1D1D1F] w-4 h-4 rounded"
                            />
                            <span className="text-sm font-medium text-[#1D1D1F]">{addon.name}</span>
                          </div>
                          <span className="text-xs font-bold text-[#1D1D1F] tabular-nums">
                            +{formatUsd(addon.price_cents)}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Special Instructions */}
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6E73] block mb-2">
                  Special Kitchen Instructions
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Allergies, no onions, extra crispy..."
                  className="w-full p-3 text-sm bg-[#F5F5F7] border border-black/[0.06] rounded-2xl focus:outline-none focus:bg-white focus:border-black/20 transition"
                />
              </div>

              <div className="flex items-center justify-between pt-2 gap-4">
                <div className="inline-flex items-center bg-[#F5F5F7] border border-black/[0.06] rounded-full p-1">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="w-8 h-8 rounded-full hover:bg-white font-bold text-sm transition"
                  >
                    -
                  </button>
                  <span className="px-3 text-sm font-bold tabular-nums">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => q + 1)}
                    className="w-8 h-8 rounded-full hover:bg-white font-bold text-sm transition"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    addItem(modalItem, {
                      quantity: qty,
                      spiceLevel,
                      addons: selectedAddons,
                      specialInstructions: notes,
                    });
                    setModalItem(null);
                  }}
                  className="flex-1 py-3 px-6 rounded-full bg-[#1D1D1F] hover:bg-[#333336] text-white font-semibold text-sm shadow-sm transition active:scale-[0.98]"
                >
                  Add to Bag
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
