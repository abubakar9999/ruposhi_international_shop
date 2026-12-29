'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useStore } from '@/components/Store';
import { normalizePhone } from '@/lib/format';

export default function TrackPage() {
  const router = useRouter();
  const { path } = useStore();
  const [number, setNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');

  return (
    <form
      className="card auth-card"
      onSubmit={(e) => {
        e.preventDefault();
        const n = number.trim().toUpperCase();
        const p = normalizePhone(phone);
        if (!n) return setError('Enter your order number, for example RS-100001.');
        if (!p) return setError('Enter the 11-digit mobile number you used for the order.');
        router.push(path(`/order/${encodeURIComponent(n)}?phone=${p}`));
      }}
    >
      <h1 style={{ margin: 0, fontSize: 26 }}>Track your order</h1>
      <p className="muted" style={{ margin: 0 }}>Use the order number from your confirmation and the mobile number you ordered with.</p>
      <label className="field" htmlFor="t-number">
        Order number
        <input id="t-number" value={number} onChange={(e) => setNumber(e.target.value)} placeholder="RS-100001" autoComplete="off" />
      </label>
      <label className="field" htmlFor="t-phone">
        Mobile number
        <input id="t-phone" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="01XXXXXXXXX" autoComplete="tel" />
      </label>
      {error && (
        <p className="alert alert-error" role="alert" style={{ margin: 0 }}>
          {error}
        </p>
      )}
      <button type="submit" className="btn btn-primary btn-lg">
        Track order
      </button>
    </form>
  );
}
