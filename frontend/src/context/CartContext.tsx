'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { MenuAddon, MenuItem } from '@/types';

export interface CartEntry {
  key: string;
  menuItem: MenuItem;
  quantity: number;
  spiceLevel: string;
  addons: MenuAddon[];
  specialInstructions: string;
}

interface CartContextValue {
  items: CartEntry[];
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (
    menuItem: MenuItem,
    opts?: { quantity?: number; spiceLevel?: string; addons?: MenuAddon[]; specialInstructions?: string }
  ) => void;
  updateQty: (key: string, delta: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
  subtotalCents: number;
  totalCount: number;
  promoCode: string;
  promoDiscountCents: number;
  setPromo: (code: string, discountCents: number) => void;
  clearPromo: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);
const CART_STORAGE_KEY = 'im_usa_cart_v1';

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartEntry[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [promoDiscountCents, setPromoDiscountCents] = useState(0);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) setItems(JSON.parse(saved));
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {}
  }, [items]);

  const addItem: CartContextValue['addItem'] = (menuItem, opts = {}) => {
    const quantity = opts.quantity || 1;
    const spiceLevel = opts.spiceLevel || menuItem.spiceLevels?.[0] || 'Medium';
    const addons = opts.addons || [];
    const specialInstructions = (opts.specialInstructions || '').trim();
    const addonKey = addons.map((a) => a.name).sort().join('|');
    const key = `${menuItem.id}::${spiceLevel}::${addonKey}::${specialInstructions}`;

    setItems((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) => (i.key === key ? { ...i, quantity: i.quantity + quantity } : i));
      }
      return [...prev, { key, menuItem, quantity, spiceLevel, addons, specialInstructions }];
    });
    setIsOpen(true);
  };

  const updateQty = (key: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((i) => (i.key === key ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const removeItem = (key: string) => setItems((prev) => prev.filter((i) => i.key !== key));

  const clearCart = () => {
    setItems([]);
    setPromoCode('');
    setPromoDiscountCents(0);
  };

  const subtotalCents = items.reduce((sum, entry) => {
    const base =
      entry.menuItem.isTodaysSpecial && entry.menuItem.specialPriceCents
        ? entry.menuItem.specialPriceCents
        : entry.menuItem.priceCents;
    const addonsTotal = entry.addons.reduce((aSum, a) => aSum + a.price_cents, 0);
    return sum + (base + addonsTotal) * entry.quantity;
  }, 0);

  const totalCount = items.reduce((sum, entry) => sum + entry.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        isOpen,
        openCart: () => setIsOpen(true),
        closeCart: () => setIsOpen(false),
        addItem,
        updateQty,
        removeItem,
        clearCart,
        subtotalCents,
        totalCount,
        promoCode,
        promoDiscountCents,
        setPromo: (code, discountCents) => {
          setPromoCode(code);
          setPromoDiscountCents(discountCents);
        },
        clearPromo: () => {
          setPromoCode('');
          setPromoDiscountCents(0);
        },
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
