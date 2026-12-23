'use client';

import React, { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Clock, Sparkles } from 'lucide-react';
import { HeroBanner } from '@/types';
import { resolveMediaUrl } from '@/lib/api';

export default function HeroCarousel({ banners }: { banners: HeroBanner[] }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % banners.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [banners.length]);

  if (!banners.length) return null;

  const current = banners[index % banners.length];
  const mediaSrc = resolveMediaUrl(current.mediaUrl);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6">
      <div className="relative w-full h-[440px] sm:h-[500px] lg:h-[540px] rounded-[32px] overflow-hidden bg-[#0A0A0C] shadow-[0_24px_60px_rgba(0,0,0,0.16)] border border-black/[0.08]">
        {/* Background Media */}
        {current.mediaType === 'video' ? (
          <video
            key={current.id}
            src={mediaSrc}
            autoPlay
            muted
            loop
            playsInline
            className="absolute inset-0 w-full h-full object-cover opacity-70 scale-105 transition-transform duration-1000"
          />
        ) : (
          <img
            key={current.id}
            src={mediaSrc}
            alt={current.title}
            className="absolute inset-0 w-full h-full object-cover opacity-70 scale-[1.02] transition-all duration-1000"
          />
        )}

        {/* Cinematic Gradient Overlays */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#0A0A0C]/95 via-[#0A0A0C]/65 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C]/80 via-transparent to-black/20" />
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />

        {/* Content */}
        <div className="relative z-10 h-full px-6 sm:px-16 lg:px-20 flex flex-col justify-center">
          <div className="max-w-2xl space-y-5 animate-fade-up">
            {current.badgeText && (
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-xl border border-white/20 text-amber-200 text-[11px] font-semibold tracking-wider uppercase">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                {current.badgeText}
              </span>
            )}

            <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.06] text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.45)]">
              {current.title}
            </h1>

            {current.subtitle && (
              <p className="text-sm sm:text-lg text-neutral-100 max-w-xl leading-relaxed font-normal drop-shadow-xs">
                {current.subtitle}
              </p>
            )}

            <div className="pt-2 flex flex-wrap items-center gap-3.5">
              <a
                href={current.ctaLink || '#menu'}
                className="btn-3d-amber inline-flex items-center gap-2 px-7 py-3.5 rounded-full font-bold text-sm"
              >
                {current.ctaLabel || 'Order Pickup Now'}
                <ArrowRight className="w-4 h-4" />
              </a>

              <span className="inline-flex items-center gap-2 text-xs sm:text-sm text-white font-semibold px-4 py-3 rounded-full border border-white/25 bg-black/45 backdrop-blur-xl">
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                Ready in ~15–20 mins &middot; Pickup Only
              </span>
            </div>
          </div>
        </div>

        {/* Minimalist Glass Controls */}
        {banners.length > 1 && (
          <>
            <button
              onClick={() => setIndex((i) => (i - 1 + banners.length) % banners.length)}
              className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/25 backdrop-blur-xl border border-white/15 text-white transition"
              aria-label="Previous slide"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={() => setIndex((i) => (i + 1) % banners.length)}
              className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/25 backdrop-blur-xl border border-white/15 text-white transition"
              aria-label="Next slide"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/30 backdrop-blur-xl border border-white/10">
              {banners.map((b, idx) => (
                <button
                  key={b.id}
                  onClick={() => setIndex(idx)}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    idx === index % banners.length ? 'w-6 bg-white' : 'w-1.5 bg-white/40 hover:bg-white/70'
                  }`}
                  aria-label={`Slide ${idx + 1}`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
