'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useShop } from '@/components/ShopProvider';
import { Overview, PartnerOrders, Payouts } from '@/components/partner/Money';
import { Products } from '@/components/partner/Products';
import { ShopForm, ShopImages } from '@/components/partner/ShopForm';
import { api } from '@/lib/api';
import { errorBn, type MyShop } from '@/lib/partner';

type Tab = 'home' | 'products' | 'design' | 'orders' | 'money';
const TABS: [Tab, string][] = [
  ['home', 'সারসংক্ষেপ'],
  ['products', 'প্রোডাক্ট ও দাম'],
  ['design', 'দোকান সাজান'],
  ['orders', 'অর্ডার'],
  ['money', 'টাকা'],
];

export default function PartnerPage() {
  const { customer, authChecked } = useShop();
  const [shop, setShop] = useState<MyShop | { partner: null } | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setShop(await api<MyShop | { partner: null }>('/shop/me/partner'));
      setError('');
    } catch (err) {
      setError(errorBn(err));
    }
  }, []);
  useEffect(() => {
    if (customer) void load();
  }, [customer, load]);

  if (!authChecked) return <div className="skeleton" style={{ height: 360 }} />;
  if (!customer) {
    return (
      <Intro>
        <Link href="/login?next=/partner" className="btn btn-primary btn-lg">
          লগইন করে আবেদন করুন
        </Link>
      </Intro>
    );
  }
  if (error && !shop) {
    return (
      <div className="card empty">
        <p>{error}</p>
        <button type="button" className="btn btn-primary" onClick={() => void load()}>
          আবার চেষ্টা করুন
        </button>
      </div>
    );
  }
  if (!shop) return <div className="skeleton" style={{ height: 360 }} />;
  if (!shop.partner) {
    return (
      <>
        <Intro />
        <h2 style={{ margin: '32px 0 12px', fontSize: 24 }}>আবেদন ফর্ম</h2>
        <ShopForm applying phone={customer.phone} onSaved={load} />
      </>
    );
  }
  const p = shop.partner;
  if (p.status === 'approved') return <Dashboard shop={shop} reload={load} />;
  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="card stack" style={{ gap: 8 }}>
        <h1 style={{ margin: 0, fontSize: 28 }}>{p.shop_name}</h1>
        {p.status === 'pending' && (
          <p style={{ margin: 0 }}>আপনার আবেদন পেয়েছি। আমরা {p.phone} নম্বরে যোগাযোগ করে দাম ঠিক করব, তারপর দোকান চালু হবে।</p>
        )}
        {p.status === 'rejected' && <p style={{ margin: 0 }}>দুঃখিত, এবার আবেদনটি গ্রহণ করা যায়নি। তথ্য ঠিক করে আবার পাঠাতে পারেন।</p>}
        {p.status === 'suspended' && <p style={{ margin: 0 }}>আপনার দোকান এখন বন্ধ রাখা হয়েছে। চালু করতে আমাদের সাথে যোগাযোগ করুন। আপনার পাওনা টাকা ঠিক থাকবে।</p>}
        {p.status_note && <p className="alert alert-info" style={{ margin: 0 }}>{p.status_note}</p>}
      </div>
      {p.status === 'pending' && (
        <>
          <h2 style={{ margin: 0 }}>চাইলে এখনই দোকান সাজিয়ে রাখুন</h2>
          <ShopImages shop={shop} onSaved={load} />
          <ShopForm partner={p} applying={false} onSaved={load} />
        </>
      )}
      {p.status === 'rejected' && <ShopForm partner={p} applying onSaved={load} />}
      {p.status === 'suspended' && (
        <>
          <Payouts shop={shop} />
          <PartnerOrders />
        </>
      )}
    </div>
  );
}

function Dashboard({ shop, reload }: { shop: MyShop; reload: () => Promise<void> }) {
  const [tab, setTab] = useState<Tab>('home');
  const p = shop.partner;
  const open = (id: Tab) => {
    setTab(id);
    void reload();
  };
  return (
    <div className="split">
      <aside className="side-col" style={{ flexBasis: 220 }}>
        <div className="card stack" style={{ gap: 12 }}>
          <strong style={{ fontSize: 18, overflowWrap: 'anywhere' }}>{p.shop_name}</strong>
          <nav className="account-nav" aria-label="দোকানের মেনু">
            {TABS.map(([id, label]) => (
              <button key={id} type="button" aria-current={tab === id ? 'page' : undefined} onClick={() => open(id)}>
                {label}
                {id === 'orders' && shop.balance.new_orders > 0 && ` (${shop.balance.new_orders} নতুন)`}
              </button>
            ))}
          </nav>
          <a href={`/s/${p.slug}`} target="_blank" rel="noopener" className="btn btn-outline btn-sm">
            দোকান দেখুন
          </a>
        </div>
      </aside>
      <div className="main-col">
        <h1 style={{ margin: 0, fontSize: 28 }}>{TABS.find(([id]) => id === tab)?.[1]}</h1>
        {tab === 'home' && <Overview shop={shop} />}
        {tab === 'products' && <Products slug={p.slug} commission={p.commission_percent} />}
        {tab === 'design' && (
          <>
            <ShopImages shop={shop} onSaved={reload} />
            <ShopForm partner={p} applying={false} onSaved={reload} />
          </>
        )}
        {tab === 'orders' && <PartnerOrders />}
        {tab === 'money' && <Payouts shop={shop} />}
      </div>
    </div>
  );
}

function Intro({ children }: { children?: React.ReactNode }) {
  const steps: [string, string][] = [
    ['আবেদন করুন', 'দোকানের নাম আর আপনার নম্বর দিন। কোনো ফি নেই।'],
    ['দাম ঠিক করি', 'আমরা কথা বলে প্রতিটি প্রোডাক্টের দাম ঠিক করে দেব।'],
    ['দোকান সাজান', 'নিজের লোগো, নাম, রং দিন। পছন্দের প্রোডাক্ট নিজের দামে তুলুন।'],
    ['লিংক শেয়ার করুন', 'অর্ডার এলে আমরা ডেলিভারি দেব। বাড়তি দামটা আপনার লাভ।'],
  ];
  return (
    <>
      <section className="hero">
        <div>
          <h1 style={{ fontFamily: 'inherit', fontSize: 'clamp(28px, 5vw, 44px)', lineHeight: 1.3 }}>নিজের নামে অনলাইন দোকান খুলুন</h1>
          <p className="lead">অর্ডার আনবেন আপনি। প্রোডাক্ট, প্যাকিং ও ডেলিভারি আমাদের।</p>
          {children}
        </div>
      </section>
      <ol className="how-steps">
        {steps.map(([title, text]) => (
          <li key={title} className="card">
            <strong>{title}</strong>
            <span className="muted">{text}</span>
          </li>
        ))}
      </ol>
    </>
  );
}
