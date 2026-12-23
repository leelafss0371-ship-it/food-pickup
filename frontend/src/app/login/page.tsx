'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ConfirmationResult } from 'firebase/auth';
import { Phone, ShieldCheck, ArrowRight } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { isClientFirebaseConfigured, sendFirebasePhoneOtp } from '@/lib/firebase';
import { useAuth, UserProfile } from '@/context/AuthContext';

export default function UserLoginPage() {
  const router = useRouter();
  const { user, setUserSession } = useAuth();

  const [phone, setPhone] = useState('');
  const [fullName, setFullName] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [devOtpPreview, setDevOtpPreview] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) router.replace('/profile');
  }, [user, router]);

  const toE164Us = (raw: string) => {
    const digits = raw.replace(/\D/g, '');
    if (digits.length === 10) return `+1${digits}`;
    if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
    if (raw.startsWith('+') && digits.length >= 10) return `+${digits}`;
    return null;
  };

  const validateName = (raw: string) => {
    const trimmed = raw.trim();
    if (trimmed.length < 2) return 'Please enter your full name (at least 2 characters).';
    if (trimmed.length > 60) return 'Full name must be 60 characters or fewer.';
    if (!/^[a-zA-Z\s'.-]+$/.test(trimmed)) {
      return 'Full name can only contain letters, spaces, periods, hyphens, and apostrophes.';
    }
    return null;
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const nameError = validateName(fullName);
    if (nameError) {
      setError(nameError);
      return;
    }
    const e164 = toE164Us(phone);
    if (!e164) {
      setError('Please enter a valid 10-digit US mobile number (e.g. 469-555-0123).');
      return;
    }

    setBusy(true);
    try {
      if (isClientFirebaseConfigured) {
        const result = await sendFirebasePhoneOtp(e164, 'recaptcha-container');
        setConfirmationResult(result);
        setStep('otp');
      } else {
        const res = await apiFetch<{ devOtp?: string }>('/api/auth/user/dev-otp/request', {
          method: 'POST',
          body: JSON.stringify({ phone: e164 }),
        });
        setDevOtpPreview(res.devOtp || '');
        setStep('otp');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to send OTP.');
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
    const cleanName = fullName.trim();
    setBusy(true);
    try {
      if (isClientFirebaseConfigured && confirmationResult) {
        const cred = await confirmationResult.confirm(cleanOtp);
        const idToken = await cred.user.getIdToken();
        const res = await apiFetch<{ accessToken: string; refreshToken: string; user: UserProfile }>(
          '/api/auth/user/firebase-login',
          {
            method: 'POST',
            body: JSON.stringify({ idToken, fullName: cleanName }),
          }
        );
        setUserSession(res.accessToken, res.refreshToken, res.user);
      } else {
        const e164 = toE164Us(phone);
        const res = await apiFetch<{ accessToken: string; refreshToken: string; user: UserProfile }>(
          '/api/auth/user/dev-otp/verify',
          {
            method: 'POST',
            body: JSON.stringify({ phone: e164, otp: cleanOtp, fullName: cleanName }),
          }
        );
        setUserSession(res.accessToken, res.refreshToken, res.user);
      }
      router.push('/profile');
    } catch (err: any) {
      setError(err.message || 'Invalid OTP code.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-[78vh] flex items-center justify-center px-4 py-14">
      <div className="max-w-md w-full bg-white rounded-[32px] shadow-[0_24px_60px_rgba(0,0,0,0.08)] border border-black/[0.07] overflow-hidden animate-scale-in">
        <div className="relative bg-[#0A0A0C] text-white p-8 text-center overflow-hidden">
          <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-56 h-56 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10 w-14 h-14 bg-white rounded-2xl p-1.5 mx-auto mb-4 shadow-md">
            <img src="/images/india-mart-logo.png" alt="India Mart" className="w-full h-full object-contain" />
          </div>
          <h1 className="relative z-10 font-display text-2xl font-bold tracking-tight text-white">Sign in to India Mart</h1>
          <p className="relative z-10 text-xs text-neutral-200 mt-1.5">
            Fast pickup ordering &middot; Stay signed in for up to 30 days
          </p>
        </div>

        <div className="p-6 sm:p-8 space-y-5">
          {error && (
            <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
              {error}
            </div>
          )}

          {step === 'phone' ? (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#3A3A40] mb-1.5">
                  Full Name <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Aarav Patel"
                  className="w-full px-4 py-3 text-sm bg-[#F5F5F7] border border-black/[0.08] rounded-2xl text-[#0F0F12] focus:outline-none focus:bg-white focus:border-black/25 transition"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#3A3A40] mb-1.5">
                  US Mobile Number <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#3A3A40] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    inputMode="tel"
                    required
                    maxLength={18}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="(469) 555-0123"
                    className="w-full pl-11 pr-4 py-3 text-sm bg-[#F5F5F7] border border-black/[0.08] rounded-2xl text-[#0F0F12] focus:outline-none focus:bg-white focus:border-black/25 transition"
                  />
                </div>
              </div>
              <div id="recaptcha-container" />
              <button
                type="submit"
                disabled={busy}
                className="btn-3d-amber w-full py-3.5 rounded-full font-bold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {busy ? 'Sending OTP...' : 'Send Verification Code'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              {devOtpPreview && (
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-xs">
                  <strong>Dev Mode OTP Preview:</strong>{' '}
                  <span className="font-mono font-bold text-sm">{devOtpPreview}</span>
                </div>
              )}
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#3A3A40] mb-1.5">
                  Enter 6-Digit SMS Code <span className="text-red-600">*</span>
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
                className="btn-3d-amber w-full py-3.5 rounded-full font-bold text-sm disabled:opacity-60"
              >
                {busy ? 'Verifying...' : 'Verify & Continue'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep('phone');
                  setOtp('');
                  setDevOtpPreview('');
                }}
                className="w-full text-xs font-medium text-[#3A3A40] hover:text-[#0F0F12] transition"
              >
                Change phone number
              </button>
            </form>
          )}

          <div className="pt-4 border-t border-black/[0.06] flex items-center justify-center gap-2 text-[11px] text-[#6E6E73]">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>
              {isClientFirebaseConfigured ? 'Secured by Firebase Phone Auth' : 'Firebase Phone Auth Ready (Dev OTP Active)'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
