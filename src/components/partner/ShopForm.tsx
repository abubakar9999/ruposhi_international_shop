'use client';

import { useState } from 'react';
import { api, imageSrc, uploadImage } from '@/lib/api';
import { normalizePhone } from '@/lib/format';
import { ACCEPT_ATTR, compressImage } from '@/lib/image-compress';
import { PAYOUT_METHODS, errorBn, type MyShop, type Partner } from '@/lib/partner';
import { THEMES } from '@/lib/store';

type Fields = Pick<
  Partner,
  'slug' | 'shop_name' | 'tagline' | 'about' | 'phone' | 'whatsapp' | 'facebook_url' | 'address' | 'theme' | 'payout_method' | 'payout_account'
>;

const EMPTY: Fields = {
  slug: '',
  shop_name: '',
  tagline: '',
  about: '',
  phone: '',
  whatsapp: '',
  facebook_url: '',
  address: '',
  theme: 'rose',
  payout_method: 'bkash',
  payout_account: '',
};

/** One form for the application and for later changes. The link is fixed once it is sent. */
export function ShopForm({ partner, applying, phone, onSaved }: { partner?: Partner; applying: boolean; phone?: string; onSaved: () => Promise<void> | void }) {
  const [f, setF] = useState<Fields>(() => {
    if (!partner) return { ...EMPTY, phone: phone ?? '' };
    return Object.fromEntries((Object.keys(EMPTY) as (keyof Fields)[]).map((k) => [k, partner[k]])) as Fields;
  });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof Fields) => (e: { target: { value: string } }) => setF((cur) => ({ ...cur, [k]: e.target.value }));

  const save = async () => {
    setMsg(null);
    if (!normalizePhone(f.phone)) return setMsg({ ok: false, text: 'সঠিক মোবাইল নম্বর দিন (১১ সংখ্যা, 01 দিয়ে শুরু)।' });
    setBusy(true);
    try {
      await api('/shop/me/partner', { method: applying ? 'POST' : 'PUT', body: f });
      setMsg({ ok: true, text: 'সেভ হয়েছে।' });
      await onSaved();
    } catch (err) {
      setMsg({ ok: false, text: errorBn(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      className="card stack"
      style={{ gap: 16 }}
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <div className="grid-2">
        <label className="field" htmlFor="ps-name">
          দোকানের নাম
          <input id="ps-name" value={f.shop_name} onChange={set('shop_name')} maxLength={60} placeholder="যেমন: Rima Beauty" required />
        </label>
        {applying ? (
          <label className="field" htmlFor="ps-slug">
            দোকানের লিংক (ইংরেজিতে)
            <input
              id="ps-slug"
              value={f.slug}
              onChange={(e) => setF((cur) => ({ ...cur, slug: e.target.value.toLowerCase().replace(/[\s_]+/g, '-').replace(/[^a-z0-9-]/g, '') }))}
              maxLength={30}
              placeholder="rima-beauty"
              autoCapitalize="none"
              required
            />
            <span className="hint">আপনার দোকান: …/s/{f.slug || 'rima-beauty'}</span>
          </label>
        ) : (
          <div className="field">
            দোকানের লিংক
            <span className="muted" style={{ fontWeight: 400 }}>
              /s/{f.slug} · বদলাতে চাইলে আমাদের জানান
            </span>
          </div>
        )}
      </div>
      <label className="field" htmlFor="ps-tag">
        ছোট স্লোগান (না দিলেও চলবে)
        <input id="ps-tag" value={f.tagline} onChange={set('tagline')} maxLength={120} placeholder="আসল কোরিয়ান স্কিনকেয়ার, ঘরে বসে" />
      </label>
      <label className="field" htmlFor="ps-about">
        দোকান সম্পর্কে (না দিলেও চলবে)
        <textarea id="ps-about" value={f.about} onChange={set('about')} maxLength={1000} rows={3} />
      </label>
      <div className="field">
        দোকানের রং
        <div className="swatches" role="radiogroup" aria-label="দোকানের রং">
          {Object.entries(THEMES).map(([id, t]) => (
            <button key={id} type="button" role="radio" aria-checked={f.theme === id} className="swatch" onClick={() => setF((cur) => ({ ...cur, theme: id }))}>
              <i style={{ background: t.accent }} aria-hidden="true" />
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <div className="grid-2">
        <label className="field" htmlFor="ps-phone">
          আপনার মোবাইল নম্বর
          <input id="ps-phone" value={f.phone} onChange={set('phone')} inputMode="tel" placeholder="01XXXXXXXXX" required />
          <span className="hint">শুধু আমরা দেখব, কাস্টমার দেখবে না</span>
        </label>
        <label className="field" htmlFor="ps-wa">
          WhatsApp নম্বর (না দিলেও চলবে)
          <input id="ps-wa" value={f.whatsapp} onChange={set('whatsapp')} inputMode="tel" placeholder="01XXXXXXXXX" />
          <span className="hint">কাস্টমার দোকান থেকে এই নম্বরে মেসেজ দেবে</span>
        </label>
        <label className="field" htmlFor="ps-fb">
          Facebook পেজ (না দিলেও চলবে)
          <input id="ps-fb" value={f.facebook_url} onChange={set('facebook_url')} inputMode="url" placeholder="https://facebook.com/…" />
        </label>
        <label className="field" htmlFor="ps-addr">
          আপনার ঠিকানা
          <input id="ps-addr" value={f.address} onChange={set('address')} maxLength={300} placeholder="এলাকা, জেলা" />
        </label>
        <label className="field" htmlFor="ps-pm">
          লাভের টাকা কোথায় নেবেন
          <select id="ps-pm" value={f.payout_method} onChange={set('payout_method')}>
            {Object.entries(PAYOUT_METHODS).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="field" htmlFor="ps-pa">
          {f.payout_method === 'bank' ? 'ব্যাংক, শাখা, নাম ও অ্যাকাউন্ট নম্বর' : `${PAYOUT_METHODS[f.payout_method]} নম্বর`}
          <input id="ps-pa" value={f.payout_account} onChange={set('payout_account')} maxLength={200} required />
        </label>
      </div>
      {msg && (
        <p className={`alert ${msg.ok ? 'alert-success' : 'alert-error'}`} role={msg.ok ? 'status' : 'alert'} style={{ margin: 0 }}>
          {msg.text}
        </p>
      )}
      <button type="submit" className="btn btn-primary btn-lg" style={{ alignSelf: 'flex-start' }} disabled={busy}>
        {busy ? 'একটু অপেক্ষা করুন…' : applying ? 'আবেদন পাঠান' : 'সেভ করুন'}
      </button>
    </form>
  );
}

export function ShopImages({ shop, onSaved }: { shop: MyShop; onSaved: () => Promise<void> | void }) {
  return (
    <div className="card grid-2">
      <ImagePicker kind="logo" label="লোগো" hint="চারকোনা ছবি সবচেয়ে ভালো দেখায়" url={shop.logo} onSaved={onSaved} />
      <ImagePicker kind="banner" label="ব্যানার" hint="চওড়া ছবি দিন (যেমন 1600×600)" url={shop.banner} onSaved={onSaved} />
    </div>
  );
}

function ImagePicker({ kind, label, hint, url, onSaved }: { kind: 'logo' | 'banner'; label: string; hint: string; url: string; onSaved: () => Promise<void> | void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async (job: () => Promise<unknown>) => {
    setBusy(true);
    setError('');
    try {
      await job();
      await onSaved();
    } catch (err) {
      setError(errorBn(err));
    } finally {
      setBusy(false);
    }
  };

  const upload = (file: File) =>
    run(async () => {
      const img = await compressImage(file, kind === 'logo' ? { targetBytes: 60 * 1024, maxEdge: 512 } : { targetBytes: 200 * 1024, maxEdge: 1600 });
      await uploadImage(`/shop/me/partner/images/${kind}`, img.blob, `${kind}.${img.ext}`);
    });

  return (
    <div className="field">
      {label}
      <div className={`image-slot image-slot-${kind}`}>
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageSrc(url)} alt={`বর্তমান ${label}`} />
        ) : (
          <span className="muted">এখনও দেওয়া হয়নি</span>
        )}
      </div>
      <span className="hint">{hint}</span>
      <div className="row" style={{ gap: 12 }}>
        <label className="btn btn-outline btn-sm file-btn">
          {busy ? 'আপলোড হচ্ছে…' : url ? 'বদলান' : 'ছবি দিন'}
          <input
            type="file"
            accept={ACCEPT_ATTR}
            disabled={busy}
            aria-label={`${label} আপলোড`}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) void upload(file);
            }}
          />
        </label>
        {url && (
          <button type="button" className="link-btn" disabled={busy} onClick={() => void run(() => api(`/shop/me/partner/images/${kind}`, { method: 'DELETE' }))}>
            মুছুন
          </button>
        )}
      </div>
      {error && (
        <p className="alert alert-error" role="alert" style={{ margin: 0 }}>
          {error}
        </p>
      )}
    </div>
  );
}
