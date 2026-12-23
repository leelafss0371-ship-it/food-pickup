import Link from 'next/link';
import { Clock, MapPin, Phone, ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-[#F2F2F7] text-[#3A3A40] border-t border-black/[0.08]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-3 gap-10">
        <div>
          <div className="flex items-center gap-3 mb-4">
            <div className="bg-white rounded-2xl p-1.5 w-11 h-11 flex items-center justify-center border border-black/[0.08] shadow-sm">
              <img src="/images/india-mart-logo.png" alt="India Mart" className="w-full h-full object-contain" />
            </div>
            <div>
              <h3 className="font-display font-bold text-base text-[#0F0F12]">India Mart USA</h3>
              <p className="text-[11px] font-medium text-[#3A3A40]">Restaurant &middot; Halal Grill &middot; Street Chaat</p>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-[#3A3A40]">
            Serving authentic North &amp; South Indian dishes, street chaat, and 100% Zabiha Halal tandoori specialties
            prepared fresh for fast counter pickup.
          </p>
        </div>

        <div className="space-y-3 text-xs">
          <h4 className="font-semibold text-[#1D1D1F] uppercase tracking-wider text-[11px] mb-3">
            Pickup Location &amp; Hours
          </h4>
          <p className="flex items-start gap-2.5">
            <MapPin className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>4210 Oakwood Blvd, Suite 104, Dallas, TX 75219</span>
          </p>
          <p className="flex items-center gap-2.5">
            <Phone className="w-4 h-4 text-amber-600 shrink-0" />
            <span>+1 (469) 555-0192</span>
          </p>
          <p className="flex items-center gap-2.5">
            <Clock className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Daily: 11:00 AM – 10:30 PM CST (Pickup Only)</span>
          </p>
        </div>

        <div className="space-y-2.5 text-xs">
          <h4 className="font-semibold text-[#1D1D1F] uppercase tracking-wider text-[11px] mb-3">Quick Links</h4>
          <div className="flex flex-col space-y-2.5">
            <Link href="/#menu" className="hover:text-[#1D1D1F] transition">Browse Full Menu</Link>
            <Link href="/#specials" className="hover:text-[#1D1D1F] transition">Today&apos;s Specials</Link>
            <Link href="/profile" className="hover:text-[#1D1D1F] transition">Order History &amp; Profile</Link>
            <Link href="/admin/login" className="inline-flex items-center gap-1.5 hover:text-[#1D1D1F] transition">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
              Restaurant Admin Login
            </Link>
          </div>
        </div>
      </div>

      <div className="border-t border-black/[0.06] py-5 text-center text-[11px] text-[#6E6E73]">
        &copy; {new Date().getFullYear()} India Mart Restaurant USA. All rights reserved. Prices in USD + applicable local sales tax.
      </div>
    </footer>
  );
}
