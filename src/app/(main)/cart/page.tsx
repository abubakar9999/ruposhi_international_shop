'use client';

import Link, { useStore } from '@/components/Store';
import { useEffect, useState } from 'react';
import { ProductMedia } from '@/components/ProductMedia';
import { MAX_QTY, useShop } from '@/components/ShopProvider';
import { api, type Quote } from '@/lib/api';
import { displayName, money } from '@/lib/format';

export default function CartPage() {
  const { cart, ready, setQty, removeFromCart, cartCount, customer, authChecked } = useShop();
  const { partner } = useStore();
  const canLogIn = !partner && authChecked && !customer;
  const [quote, setQuote] = useState<Quote | null>(null);
  const [problem, setProblem] = useState('');

  // Ask the server for live prices and stock whenever the cart changes.
  useEffect(() => {
    if (!ready || cart.length === 0) {
      setQuote(null);
      setProblem('');
      return;
    }
    let cancelled = false;
    const t = setTimeout(() => {
      api<Quote>('/shop/checkout/quote', {
        method: 'POST',
        body: { items: cart.map((l) => ({ product_id: l.product_id, qty: l.qty })), area: 'dhaka' },
        auth: false,
      })
        .then((q) => {
          if (cancelled) return;
          setQuote(q);
          setProblem('');
        })
        .catch((err: Error) => {
          if (cancelled) return;
          setQuote(null);
          setProblem(err.message);
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [cart, ready]);

  if (!ready) return <div className="skeleton" style={{ height: 240 }} />;

  if (cart.length === 0) {
    return (
      <>
        <h1 className="page-title" style={{ marginBottom: 20 }}>Your cart</h1>
        <div className="card empty">
          <p style={{ margin: '0 0 16px', fontSize: 18, fontWeight: 700 }}>Your cart is empty</p>
          <Link href="/#products" className="btn btn-primary">
            See all products
          </Link>
          {canLogIn && (
            <p className="muted" style={{ margin: '16px 0 0' }}>
              Saved products in your account? <Link href="/login?next=/cart">Log in</Link> to see them.
            </p>
          )}
        </div>
      </>
    );
  }

  const livePrice = (id: string) => quote?.items.find((i) => i.product_id === id)?.unit_price;
  const subtotal = quote?.subtotal ?? cart.reduce((n, l) => n + l.price * l.qty, 0);

  return (
    <>
      <h1 className="page-title" style={{ marginBottom: 20 }}>Your cart</h1>
      <div className="split">
        <div className="main-col">
          <div className="card" style={{ paddingTop: 4, paddingBottom: 4 }}>
            {cart.map((l) => {
              const price = livePrice(l.product_id) ?? l.price;
              return (
                <div className="line-item" key={l.product_id}>
                  <Link href={`/products/${l.product_id}`} className="line-thumb" tabIndex={-1} aria-hidden="true">
                    <ProductMedia product={{ name: l.name, sku: l.sku, images: l.image ? [l.image] : [], brand: "TIA'M" }} />
                  </Link>
                  <div style={{ flex: '1 1 200px' }}>
                    <Link href={`/products/${l.product_id}`} style={{ color: 'var(--ink)', fontWeight: 700, textDecoration: 'none' }}>
                      {displayName(l.name)}
                    </Link>
                    <div className="muted" style={{ fontSize: 13 }}>
                      {money(price)} each
                    </div>
                  </div>
                  <div className="stepper">
                    <button type="button" aria-label={`Decrease quantity of ${displayName(l.name)}`} onClick={() => setQty(l.product_id, l.qty - 1)} disabled={l.qty <= 1}>
                      −
                    </button>
                    <span>{l.qty}</span>
                    <button type="button" aria-label={`Increase quantity of ${displayName(l.name)}`} onClick={() => setQty(l.product_id, l.qty + 1)} disabled={l.qty >= MAX_QTY}>
                      +
                    </button>
                  </div>
                  <strong style={{ minWidth: 88, textAlign: 'right' }}>{money(price * l.qty)}</strong>
                  <button type="button" className="link-btn" style={{ color: 'var(--muted)' }} onClick={() => removeFromCart(l.product_id)}>
                    Remove
                  </button>
                </div>
              );
            })}
          </div>
        </div>
        <aside className="side-col">
          <div className="card stack" style={{ gap: 12 }}>
            <h2 style={{ margin: 0 }}>Order summary</h2>
            <div className="sum-row">
              <span className="muted">
                Subtotal ({cartCount} {cartCount === 1 ? 'item' : 'items'})
              </span>
              <strong>{money(subtotal)}</strong>
            </div>
            <div className="sum-row">
              <span className="muted">Delivery</span>
              <span className="muted">Calculated at checkout</span>
            </div>
            {problem && (
              <p className="alert alert-error" role="alert" style={{ margin: 0 }}>
                {problem}
              </p>
            )}
            {problem ? (
              <button type="button" className="btn btn-primary btn-lg btn-block" disabled>
                Checkout
              </button>
            ) : (
              <Link href="/checkout" className="btn btn-primary btn-lg btn-block">
                Checkout
              </Link>
            )}
            <p className="muted" style={{ margin: 0, fontSize: 13, textAlign: 'center' }}>
              {canLogIn ? (
                <>
                  You can order without an account. <Link href="/login?next=/cart">Log in</Link> to keep this cart in yours.
                </>
              ) : customer && !partner ? (
                'This cart is saved to your account.'
              ) : (
                'No account needed to order.'
              )}
            </p>
            <Link href="/" className="btn btn-ghost">
              Continue shopping
            </Link>
          </div>
        </aside>
      </div>
    </>
  );
}
