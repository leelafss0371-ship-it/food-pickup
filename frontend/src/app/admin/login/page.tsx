'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Mail, ShieldCheck, ArrowRight } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { AdminProfile, useAuth } from '@/context/AuthContext';

export default function AdminLoginPage() {
  const router = useRouter();
  const { admin, setAdminSession } = useAuth();

  const [email, setEmail] = useState('admin@indiamartusa.com');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [devOtp, setDevOtp] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (admin) router.replace('/admin');
  }, [admin, router]);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const trimmedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid admin email address.');
      return;
    }
    setBusy(true);
    try {
      const res = await apiFetch<{ devOtp?: string }>('/api/auth/admin/request-otp', {
        method: 'POST',
        body: JSON.stringify({ email: trimmedEmail }),
      });
      setDevOtp(res.devOtp || '');
      setStep('otp');
    } catch (err: any) {
      setError(err.message || 'Failed to send admin OTP.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanOtp = otp.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      setError('Please enter a valid 6-digit numeric OTP code.');
      return;
    }
    setBusy(true);
    try {
      const res = await apiFetch<{ token: string; admin: AdminProfile }>('/api/auth/admin/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim().toLowerCase(), otp: cleanOtp }),
      });
      setAdminSession(res.token, res.admin);
      router.push('/admin');
    } catch (err: any) {
      setError(err.message || 'Invalid OTP.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-[78vh] flex items-center justify-center px-4 py-14">
      <div className="max-w-md w-full bg-white rounded-[32px] shadow-[0_24px_60px_rgba(0,0,0,0.08)] border border-black/[0.07] overflow-hidden animate-scale-in">
        <div className="relative bg-[#0A0A0C] text-white p-8 text-center overflow-hidden">
          <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-56 h-56 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10 w-12 h-12 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center mx-auto mb-3">
            <ShieldCheck className="w-6 h-6 text-amber-400" />
          </div>
          <h1 className="relative z-10 font-display text-2xl font-bold tracking-tight text-white">Admin Portal</h1>
          <p className="relative z-10 text-xs text-neutral-200 mt-1.5">
            Email OTP Authentication &middot; Valid for 3 Days
          </p>
        </div>

        <div className="p-6 sm:p-8 space-y-5">
          {error && (
            <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
              {error}
            </div>
          )}

          {step === 'email' ? (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#6E6E73] mb-1.5">
                  Authorized Admin Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#6E6E73] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@indiamartusa.com"
                    className="w-full pl-11 pr-4 py-3 text-sm bg-[#F5F5F7] border border-black/[0.06] rounded-2xl focus:outline-none focus:bg-white focus:border-black/20 transition"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="btn-3d-amber w-full py-3.5 rounded-full font-bold text-sm inline-flex items-center justify-center gap-2"
              >
                {busy ? 'Sending Email OTP...' : 'Send Admin OTP'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              {devOtp && (
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-xs">
                  <strong>Dev Email OTP Preview:</strong>{' '}
                  <span className="font-mono font-bold text-sm">{devOtp}</span>
                </div>
              )}
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#6E6E73] mb-1.5">
                  6-Digit Email OTP
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  required
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                  className="w-full px-4 py-3.5 text-center font-mono text-2xl tracking-[0.4em] bg-[#F5F5F7] border border-black/[0.08] rounded-2xl text-[#0F0F12] focus:outline-none focus:bg-white focus:border-black/25"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="btn-3d-dark w-full py-3.5 rounded-full font-semibold text-sm disabled:opacity-60"
              >
                {busy ? 'Logging in...' : 'Login'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep('email');
                  setOtp('');
                  setDevOtp('');
                }}
                className="w-full text-xs text-[#6E6E73] hover:text-[#1D1D1F] transition"
              >
                Use another email
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
