'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useShop } from '@/components/ShopProvider';
import { api, type Customer, type ShopConfig } from '@/lib/api';
import { firebaseMessage, loadFirebaseLogin, type FirebaseLogin, type SignInResult } from '@/lib/firebase';
import { SKIN_TYPES, normalizePhone } from '@/lib/format';

type Step = 'start' | 'code' | 'verify' | 'profile';

/** Only same-site paths may be used as the page to return to after login. */
function safeNext(raw: string | null): string {
  return raw && raw.startsWith('/') && !raw.startsWith('//') ? raw : '/account';
}

function LoginFlow() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get('next'));
  const { signIn, updateCustomer, customer, authChecked } = useShop();

  const [step, setStep] = useState<Step>('start');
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

  // Which logins the shop offers comes from the server.
  const [config, setConfig] = useState<ShopConfig | null>(null);
  const [configFailed, setConfigFailed] = useState(false);
  const [firebase, setFirebase] = useState<FirebaseLogin | null>(null);
  const [emailMode, setEmailMode] = useState<'login' | 'signup' | 'reset'>('login');
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState('');
  const [useSms, setUseSms] = useState(false);

  useEffect(() => {
    api<ShopConfig>('/shop/config', { auth: false })
      .then((c) => {
        setConfig(c);
        // Loaded before the click: browsers block a popup that opens after a wait.
        if (c.firebase) loadFirebaseLogin(c.firebase).then(setFirebase).catch(() => setConfigFailed(true));
      })
      .catch(() => setConfigFailed(true));
  }, []);

  // Already signed in: go on, or finish a profile that was left without a name.
  useEffect(() => {
    if (!authChecked || !customer || step !== 'start') return;
    if (customer.full_name) {
      router.replace(next);
    } else {
      setPhone(customer.phone);
      setEmail(customer.email);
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

  const finish = (res: SignInResult) => {
    signIn(res.token, res.customer);
    setPassword('');
    if (res.customer.full_name) {
      router.replace(next);
    } else {
      setPhone(res.customer.phone);
      setEmail(res.customer.email);
      setStep('profile');
    }
  };

  const run = async (fn: (fb: FirebaseLogin) => Promise<void>) => {
    if (!firebase || busy) return;
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await fn(firebase);
    } catch (err) {
      setError(firebaseMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const google = () => run(async (fb) => finish(await fb.google()));

  const submitEmail = () => {
    const address = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) return setError('Enter a valid email address.');
    if (emailMode === 'signup' && password.length < 8) return setError('Use at least 8 characters for the password.');
    if (emailMode === 'login' && !password) return setError('Enter your password.');
    return run(async (fb) => {
      if (emailMode === 'reset') {
        await fb.resetPassword(address);
        setEmailMode('login');
        setNotice(`If ${address} has an account, we sent it a link to set a new password.`);
        return;
      }
      const res = emailMode === 'signup' ? await fb.signUp(address, password) : await fb.login(address, password);
      if (res) {
        finish(res);
      } else {
        setResendIn(60);
        setStep('verify');
      }
    });
  };

  const checkVerified = (quiet = false) =>
    run(async (fb) => {
      const res = await fb.checkVerified();
      if (res) finish(res);
      else if (!quiet) setError('Your email is not confirmed yet. Open the link in the email first.');
    });

  // Coming back from the mail app: check by itself.
  const checkRef = useRef(checkVerified);
  useEffect(() => {
    checkRef.current = checkVerified;
  });
  useEffect(() => {
    if (step !== 'verify') return;
    const onFocus = () => void checkRef.current(true);
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [step]);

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

  const stepIndex = step === 'start' ? 0 : step === 'profile' ? 2 : 1;
  const sms = Boolean(config?.sms_login);
  const emailLogin = Boolean(config?.firebase);
  const showEmail = emailLogin && !(sms && useSms);
  const switchMode = (m: typeof emailMode) => {
    setEmailMode(m);
    setError('');
    setNotice('');
  };

  return (
    <form
      className="card auth-card"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (busy) return;
        if (step === 'start') void (showEmail ? submitEmail() : sendCode());
        else if (step === 'verify') void checkVerified();
        else if (step === 'code') void verify();
        else void createProfile();
      }}
    >
      <div className="progress" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span key={i} className={i <= stepIndex ? 'on' : ''} />
        ))}
      </div>

      {step === 'start' && (
        <>
          <h1 style={{ margin: 0, fontSize: 26 }}>
            {showEmail && emailMode === 'signup' ? 'Create your account' : showEmail && emailMode === 'reset' ? 'Reset your password' : 'Log in or create your profile'}
          </h1>
          <p className="guest-note" style={{ margin: 0, fontSize: 14 }}>
            <span>
              Logging in is optional. You can <Link href="/cart">order without an account</Link>.
            </span>
          </p>
          {!config && !configFailed && <div className="skeleton" style={{ height: 180 }} />}
          {(configFailed || (config && !sms && !emailLogin)) && (
            <p className="alert alert-info" style={{ margin: 0 }}>
              Login is not available right now. You can still order without an account.
            </p>
          )}

          {showEmail && !configFailed && (
            <>
              {emailMode !== 'reset' && (
                <>
                  <button type="button" className="btn btn-google btn-lg" disabled={busy || !firebase} onClick={() => void google()}>
                    <GoogleIcon /> Continue with Google
                  </button>
                  <div className="or-line">or use your email</div>
                </>
              )}
              <label className="field" htmlFor="l-email">
                Email
                <input id="l-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
              </label>
              {emailMode !== 'reset' && (
                <label className="field" htmlFor="l-pass">
                  Password {emailMode === 'signup' && <span className="hint">at least 8 characters</span>}
                  <input
                    id="l-pass"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete={emailMode === 'signup' ? 'new-password' : 'current-password'}
                  />
                </label>
              )}
              <button type="submit" className="btn btn-primary btn-lg" disabled={busy || !firebase}>
                {busy ? 'Please wait…' : { login: 'Log in', signup: 'Create account', reset: 'Send reset link' }[emailMode]}
              </button>
              <div className="row" style={{ justifyContent: 'space-between', gap: 12 }}>
                <button type="button" className="link-btn" onClick={() => switchMode(emailMode === 'login' ? 'signup' : 'login')}>
                  {emailMode === 'login' ? 'New here? Create an account' : 'Back to log in'}
                </button>
                {emailMode === 'login' && (
                  <button type="button" className="link-btn" onClick={() => switchMode('reset')}>
                    Forgot password?
                  </button>
                )}
              </div>
            </>
          )}

          {sms && !showEmail && (
            <>
              <p className="muted" style={{ margin: 0 }}>
                Enter your mobile number. We will send a 6-digit code by SMS. No password needed.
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
                  />
                </span>
              </label>
              <button type="submit" className="btn btn-primary btn-lg" disabled={busy}>
                {busy ? 'Sending…' : 'Send code'}
              </button>
            </>
          )}
          {sms && emailLogin && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setUseSms(!useSms);
                setError('');
                setNotice('');
              }}
            >
              {useSms ? 'Use email or Google instead' : 'Use my mobile number instead'}
            </button>
          )}
        </>
      )}

      {step === 'verify' && (
        <>
          <h1 style={{ margin: 0, fontSize: 26 }}>Confirm your email</h1>
          <p className="muted" style={{ margin: 0 }}>
            We sent a link to <strong style={{ color: 'var(--ink)' }}>{email.trim()}</strong>. Open it, then come back to this page. If you
            don&apos;t see the email, look in your spam folder.
          </p>
          <button type="submit" className="btn btn-primary btn-lg" disabled={busy}>
            {busy ? 'Checking…' : 'I opened the link'}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={resendIn > 0 || busy}
            onClick={() =>
              void run(async (fb) => {
                await fb.resendEmail();
                setResendIn(60);
                setNotice('We sent the email again.');
              })
            }
          >
            {resendIn > 0 ? `Send again in ${resendIn}s` : 'Send the email again'}
          </button>
          <button type="button" className="link-btn" onClick={() => { setStep('start'); switchMode('login'); }}>
            Use a different email
          </button>
        </>
      )}

      {step === 'code' && (
        <>
          <h1 style={{ margin: 0, fontSize: 26 }}>Enter the code</h1>
          <p className="muted" style={{ margin: 0 }}>
            We sent a 6-digit code to <strong style={{ color: 'var(--ink)' }}>{phone}</strong>.{' '}
            <button type="button" className="link-btn" onClick={() => { setStep('start'); setError(''); }}>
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
            Your {phone ? 'number' : 'email'} <strong style={{ color: 'var(--ink)' }}>{phone || email}</strong> is verified. Tell us a little about you so we can
            deliver faster and suggest the right products.
          </p>
          <label className="field" htmlFor="p-name">
            Full name
            <input id="p-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" autoFocus />
          </label>
          {phone && (
            <label className="field" htmlFor="p-email">
              Email <span className="hint">optional, for receipts</span>
              <input id="p-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </label>
          )}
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

      {notice && (
        <p className="alert alert-success" role="status" style={{ margin: 0 }}>
          {notice}
        </p>
      )}
      {error && (
        <p className="alert alert-error" role="alert" style={{ margin: 0 }}>
          {error}
        </p>
      )}
      <p className="muted" style={{ margin: 0, fontSize: 12, textAlign: 'center' }}>
        We only use your details for your orders and login.
      </p>
    </form>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M47 24.6c0-1.6-.2-3.1-.4-4.6H24v9h12.9c-.6 3-2.2 5.5-4.8 7.2l7.7 6C44.4 38 47 31.8 47 24.6z" />
      <path fill="#FBBC05" d="M10.5 28.6a14.5 14.5 0 0 1 0-9.2l-8-6.2a24 24 0 0 0 0 21.6l8-6.2z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-5 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-8 6.2C6.5 42.6 14.6 48 24 48z" />
    </svg>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="card auth-card skeleton" style={{ height: 320 }} />}>
      <LoginFlow />
    </Suspense>
  );
}
