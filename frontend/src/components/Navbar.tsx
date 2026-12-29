'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bell, MapPin, Menu, ShoppingBag, User, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useNotifications } from '@/context/NotificationContext';
import { formatUsd } from '@/lib/api';

export default function Navbar() {
  const pathname = usePathname();
  const { user } = useAuth();
  const { totalCount, subtotalCents, isOpen, openCart } = useCart();
  const { notifications, unreadCount, markAllRead } = useNotifications();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  if (pathname?.startsWith('/admin')) {
    return null;
  }

  return (
    <>
    <header className="sticky top-0 z-40">
      {/* Minimalist Top Ribbon */}
      <div className="bg-[#1D1D1F] text-white/80 text-[11px] py-1.5 px-4 text-center flex items-center justify-center gap-2 tracking-wide">
        <MapPin className="w-3 h-3 text-amber-400 shrink-0" />
        <span>
          <strong className="text-white font-semibold">Pickup Only</strong> &middot; 4210 Oakwood Blvd, Dallas, TX &middot; 100% Zabiha Halal Kitchen
        </span>
      </div>

      {/* Frosted Glass Navigation Bar */}
      <div className="bg-white/80 backdrop-blur-2xl border-b border-black/[0.06]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-3 shrink-0 group">
            <div className="bg-[#F5F5F7] rounded-2xl p-1.5 w-10 h-10 flex items-center justify-center overflow-hidden border border-black/[0.06] group-hover:scale-105 transition-transform duration-300">
              <img
                src="/images/india-mart-logo.png"
                alt="India Mart Restaurant Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="leading-tight">
              <span className="font-display font-bold text-base tracking-tight text-[#0F0F12] block">
                India Mart
              </span>
              <span className="text-[10px] uppercase tracking-[0.16em] text-[#3A3A40] font-semibold block">
                USA Kitchen &amp; Chaat
              </span>
            </div>
          </Link>

          {/* Desktop Links */}
          <nav className="hidden md:flex items-center gap-5 lg:gap-7 text-[13px] font-semibold text-[#1D1D1F] whitespace-nowrap">
            <Link href="/#specials" className="hover:text-amber-600 transition-colors">
              Specials
            </Link>
            <Link href="/#offers" className="hover:text-amber-600 transition-colors">
              Offers
            </Link>
            <Link href="/#menu" className="hover:text-amber-600 transition-colors">
              Menu
            </Link>
            {user && (
              <Link href="/profile" className="hover:text-amber-600 transition-colors">
                Orders &amp; Profile
              </Link>
            )}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {user && (
              <div className="relative">
                <button
                  onClick={() => {
                    setNotifOpen((o) => !o);
                    if (!notifOpen && unreadCount > 0) markAllRead();
                  }}
                  className="relative p-2.5 rounded-full bg-[#F5F5F7] hover:bg-black/[0.07] text-[#1D1D1F] transition"
                  aria-label="Order notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 bg-amber-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow-sm">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2.5 w-80 bg-white/95 backdrop-blur-2xl text-[#1D1D1F] rounded-3xl shadow-[0_24px_48px_rgba(0,0,0,0.14)] border border-black/[0.08] overflow-hidden z-50 animate-scale-in">
                    <div className="px-4 py-3 bg-[#F5F5F7]/80 border-b border-black/[0.06] flex items-center justify-between">
                      <span className="font-semibold text-xs uppercase tracking-wider text-[#6E6E73]">
                        Order Updates
                      </span>
                      <button
                        onClick={() => setNotifOpen(false)}
                        className="text-xs font-medium text-[#6E6E73] hover:text-[#1D1D1F]"
                      >
                        Done
                      </button>
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-black/[0.05]">
                      {notifications.length === 0 ? (
                        <p className="p-6 text-xs text-[#6E6E73] text-center">No notifications yet.</p>
                      ) : (
                        notifications.map((n) => (
                          <Link
                            key={n.id}
                            href={`/orders/${n.orderId}`}
                            onClick={() => setNotifOpen(false)}
                            className="block p-3.5 hover:bg-[#F5F5F7] transition"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-xs text-[#1D1D1F]">{n.title}</span>
                              {n.tokenNumber && (
                                <span className="text-[10px] font-mono font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full">
                                  {n.tokenNumber}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#6E6E73] mt-1">{n.message}</p>
                          </Link>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {user ? (
              <Link
                href="/profile"
                className="btn-3d-light hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-full"
              >
                <User className="w-3.5 h-3.5 text-amber-600" />
                <span className="max-w-[110px] truncate">{user.fullName || user.phone}</span>
              </Link>
            ) : (
              <Link
                href="/login"
                className="btn-3d-light hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-full"
              >
                <User className="w-3.5 h-3.5 text-amber-600" />
                Sign In
              </Link>
            )}

            {/* Cart Pill (Desktop / Tablet only; mobile uses bottom-center floating button & menu item) */}
            <button
              onClick={openCart}
              className="btn-3d-dark relative hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-full font-semibold text-xs sm:text-sm"
            >
              <ShoppingBag className="w-4 h-4 text-amber-400" />
              <span>Bag</span>
              {totalCount > 0 && (
                <span className="bg-amber-400 text-[#0F0F12] text-[11px] font-bold px-1.5 py-0.2 rounded-full min-w-[20px] text-center tabular-nums">
                  {totalCount}
                </span>
              )}
            </button>

            {/* Mobile Hamburger */}
            <button
              onClick={() => setMobileOpen((o) => !o)}
              className="md:hidden p-2 rounded-full hover:bg-[#F5F5F7] text-[#1D1D1F]"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-white/95 backdrop-blur-2xl border-b border-black/[0.08] px-5 py-4 space-y-2.5 text-sm font-medium text-[#1D1D1F]">
          <Link href="/#specials" onClick={() => setMobileOpen(false)} className="block py-2 border-b border-black/[0.05]">
            Today&apos;s Specials
          </Link>
          <Link href="/#offers" onClick={() => setMobileOpen(false)} className="block py-2 border-b border-black/[0.05]">
            Festival Offers
          </Link>
          <Link href="/#menu" onClick={() => setMobileOpen(false)} className="block py-2 border-b border-black/[0.05]">
            Full Menu
          </Link>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              openCart();
            }}
            className="w-full flex items-center justify-between py-2 border-b border-black/[0.05] text-left"
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-amber-600" />
              Pickup Cart
            </span>
            {totalCount > 0 && (
              <span className="bg-[#1D1D1F] text-white text-xs font-bold px-2 py-0.5 rounded-full tabular-nums">
                {totalCount}
              </span>
            )}
          </button>
          {user ? (
            <Link href="/profile" onClick={() => setMobileOpen(false)} className="block py-2 font-semibold text-amber-700">
              My Orders &amp; Profile
            </Link>
          ) : (
            <Link href="/login" onClick={() => setMobileOpen(false)} className="block py-2 font-semibold text-amber-700">
              Sign In with Mobile OTP
            </Link>
          )}
        </div>
      )}
    </header>

    {/* Mobile Fixed Bottom-Center Floating Cart Button (only when cart has items) */}
    {totalCount > 0 && !isOpen && pathname !== '/checkout' && (
      <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 sm:hidden animate-scale-in">
        <button
          onClick={openCart}
          className="btn-3d-dark inline-flex items-center gap-3 px-5 py-3 rounded-full font-semibold text-sm whitespace-nowrap shadow-[0_16px_40px_rgba(0,0,0,0.32)]"
        >
          <ShoppingBag className="w-4 h-4 text-amber-400 shrink-0" />
          <span>View Cart</span>
          <span className="bg-amber-400 text-[#0F0F12] text-xs font-bold px-2 py-0.5 rounded-full tabular-nums">
            {totalCount}
          </span>
          <span className="text-xs text-neutral-300 font-medium tabular-nums border-l border-white/20 pl-2.5">
            {formatUsd(subtotalCents)}
          </span>
        </button>
      </div>
    )}
    </>
  );
}
