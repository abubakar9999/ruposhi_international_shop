'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, imageSrc } from '@/lib/api';
import { displayName, money } from '@/lib/format';
import { errorBn, unitProfit, type Offer } from '@/lib/partner';

type Draft = { on: boolean; price: string };
const saved = (o: Offer): Draft => ({ on: o.live, price: String(o.live ? o.sell_price : Math.min(Math.max(o.sell_price || o.max_price, o.base_price), o.max_price)) });
const fits = (o: Offer, d: Draft) => d.price.trim() !== '' && Number(d.price) >= o.base_price && Number(d.price) <= o.max_price;

/** Tick products, set prices and save once. Only saved, ticked products show in the shop. */
export function Products({ slug, commission }: { slug: string; commission: number }) {
  const [offers, setOffers] = useState<Offer[] | null>(null);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [loadError, setLoadError] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState('');

  const load = useCallback(async () => {
    try {
      setOffers(await api<Offer[]>('/shop/me/partner/products'));
      setLoadError('');
    } catch (err) {
      setLoadError(errorBn(err));
    }
  }, []);
  useEffect(() => void load(), [load]);

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (offers ?? []).filter((o) => !term || `${o.product.name} ${o.product.name_bn} ${o.product.brand}`.toLowerCase().includes(term));
  }, [offers, q]);

  if (loadError) {
    return (
      <p className="alert alert-error" role="alert">
        {loadError}
      </p>
    );
  }
  if (!offers) return <div className="skeleton" style={{ height: 240 }} />;
  if (offers.length === 0) {
    return (
      <div className="card empty">
        <p style={{ margin: '0 0 8px', fontWeight: 700 }}>এখনও সিলেক্ট করার মতো প্রোডাক্ট নেই</p>
        <p className="muted" style={{ margin: 0 }}>আপনার সাথে আলোচনা করে আমরা দাম বসালে প্রোডাক্টগুলো এখানে আসবে। তখন টিক দিয়ে সিলেক্ট করতে পারবেন।</p>
      </div>
    );
  }

  const draft = (o: Offer) => drafts[o.product.id] ?? saved(o);
  const change = (list: Offer[], part: Partial<Draft>) => {
    setMsg(null);
    setDrafts((cur) => {
      const next = { ...cur };
      for (const o of list) next[o.product.id] = { ...(next[o.product.id] ?? saved(o)), ...part };
      return next;
    });
  };
  const changed = offers.filter((o) => {
    const d = draft(o);
    return d.on !== o.live || (d.on && Number(d.price) !== o.sell_price);
  });
  const wrong = offers.filter((o) => draft(o).on && !fits(o, draft(o))).length;
  const count = offers.filter((o) => draft(o).on).length;
  const broken = offers.filter((o) => o.selected && !o.live).length;
  const shownOn = shown.filter((o) => draft(o).on).length;

  const save = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const products = changed.map((o) => ({ product_id: o.product.id, sell_price: Number(draft(o).price) || 0, selected: draft(o).on }));
      await api('/shop/me/partner/products', { method: 'PUT', body: { products } });
      await load();
      setDrafts({});
      setMsg({ ok: true, text: `সেভ হয়েছে। আপনার দোকানে এখন ${count}টি প্রোডাক্ট দেখাচ্ছে।` });
    } catch (err) {
      setMsg({ ok: false, text: errorBn(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <p className="muted" style={{ margin: 0 }}>
        যে প্রোডাক্ট বিক্রি করতে চান তাতে টিক দিন, নিজের দাম বসান, তারপর সেভ করুন। শুধু টিক দেওয়া প্রোডাক্টই আপনার দোকানে দেখাবে।
      </p>
      {broken > 0 && (
        <p className="alert alert-error" role="status" style={{ margin: 0 }}>
          {broken}টি প্রোডাক্টের দামের সীমা বদলেছে, তাই দোকানে দেখাচ্ছে না। দাম দেখে আবার টিক দিয়ে সেভ করুন।
        </p>
      )}
      <label className="field" htmlFor="pp-q">
        <span className="sr-only">প্রোডাক্ট খুঁজুন</span>
        <input id="pp-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="প্রোডাক্ট খুঁজুন" />
      </label>
      {shown.length === 0 ? (
        <p className="muted">এই নামে কিছু পাওয়া যায়নি।</p>
      ) : (
        <label className="offer-all">
          <input type="checkbox" checked={shownOn === shown.length} onChange={(e) => change(shown, { on: e.target.checked })} />
          সব সিলেক্ট করুন ({shown.length}টি)
        </label>
      )}
      {shown.map((o) => (
        <OfferRow key={o.product.id} offer={o} draft={draft(o)} commission={commission} onChange={(part) => change([o], part)} />
      ))}
      <div className="card offer-save">
        <div>
          <strong>{count}টি সিলেক্ট করা</strong>
          <div role="status" style={{ fontSize: 14, color: msg ? (msg.ok ? 'var(--good)' : 'var(--bad-ink)') : wrong > 0 ? 'var(--bad-ink)' : 'var(--muted)' }}>
            {msg?.text ?? (wrong > 0 ? `${wrong}টির দাম সীমার বাইরে, ঠিক করুন` : changed.length > 0 ? 'এখনও সেভ করা হয়নি' : 'সব সেভ করা আছে')}
          </div>
        </div>
        <div className="row" style={{ gap: 8 }}>
          {msg?.ok && (
            <a href={`/s/${slug}`} target="_blank" rel="noopener" className="btn btn-outline">
              দোকান দেখুন
            </a>
          )}
          <button type="button" className="btn btn-primary" disabled={busy || changed.length === 0 || wrong > 0} onClick={() => void save()}>
            {busy ? 'সেভ হচ্ছে…' : 'সেভ করুন'}
          </button>
        </div>
      </div>
    </>
  );
}

function OfferRow({ offer: o, draft: d, commission, onChange }: { offer: Offer; draft: Draft; commission: number; onChange: (part: Partial<Draft>) => void }) {
  const name = displayName(o.product.name);
  const ok = fits(o, d);
  const id = `price-${o.product.id}`;
  return (
    <article className="card offer" data-on={d.on}>
      <label className="offer-check">
        <input type="checkbox" checked={d.on} onChange={(e) => onChange({ on: e.target.checked })} aria-label={`${name} সিলেক্ট করুন`} />
      </label>
      <div className="offer-photo">
        {o.product.images[0] && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageSrc(o.product.images[0])} alt="" loading="lazy" />
        )}
      </div>
      <div className="offer-info">
        <strong>{name}</strong>
        <span className="muted" style={{ fontSize: 13 }}>
          {o.product.brand}
          {o.product.pack_size && ` · ${o.product.pack_size}`} · {o.product.in_stock ? 'স্টকে আছে' : 'স্টক শেষ'}
        </span>
        <span style={{ fontSize: 14 }}>
          আমাদের দাম <strong>{money(o.base_price)}</strong> · সর্বোচ্চ <strong>{money(o.max_price)}</strong>
        </span>
        {o.live && (
          <span className="pill pill-delivered" style={{ alignSelf: 'flex-start' }}>
            দোকানে আছে
          </span>
        )}
      </div>
      <div className="offer-price">
        <label className="field" htmlFor={id}>
          আপনার বিক্রির দাম
          <input id={id} type="number" inputMode="decimal" min={o.base_price} max={o.max_price} step="any" value={d.price} onChange={(e) => onChange({ price: e.target.value })} aria-invalid={!ok} />
        </label>
        <span style={{ fontSize: 14 }}>
          {ok ? (
            <>
              প্রতিটিতে লাভ <strong style={{ color: 'var(--good)' }}>{money(unitProfit(Number(d.price), o.base_price, commission))}</strong>
            </>
          ) : (
            <span style={{ color: 'var(--bad-ink)' }}>
              দাম {money(o.base_price)} থেকে {money(o.max_price)} এর মধ্যে দিন
            </span>
          )}
        </span>
      </div>
    </article>
  );
}
