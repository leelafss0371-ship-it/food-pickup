'use client';

import React from 'react';
import Link from 'next/link';
import { BellRing, X } from 'lucide-react';
import { useNotifications } from '@/context/NotificationContext';

export default function NotificationToast() {
  const { activeToast, dismissToast } = useNotifications();

  if (!activeToast) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 max-w-sm w-full bg-[#1D1D1F]/95 backdrop-blur-2xl text-white rounded-3xl shadow-[0_24px_48px_rgba(0,0,0,0.28)] border border-white/15 p-4 flex items-start gap-3.5 animate-scale-in">
      <div className="p-2.5 rounded-2xl bg-amber-400 text-[#1D1D1F] shrink-0">
        <BellRing className="w-4 h-4" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <h4 className="font-semibold text-sm text-white">{activeToast.title}</h4>
          <button onClick={dismissToast} className="text-white/60 hover:text-white transition">
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs text-white/75 mt-1 leading-relaxed">{activeToast.message}</p>
        <Link
          href={`/orders/${activeToast.orderId}`}
          onClick={dismissToast}
          className="inline-block mt-2 text-xs font-semibold text-amber-300 hover:text-amber-200 transition"
        >
          View Token {activeToast.tokenNumber} &rarr;
        </Link>
      </div>
    </div>
  );
}
