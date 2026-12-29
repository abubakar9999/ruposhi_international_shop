'use client';

import Link, { useStore } from '@/components/Store';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useShop } from '@/components/ShopProvider';
import { api, type Address, type Area, type Quote, type ShopConfig, type ShopOrder } from '@/lib/api';
import { TruckIcon } from '@/components/Icons';
import { LAST_ORDER_KEY, deliveryDaysLabel, deliveryWindow, displayName, money, normalizePhone } from '@/lib/format';

type Form = { full_name: string; phone: string; email: string; area: Area; address_line: string; note: string };
type Errors = Partial<Record<keyof Form, string>>;

function validate(f: Form): Errors {
  const e: Errors = {};
  if (f.full_name.trim().length < 2) e.full_name = 'Please enter your full name.';
  if (!normalizePhone(f.phone)) e.phone = 'Enter an 11-digit mobile number starting with 01.';
  if (f.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = 'Enter a valid email, or leave it empty.';
  if (f.address_line.trim().length < 10) e.address_line = 'Enter your full address: house, road, area, district.';
  return e;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { partner, path } = useStore();
  const { cart, ready, customer, authChecked, clearCart } = useShop();
  const [config, setConfig] = useState<ShopConfig | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addressId, setAddressId] = useState<string>('new');
  const [form, setForm] = useState<Form>({ full_name: '', phone: '', email: '', area: 'dhaka', address_line: '', note: '' });
  const [eta, setEta] = useState('');
  useEffect(() => setEta(deliveryWindow(form.area)), [form.area]);
  const [payment, setPayment] = useState('cod');
  const [saveAddress, setSaveAddress] = useState(true);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteError, setQuoteError] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [submitError, setSubmitError] = useState('');
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    api<ShopConfig>('/shop/config', { auth: false }).then(setConfig).catch(() => setConfig(null));
  }, []);

  // Prefill from the profile and the default saved address.
  useEffect(() => {
    if (!authChecked || !customer) return;
    setForm((f) => ({
      ...f,
      full_name: f.full_name || customer.full_name,
      phone: f.phone || customer.phone,
      email: f.email || customer.email,
    }));
    api<Address[]>('/shop/me/addresses')
      .then((list) => {
        setAddresses(list);
        const def = list.find((a) => a.is_default) ?? list[0];
        if (def) {
          setAddressId(def.id);
          setForm((f) => ({ ...f, area: def.area, address_line: def.address_line }));
        }
      })
      .catch(() => undefined);
  }, [authChecked, customer]);

  const lines = useMemo(() => cart.map((l) => ({ product_id: l.product_id, qty: l.qty })), [cart]);

  useEffect(() => {
    if (!ready || lines.length === 0) return;
    let cancelled = false;
    api<Quote>('/shop/checkout/quote', { method: 'POST', body: { items: lines, area: form.area }, auth: false })
      .then((q) => {
        if (!cancelled) {
          setQuote(q);
          setQuoteError('');
        }
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setQuote(null);
          setQuoteError(err.message);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [lines, form.area, ready]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const pickAddress = (id: string) => {
    setAddressId(id);
    const a = addresses.find((x) => x.id === id);
    if (a) {
      setForm((f) => ({ ...f, area: a.area, address_line: a.address_line }));
      setErrors((e) => ({ ...e, address_line: undefined }));
    } else {
      setForm((f) => ({ ...f, address_line: '' }));
    }
  };

  const placeOrder = async () => {
    setSubmitError('');
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      const first = Object.keys(found)[0];
      document.getElementById(`f-${first}`)?.focus();
      return;
    }
    setPlacing(true);
    try {
      const order = await api<ShopOrder>('/shop/orders', {
        method: 'POST',
        body: {
          items: lines,
          full_name: form.full_name.trim(),
          phone: normalizePhone(form.phone),
          email: form.email.trim(),
          area: form.area,
          address_line: form.address_line.trim(),
          note: form.note.trim(),
          payment_method: payment,
          save_address: Boolean(customer) && addressId === 'new' && saveAddress,
        },
      });
      window.sessionStorage.setItem(LAST_ORDER_KEY, JSON.stringify(order));
      clearCart();
      router.push(path(`/order/${encodeURIComponent(order.order_number)}?placed=1`));
    } catch (err) {
      setSubmitError((err as Error).message);
      setPlacing(false);
    }
  };

  if (!ready) return <div className="skeleton" style={{ height: 320 }} />;

  if (cart.length === 0 && !placing) {
    return (
      <div className="card empty">
        <p style={{ margin: '0 0 16px', fontSize: 18, fontWeight: 700 }}>Your cart is empty</p>
        <Link href="/" className="btn btn-primary">
          Browse products
        </Link>
      </div>
    );
  }

  const fees = { dhaka: config?.delivery_dhaka, outside: config?.delivery_outside };
  const methods = config?.payment_methods ?? [{ id: 'cod', name: 'Cash on delivery', enabled: true }];
  const methodSub: Record<string, string> = {
    cod: 'Pay the rider in cash when your parcel arrives',
    bkash: 'Coming soon',
    sslcommerz: 'Coming soon',
  };

  return (
    <>
      <ol className="steps" aria-label="Checkout progress" style={{ listStyle: 'none', padding: 0 }}>
        <li className="done">1 Cart</li>
        <li aria-hidden="true">→</li>
        <li className="now" aria-current="step">
          2 Delivery and payment
        </li>
        <li aria-hidden="true">→</li>
        <li>3 Confirmation</li>
      </ol>
      <h1 style={{ fontSize: 32, margin: '0 0 20px' }}>Checkout</h1>

      <div className="split">
        <div className="main-col">
          {authChecked && !customer && (
            <div className="guest-note">
              <span>
                <strong>No account needed.</strong> Enter your delivery details below and place your order.
              </span>
              {!partner && (
                <span className="muted" style={{ fontSize: 14 }}>
                  Ordered before? <Link href="/login?next=/checkout">Log in (optional)</Link>
                </span>
              )}
            </div>
          )}

          <section className="card stack" style={{ gap: 14 }} aria-labelledby="delivery-title">
            <h2 id="delivery-title" style={{ margin: 0 }}>
              Delivery details
            </h2>
            <div className="grid-2">
              <label className="field" htmlFor="f-full_name">
                Full name
                <input
                  id="f-full_name"
                  value={form.full_name}
                  onChange={(e) => set('full_name', e.target.value)}
                  autoComplete="name"
                  aria-invalid={Boolean(errors.full_name)}
                  aria-describedby={errors.full_name ? 'e-full_name' : undefined}
                />
                {errors.full_name && (
                  <span id="e-full_name" className="hint" style={{ color: 'var(--bad-ink)' }}>
                    {errors.full_name}
                  </span>
                )}
              </label>
              <label className="field" htmlFor="f-phone">
                Mobile number
                <input
                  id="f-phone"
                  value={form.phone}
                  onChange={(e) => set('phone', e.target.value)}
                  inputMode="tel"
                  placeholder="01XXXXXXXXX"
                  autoComplete="tel"
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby={errors.phone ? 'e-phone' : 'h-phone'}
                />
                {errors.phone ? (
                  <span id="e-phone" className="hint" style={{ color: 'var(--bad-ink)' }}>
                    {errors.phone}
                  </span>
                ) : (
                  <span id="h-phone" className="hint">
                    We call this number to confirm your order.
                  </span>
                )}
              </label>
            </div>
            <label className="field" htmlFor="f-email">
              Email <span className="hint">optional, for your receipt</span>
              <input
                id="f-email"
                type="email"
                value={form.email}
                onChange={(e) => set('email', e.target.value)}
                autoComplete="email"
                aria-invalid={Boolean(errors.email)}
              />
              {errors.email && (
                <span className="hint" style={{ color: 'var(--bad-ink)' }}>
                  {errors.email}
                </span>
              )}
            </label>

            {addresses.length > 0 && (
              <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
                <legend className="field" style={{ marginBottom: 8 }}>
                  Deliver to
                </legend>
                <div className="grid-2" role="radiogroup">
                  {addresses.map((a) => (
                    <button key={a.id} type="button" role="radio" aria-checked={addressId === a.id} className="choice" onClick={() => pickAddress(a.id)}>
                      <span className="radio-dot" />
                      <span>
                        <span className="choice-title">{a.label}</span>
                        <span className="choice-sub">{a.address_line}</span>
                      </span>
                    </button>
                  ))}
                  <button type="button" role="radio" aria-checked={addressId === 'new'} className="choice" onClick={() => pickAddress('new')}>
                    <span className="radio-dot" />
                    <span>
                      <span className="choice-title">A new address</span>
                      <span className="choice-sub">Enter it below</span>
                    </span>
                  </button>
                </div>
              </fieldset>
            )}

            <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
              <legend className="field" style={{ marginBottom: 8 }}>
                Delivery area
              </legend>
              <div className="grid-2" role="radiogroup">
                {(['dhaka', 'outside'] as const).map((a) => (
                  <button key={a} type="button" role="radio" aria-checked={form.area === a} className="choice" onClick={() => set('area', a)}>
                    <span className="radio-dot" />
                    <span>
                      <span className="choice-title">{a === 'dhaka' ? 'Inside Dhaka' : 'Outside Dhaka'}</span>
                      <span className="choice-sub">
                        {deliveryDaysLabel(a)}
                        {fees[a] === undefined ? '' : ` · ${fees[a] === 0 ? 'Free' : money(fees[a] as number)}`}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </fieldset>

            {addressId === 'new' && (
              <label className="field" htmlFor="f-address_line">
                Full address
                <textarea
                  id="f-address_line"
                  value={form.address_line}
                  onChange={(e) => set('address_line', e.target.value)}
                  rows={2}
                  placeholder="House, road, area, district"
                  autoComplete="street-address"
                  aria-invalid={Boolean(errors.address_line)}
                />
                {errors.address_line && (
                  <span className="hint" style={{ color: 'var(--bad-ink)' }}>
                    {errors.address_line}
                  </span>
                )}
              </label>
            )}
            {customer && addressId === 'new' && (
              <label className="row" style={{ gap: 10, fontWeight: 600, fontSize: 14 }}>
                <input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} style={{ width: 18, height: 18 }} />
                Save this address to my profile
              </label>
            )}
            <label className="field" htmlFor="f-note">
              Note for the rider <span className="hint">optional</span>
              <input id="f-note" value={form.note} onChange={(e) => set('note', e.target.value)} maxLength={300} placeholder="e.g. call before coming" />
            </label>
          </section>

          <section className="card stack" style={{ gap: 10 }} aria-labelledby="payment-title">
            <h2 id="payment-title" style={{ margin: '0 0 4px' }}>
              Payment method
            </h2>
            <div className="stack" style={{ gap: 10 }} role="radiogroup" aria-labelledby="payment-title">
              {methods.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={payment === m.id}
                  className="choice"
                  disabled={!m.enabled}
                  onClick={() => setPayment(m.id)}
                >
                  <span className="radio-dot" />
                  <span>
                    <span className="choice-title">{m.name}</span>
                    <span className="choice-sub">{methodSub[m.id] ?? ''}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>

        <aside className="side-col sticky">
          <div className="card stack" style={{ gap: 12 }}>
            <h2 style={{ margin: 0 }}>Your order</h2>
            {(quote?.items ?? cart.map((l) => ({ product_id: l.product_id, product_name: l.name, qty: l.qty, line_total: l.price * l.qty }))).map((it) => (
              <div className="sum-row" key={it.product_id} style={{ fontSize: 14 }}>
                <span>
                  {it.qty} × {displayName(it.product_name)}
                </span>
                <strong style={{ whiteSpace: 'nowrap' }}>{money(it.line_total)}</strong>
              </div>
            ))}
            <hr className="divider" />
            <div className="sum-row">
              <span className="muted">Subtotal</span>
              <span>{quote ? money(quote.subtotal) : '…'}</span>
            </div>
            <div className="sum-row">
              <span className="muted">Delivery</span>
              <span>{quote ? (quote.delivery_charge === 0 ? 'Free' : money(quote.delivery_charge)) : '…'}</span>
            </div>
            <div className="sum-row sum-total">
              <span>Total</span>
              <span>{quote ? money(quote.total) : '…'}</span>
            </div>
            {eta && (
              <div className="eta-box">
                <TruckIcon />
                <span>
                  Estimated delivery <strong>{eta}</strong>
                  <span className="muted"> ({form.area === 'dhaka' ? 'inside Dhaka' : 'outside Dhaka'}, {deliveryDaysLabel(form.area)})</span>
                </span>
              </div>
            )}
            {(quoteError || submitError) && (
              <p className="alert alert-error" role="alert" style={{ margin: 0 }}>
                {submitError || quoteError}{' '}
                {quoteError && (
                  <Link href="/cart" style={{ color: 'inherit' }}>
                    Review cart
                  </Link>
                )}
              </p>
            )}
            <button type="button" className="btn btn-primary btn-lg btn-block" onClick={placeOrder} disabled={placing || !quote}>
              {placing ? 'Placing your order…' : quote ? `Place order · ${money(quote.total)}` : 'Place order'}
            </button>
            <p className="muted" style={{ margin: 0, fontSize: 12, textAlign: 'center' }}>
              You pay when the parcel arrives. We call you before we ship.
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
