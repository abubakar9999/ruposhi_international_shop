'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useShop, type CartLine } from '@/components/ShopProvider';
import { api, type Address, type Area, type Customer, type ShopOrder } from '@/lib/api';
import { PAYMENT_LABEL, SKIN_TYPES, STATUS_LABEL, displayName, money, normalizePhone, shortDate } from '@/lib/format';

type Tab = 'orders' | 'profile' | 'addresses';

export default function AccountPage() {
  const router = useRouter();
  const { customer, authChecked, signOut } = useShop();
  const [tab, setTab] = useState<Tab>('orders');
  const [leaving, setLeaving] = useState(false);
  const left = useRef(false);

  useEffect(() => {
    if (authChecked && !customer && !left.current) router.replace('/login?next=/account');
    if (customer && !customer.full_name) setTab('profile');
  }, [authChecked, customer, router]);

  if (!authChecked || !customer) return <div className="skeleton" style={{ height: 360 }} />;

  const initials = (customer.full_name || customer.phone || customer.email)
    .split(/\s+/)
    .map((w) => w.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const tabs: [Tab, string][] = [
    ['orders', 'My orders'],
    ['profile', 'My profile'],
    ['addresses', 'Saved addresses'],
  ];

  return (
    <div className="split">
      <aside className="side-col" style={{ flexBasis: 240 }}>
        <div className="card stack" style={{ gap: 12 }}>
          <div className="row" style={{ gap: 12, flexWrap: 'nowrap' }}>
            <span className="avatar" aria-hidden="true">
              {initials}
            </span>
            <div style={{ minWidth: 0 }}>
              <strong style={{ display: 'block' }}>{customer.full_name || 'Welcome'}</strong>
              <span className="muted ellipsis" style={{ fontSize: 13, display: 'block' }}>
                {customer.phone || customer.email}
              </span>
            </div>
          </div>
          <nav className="account-nav" aria-label="Account">
            {tabs.map(([id, label]) => (
              <button key={id} type="button" aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
                {label}
              </button>
            ))}
            <button
              type="button"
              style={{ color: 'var(--muted)' }}
              disabled={leaving}
              onClick={async () => {
                left.current = true;
                setLeaving(true);
                await signOut();
                router.push('/');
              }}
            >
              {leaving ? 'Saving your cart…' : 'Log out'}
            </button>
          </nav>
        </div>
      </aside>
      <div className="main-col">
        {tab === 'orders' && <Orders />}
        {tab === 'profile' && <Profile customer={customer} />}
        {tab === 'addresses' && <Addresses needsPhone={!customer.phone} />}
      </div>
    </div>
  );
}

function Orders() {
  const router = useRouter();
  const { replaceCart, cart, toast } = useShop();
  const [orders, setOrders] = useState<ShopOrder[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api<ShopOrder[]>('/shop/me/orders')
      .then(setOrders)
      .catch((err: Error) => setError(err.message));
  }, []);

  const reorder = (o: ShopOrder) => {
    const merged = new Map<string, CartLine>(cart.map((l) => [l.product_id, l]));
    for (const it of o.items) {
      const cur = merged.get(it.product_id);
      merged.set(it.product_id, {
        product_id: it.product_id,
        sku: it.sku,
        name: it.product_name,
        price: it.unit_price,
        image: cur?.image ?? null,
        qty: Math.min(20, (cur?.qty ?? 0) + it.qty),
      });
    }
    replaceCart([...merged.values()]);
    toast(`Items from ${o.order_number} are in your cart`);
    router.push('/cart');
  };

  return (
    <>
      <h1 style={{ margin: 0, fontSize: 28 }}>My orders</h1>
      {error && (
        <p className="alert alert-error" role="alert">
          {error}
        </p>
      )}
      {orders === null && !error && <div className="skeleton" style={{ height: 160 }} />}
      {orders && orders.length === 0 && (
        <div className="card empty">
          <p style={{ margin: '0 0 16px', fontWeight: 700 }}>No orders yet</p>
          <Link href="/" className="btn btn-primary">
            Start shopping
          </Link>
        </div>
      )}
      {orders?.map((o) => {
        const count = o.items.reduce((n, it) => n + it.qty, 0);
        return (
          <article key={o.id} className="card order-row">
            <div style={{ flex: '1 1 240px' }}>
              <strong>{o.order_number}</strong>
              <div className="muted" style={{ fontSize: 13 }}>
                {shortDate(o.created_at)} · {count} {count === 1 ? 'item' : 'items'} · {PAYMENT_LABEL[o.payment_method] ?? o.payment_method}
              </div>
              <div className="muted" style={{ fontSize: 13 }}>
                {o.items
                  .slice(0, 2)
                  .map((it) => displayName(it.product_name))
                  .join(', ')}
                {o.items.length > 2 ? ` and ${o.items.length - 2} more` : ''}
              </div>
            </div>
            <span className={`pill pill-${o.status}`}>{STATUS_LABEL[o.status]}</span>
            <strong style={{ minWidth: 80, textAlign: 'right' }}>{money(o.total)}</strong>
            <div className="row" style={{ gap: 8 }}>
              <Link href={`/order/${encodeURIComponent(o.order_number)}`} className="btn btn-outline btn-sm">
                {['delivered', 'cancelled', 'returned'].includes(o.status) ? 'Details' : 'Track'}
              </Link>
              <button type="button" className="btn btn-dark btn-sm" onClick={() => reorder(o)}>
                Reorder
              </button>
            </div>
          </article>
        );
      })}
    </>
  );
}

function Profile({ customer }: { customer: Customer }) {
  const { updateCustomer } = useShop();
  const [name, setName] = useState(customer.full_name);
  const [email, setEmail] = useState(customer.email);
  const [skin, setSkin] = useState(customer.skin_type);
  const [status, setStatus] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setStatus(null);
    if (name.trim().length < 2) return setStatus({ kind: 'error', text: 'Please enter your full name.' });
    setBusy(true);
    try {
      const updated = await api<Customer>('/shop/me', { method: 'PUT', body: { full_name: name.trim(), email: email.trim(), skin_type: skin } });
      updateCustomer(updated);
      setStatus({ kind: 'ok', text: 'Your profile is saved.' });
    } catch (err) {
      setStatus({ kind: 'error', text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <h1 style={{ margin: 0, fontSize: 28 }}>My profile</h1>
      {!customer.full_name && <p className="alert alert-info" style={{ margin: 0 }}>Add your name to finish your profile.</p>}
      <form
        className="card stack"
        style={{ gap: 14 }}
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <div className="grid-2">
          <label className="field" htmlFor="pr-name">
            Full name
            <input id="pr-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </label>
          {customer.email_verified ? (
            <div className="field">
              Email
              <span className="muted" style={{ fontWeight: 400 }}>
                {customer.email} · verified
              </span>
            </div>
          ) : (
            <label className="field" htmlFor="pr-email">
              Email
              <input id="pr-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </label>
          )}
        </div>
        {customer.phone && (
          <div className="field">
            Mobile number
            <span className="muted" style={{ fontWeight: 400 }}>
              {customer.phone} · verified by SMS
            </span>
          </div>
        )}
        <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="field" style={{ marginBottom: 8 }}>
            Skin type
          </legend>
          <div className="chips">
            {SKIN_TYPES.map((s) => (
              <button key={s} type="button" className="chip" aria-pressed={skin === s} onClick={() => setSkin(skin === s ? '' : s)}>
                {s}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="row" style={{ gap: 12 }}>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving…' : 'Save changes'}
          </button>
          {status && (
            <span role="status" style={{ fontWeight: 700, color: status.kind === 'ok' ? 'var(--good)' : 'var(--bad-ink)' }}>
              {status.text}
            </span>
          )}
        </div>
      </form>
    </>
  );
}

/** Email accounts have no mobile number, so each address asks for one for the courier. */
function Addresses({ needsPhone }: { needsPhone: boolean }) {
  const { toast } = useShop();
  const [list, setList] = useState<Address[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [label, setLabel] = useState('Home');
  const [area, setArea] = useState<Area>('dhaka');
  const [line, setLine] = useState('');
  const [phone, setPhone] = useState('');
  const [makeDefault, setMakeDefault] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api<Address[]>('/shop/me/addresses')
      .then(setList)
      .catch((err: Error) => setError(err.message));
  }, []);
  useEffect(load, [load]);

  const add = async () => {
    setError('');
    if (line.trim().length < 10) return setError('Enter the full address: house, road, area, district.');
    const mobile = needsPhone ? normalizePhone(phone) : '';
    if (needsPhone && !mobile) return setError('Enter an 11-digit mobile number starting with 01.');
    setBusy(true);
    try {
      await api<Address>('/shop/me/addresses', {
        method: 'POST',
        body: { label: label.trim() || 'Home', area, address_line: line.trim(), is_default: makeDefault, ...(mobile ? { phone: mobile } : {}) },
      });
      setAdding(false);
      setLine('');
      setLabel('Home');
      setMakeDefault(false);
      load();
      toast('Address saved');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (a: Address) => {
    if (!window.confirm(`Delete the address “${a.label}”?`)) return;
    try {
      await api(`/shop/me/addresses/${a.id}`, { method: 'DELETE' });
      load();
    } catch (err) {
      toast((err as Error).message);
    }
  };

  return (
    <>
      <div className="row" style={{ justifyContent: 'space-between', gap: 12 }}>
        <h1 style={{ margin: 0, fontSize: 28 }}>Saved addresses</h1>
        {!adding && (
          <button type="button" className="btn btn-dark" onClick={() => setAdding(true)}>
            Add address
          </button>
        )}
      </div>

      {adding && (
        <form
          className="card stack"
          style={{ gap: 14 }}
          onSubmit={(e) => {
            e.preventDefault();
            void add();
          }}
        >
          <h2 style={{ margin: 0 }}>New address</h2>
          <div className="grid-2">
            <label className="field" htmlFor="a-label">
              Label
              <input id="a-label" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Home, Office" maxLength={40} />
            </label>
            <div className="field">
              Delivery area
              <div className="chips" role="radiogroup" aria-label="Delivery area">
                <button type="button" className="chip" role="radio" aria-checked={area === 'dhaka'} aria-pressed={area === 'dhaka'} onClick={() => setArea('dhaka')}>
                  Inside Dhaka
                </button>
                <button type="button" className="chip" role="radio" aria-checked={area === 'outside'} aria-pressed={area === 'outside'} onClick={() => setArea('outside')}>
                  Outside Dhaka
                </button>
              </div>
            </div>
          </div>
          {needsPhone && (
            <label className="field" htmlFor="a-phone">
              Mobile number for delivery
              <input id="a-phone" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="01XXXXXXXXX" autoComplete="tel" />
            </label>
          )}
          <label className="field" htmlFor="a-line">
            Full address
            <textarea id="a-line" value={line} onChange={(e) => setLine(e.target.value)} rows={2} placeholder="House, road, area, district" />
          </label>
          <label className="row" style={{ gap: 10, fontWeight: 600, fontSize: 14 }}>
            <input type="checkbox" checked={makeDefault} onChange={(e) => setMakeDefault(e.target.checked)} style={{ width: 18, height: 18 }} />
            Use as my default address
          </label>
          {error && (
            <p className="alert alert-error" role="alert" style={{ margin: 0 }}>
              {error}
            </p>
          )}
          <div className="row" style={{ gap: 12 }}>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? 'Saving…' : 'Save address'}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => { setAdding(false); setError(''); }}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {list === null && <div className="skeleton" style={{ height: 120 }} />}
      {list && list.length === 0 && !adding && (
        <p className="muted">No saved addresses yet. Addresses you use at checkout can be saved here automatically.</p>
      )}
      <div className="grid-2">
        {list?.map((a) => (
          <div key={a.id} className="card stack" style={{ gap: 6 }}>
            <div className="row" style={{ justifyContent: 'space-between', gap: 8 }}>
              <strong>{a.label}</strong>
              {a.is_default && <span className="pill pill-delivered">Default</span>}
            </div>
            <span style={{ color: 'var(--ink-2)' }}>{a.address_line}</span>
            <span className="muted" style={{ fontSize: 13 }}>
              {a.area === 'dhaka' ? 'Inside Dhaka' : 'Outside Dhaka'} · {a.phone}
            </span>
            <button type="button" className="link-btn" style={{ alignSelf: 'flex-start', color: 'var(--muted)' }} onClick={() => void remove(a)}>
              Delete
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
