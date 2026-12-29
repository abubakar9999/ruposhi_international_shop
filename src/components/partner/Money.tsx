'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { displayName, money, shortDate } from '@/lib/format';
import { PAYOUT_METHODS, STATUS_BN, errorBn, type MyShop, type PartnerOrder, type Payout } from '@/lib/partner';

function useList<T>(path: string) {
  const [list, setList] = useState<T[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api<T[]>(path)
      .then(setList)
      .catch((err) => setError(errorBn(err)));
  }, [path]);
  return { list, error };
}

export function Overview({ shop }: { shop: MyShop }) {
  const [copied, setCopied] = useState(false);
  const { partner: p, balance: b, payout } = shop;
  const link = `${window.location.origin}/s/${p.slug}`;
  const canShare = typeof navigator.share === 'function';

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt('লিংকটি কপি করুন', link);
    }
  };

  const stats: [string, string][] = [
    ['নতুন অর্ডার', String(b.new_orders)],
    ['মোট অর্ডার', String(b.orders)],
    ['ডেলিভারি হয়েছে', String(b.delivered)],
    ['বাতিল বা ফেরত', String(b.failed)],
  ];

  return (
    <>
      <div className="card stack" style={{ gap: 10 }}>
        <h2 style={{ margin: 0 }}>আপনার দোকানের লিংক</h2>
        <a href={link} target="_blank" rel="noopener" style={{ fontWeight: 700, overflowWrap: 'anywhere' }}>
          {link}
        </a>
        <span className="muted">Facebook, WhatsApp বা যেখানে খুশি শেয়ার করুন। এই লিংকের সব অর্ডার আপনার নামে জমা হবে।</span>
        <div className="row" style={{ gap: 8 }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => void copy()}>
            {copied ? 'কপি হয়েছে' : 'লিংক কপি করুন'}
          </button>
          {canShare && (
            <button type="button" className="btn btn-outline btn-sm" onClick={() => void navigator.share({ title: p.shop_name, url: link }).catch(() => {})}>
              শেয়ার করুন
            </button>
          )}
        </div>
      </div>
      <div className="stats">
        {stats.map(([label, value]) => (
          <div key={label} className="card">
            <span className="muted">{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <MoneyCard shop={shop} />
      {payout.due && (
        <p className="alert alert-success" style={{ margin: 0 }}>
          আপনার টাকা দেওয়ার সময় হয়েছে। আমরা শিগগিরই পাঠাব।
        </p>
      )}
    </>
  );
}

function MoneyCard({ shop: { balance: b, payout } }: { shop: MyShop }) {
  const rows: [string, string, number][] = [
    ['এখন পাওনা', 'টাকা নেওয়ার জন্য তৈরি', b.available],
    ['অপেক্ষায়', `ডেলিভারির পর ${payout.hold_days} দিন ফেরতের সময়`, b.on_hold],
    ['চলমান অর্ডার থেকে', 'ডেলিভারি হলে যোগ হবে', b.in_progress],
    ['আগে পেয়েছেন', '', b.paid],
  ];
  return (
    <div className="card stack" style={{ gap: 12 }}>
      <h2 style={{ margin: 0 }}>আপনার লাভ</h2>
      <dl className="money-list">
        {rows.map(([label, note, value]) => (
          <div key={label}>
            <dt>
              {label}
              {note && <span className="muted">{note}</span>}
            </dt>
            <dd>{money(value)}</dd>
          </div>
        ))}
      </dl>
      <span className="muted" style={{ fontSize: 14 }}>
        টাকা দেওয়া হয় {payout.cycle === 'weekly' ? 'প্রতি সপ্তাহে' : 'প্রতি মাসে'}, কমপক্ষে {money(payout.minimum)} জমলে।
        {payout.next_date && ` পরের তারিখ: ${shortDate(payout.next_date)}।`}
      </span>
    </div>
  );
}

export function PartnerOrders() {
  const { list, error } = useList<PartnerOrder>('/shop/me/partner/orders');
  if (error) return <p className="alert alert-error">{error}</p>;
  if (!list) return <div className="skeleton" style={{ height: 200 }} />;
  if (list.length === 0) {
    return (
      <div className="card empty">
        <p style={{ margin: '0 0 8px', fontWeight: 700 }}>এখনও কোনো অর্ডার আসেনি</p>
        <p className="muted" style={{ margin: 0 }}>দোকানের লিংকটি শেয়ার করুন। অর্ডার এলে এখানে দেখতে পাবেন।</p>
      </div>
    );
  }
  return (
    <>
      <p className="muted" style={{ margin: 0 }}>কনফার্ম করা, প্যাকিং ও ডেলিভারি আমরা করি। আপনাকে কিছু করতে হবে না।</p>
      {list.map((o) => {
        const lost = o.status === 'cancelled' || o.status === 'returned';
        return (
          <article key={o.order_number} className="card order-row">
            <div style={{ flex: '1 1 240px' }}>
              <strong>{o.order_number}</strong>
              <div className="muted" style={{ fontSize: 13 }}>
                {shortDate(o.created_at)} · {o.customer_name} · {o.phone} · {o.area === 'dhaka' ? 'ঢাকা' : 'ঢাকার বাইরে'}
              </div>
              <div className="muted" style={{ fontSize: 13 }}>{o.items.map((it) => `${displayName(it.product_name)} × ${it.qty}`).join(', ')}</div>
            </div>
            <span className={`pill pill-${o.status}`}>{STATUS_BN[o.status]}</span>
            <div style={{ textAlign: 'right', minWidth: 110 }}>
              <div>বিক্রি {money(o.subtotal)}</div>
              <strong style={{ color: lost ? 'var(--muted)' : 'var(--good)' }}>লাভ {money(lost ? 0 : o.earning)}</strong>
            </div>
          </article>
        );
      })}
    </>
  );
}

export function Payouts({ shop }: { shop: MyShop }) {
  const { list, error } = useList<Payout>('/shop/me/partner/payouts');
  return (
    <>
      <MoneyCard shop={shop} />
      <div className="card stack" style={{ gap: 12 }}>
        <h2 style={{ margin: 0 }}>টাকা পাওয়ার হিসাব</h2>
        {error && <p className="alert alert-error">{error}</p>}
        {!list && !error && <div className="skeleton" style={{ height: 80 }} />}
        {list?.length === 0 && <span className="muted">এখনও কোনো টাকা পাঠানো হয়নি।</span>}
        {list && list.length > 0 && (
          <dl className="money-list">
            {list.map((x) => (
              <div key={x.id}>
                <dt>
                  {shortDate(x.created_at)}
                  <span className="muted">
                    {PAYOUT_METHODS[x.method] ?? x.method} {x.account}
                    {x.reference && ` · ট্রানজেকশন ${x.reference}`}
                  </span>
                </dt>
                <dd>{money(x.amount)}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </>
  );
}
