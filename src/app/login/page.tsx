'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useShop } from '@/components/ShopProvider';
import { api, type Customer } from '@/lib/api';
import { SKIN_TYPES, normalizePhone } from '@/lib/format';

type Step = 'phone' | 'code' | 'profile';

/** Only same-site paths may be used as the page to return to after login. */
function safeNext(raw: string | null): string {
  return raw && raw.startsWith('/') && !raw.startsWith('//') ? raw : '/account';
}

function LoginFlow() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get('next'));
  const { signIn, updateCustomer, customer, authChecked } = useShop();

  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState(params.get('phone') ?? '');
  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState('');
  const [resendIn, setResendIn] = useState(0);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [skin, setSkin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const codeRef = useRef<HTMLInputElement>(null);

  // Already signed in: go on, or finish a profile that was left without a name.
  useEffect(() => {
    if (!authChecked || !customer || step !== 'phone') return;
    if (customer.full_name) {
      router.replace(next);
    } else {
      setPhone(customer.phone);
      setStep('profile');
    }
  }, [authChecked, customer, next, router, step]);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  useEffect(() => {
    if (step === 'code') codeRef.current?.focus();
  }, [step]);

  const sendCode = async () => {
    setError('');
    const p = normalizePhone(phone);
    if (!p) return setError('Enter an 11-digit mobile number starting with 01.');
    setBusy(true);
    try {
      const res = await api<{ phone: string; dev_code?: string }>('/shop/auth/otp/send', { method: 'POST', body: { phone: p }, auth: false });
      setPhone(res.phone);
      setDevCode(res.dev_code ?? '');
      setCode('');
      setResendIn(60);
      setStep('code');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    setError('');
    if (!/^\d{6}$/.test(code)) return setError('Enter the 6-digit code from the SMS.');
    setBusy(true);
    try {
      const res = await api<{ token: string; customer: Customer; is_new: boolean }>('/shop/auth/otp/verify', {
        method: 'POST',
        body: { phone, code },
        auth: false,
      });
      signIn(res.token, res.customer);
      if (res.is_new) {
        setStep('profile');
      } else {
        router.replace(next);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const createProfile = async () => {
    setError('');
    if (name.trim().length < 2) return setError('Please enter your full name.');
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Enter a valid email, or leave it empty.');
    setBusy(true);
    try {
      const updated = await api<Customer>('/shop/me', { method: 'PUT', body: { full_name: name.trim(), email: email.trim(), skin_type: skin } });
      updateCustomer(updated);
      router.replace(next);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  const stepIndex = step === 'phone' ? 0 : step === 'code' ? 1 : 2;

  return (
    <form
      className="card auth-card"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (busy) return;
        if (step === 'phone') void sendCode();
        else if (step === 'code') void verify();
        else void createProfile();
      }}
    >
      <div className="progress" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span key={i} className={i <= stepIndex ? 'on' : ''} />
        ))}
      </div>

      {step === 'phone' && (
        <>
          <h1 style={{ margin: 0, fontSize: 26 }}>Log in or create your profile</h1>
          <p className="muted" style={{ margin: 0 }}>
            Enter your mobile number. We will send a 6-digit code by SMS. No password needed.
          </p>
          <p className="guest-note" style={{ margin: 0, fontSize: 14 }}>
            <span>
              Logging in is optional. You can <Link href="/cart">order without an account</Link>.
            </span>
          </p>
          <label className="field" htmlFor="l-phone">
            Mobile number
            <span className="phone-input">
              <span>+88</span>
              <input
                id="l-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                inputMode="tel"
                placeholder="01XXXXXXXXX"
                autoComplete="tel"
                autoFocus
              />
            </span>
          </label>
          <button type="submit" className="btn btn-primary btn-lg" disabled={busy}>
            {busy ? 'Sending…' : 'Send code'}
          </button>
        </>
      )}

      {step === 'code' && (
        <>
          <h1 style={{ margin: 0, fontSize: 26 }}>Enter the code</h1>
          <p className="muted" style={{ margin: 0 }}>
            We sent a 6-digit code to <strong style={{ color: 'var(--ink)' }}>{phone}</strong>.{' '}
            <button type="button" className="link-btn" onClick={() => { setStep('phone'); setError(''); }}>
              Change number
            </button>
          </p>
          {devCode && (
            <p className="alert alert-info" style={{ margin: 0 }}>
              Development mode, no SMS is sent. Your code is <strong>{devCode}</strong>.
            </p>
          )}
          <label className="field" htmlFor="l-code">
            6-digit code
            <input
              id="l-code"
              ref={codeRef}
              className="otp-input"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
            />
          </label>
          <button type="submit" className="btn btn-primary btn-lg" disabled={busy}>
            {busy ? 'Checking…' : 'Verify'}
          </button>
          <button type="button" className="btn btn-ghost" disabled={resendIn > 0 || busy} onClick={() => void sendCode()}>
            {resendIn > 0 ? `Resend code in ${resendIn}s` : 'Resend code'}
          </button>
        </>
      )}

      {step === 'profile' && (
        <>
          <h1 style={{ margin: 0, fontSize: 26 }}>Create your profile</h1>
          <p className="muted" style={{ margin: 0 }}>
            Your number <strong style={{ color: 'var(--ink)' }}>{phone}</strong> is verified. Tell us a little about you so we can
            deliver faster and suggest the right products.
          </p>
          <label className="field" htmlFor="p-name">
            Full name
            <input id="p-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" autoFocus />
          </label>
          <label className="field" htmlFor="p-email">
            Email <span className="hint">optional, for receipts</span>
            <input id="p-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </label>
          <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className="field" style={{ marginBottom: 8 }}>
              Skin type <span className="hint">optional</span>
            </legend>
            <div className="chips">
              {SKIN_TYPES.map((s) => (
                <button key={s} type="button" className="chip" aria-pressed={skin === s} onClick={() => setSkin(skin === s ? '' : s)}>
                  {s}
                </button>
              ))}
            </div>
          </fieldset>
          <button type="submit" className="btn btn-primary btn-lg" disabled={busy}>
            {busy ? 'Saving…' : 'Create profile'}
          </button>
        </>
      )}

      {error && (
        <p className="alert alert-error" role="alert" style={{ margin: 0 }}>
          {error}
        </p>
      )}
      <p className="muted" style={{ margin: 0, fontSize: 12, textAlign: 'center' }}>
        We only use your number for your orders and login.
      </p>
    </form>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="card auth-card skeleton" style={{ height: 320 }} />}>
      <LoginFlow />
    </Suspense>
  );
}
