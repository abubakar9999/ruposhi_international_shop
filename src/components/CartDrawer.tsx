'use client';

import Link from './Store';
import { usePathname } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { api, type ShopConfig } from '@/lib/api';
import { useProducts } from '@/lib/useProducts';
import { deliveryDaysLabel, displayName, money } from '@/lib/format';
import { CloseIcon, TruckIcon } from './Icons';
import { ProductMedia } from './ProductMedia';
import { MAX_QTY, useShop } from './ShopProvider';

/** Slide-in cart that opens when something is added, so shoppers can keep browsing or check out. */
export function CartDrawer() {
  const { cart, cartOpen, closeCart, setQty, removeFromCart, cartCount, addToCart } = useShop();
  const pathname = usePathname();
  const closeRef = useRef<HTMLButtonElement>(null);
  const [freeAbove, setFreeAbove] = useState(0);
  const [loadedConfig, setLoadedConfig] = useState(false);

  // Close when the page changes (e.g. after tapping Checkout).
  useEffect(() => {
    closeCart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    if (!cartOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCart();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [cartOpen, closeCart]);

  useEffect(() => {
    if (!cartOpen || loadedConfig) return;
    setLoadedConfig(true);
    api<ShopConfig>('/shop/config', { auth: false })
      .then((c) => setFreeAbove(c.free_delivery_above || 0))
      .catch(() => undefined);
  }, [cartOpen, loadedConfig]);

  // A few in-stock products that are not in the bag yet, same categories first.
  const all = useProducts(cartOpen && cart.length > 0);
  const extras = useMemo(() => {
    if (!all || cart.length === 0) return [];
    const inBag = new Set(cart.map((l) => l.product_id));
    const cats = new Set(all.filter((p) => inBag.has(p.id)).map((p) => p.category));
    const pool = all.filter((p) => p.in_stock && !inBag.has(p.id));
    return [...pool.filter((p) => cats.has(p.category)), ...pool.filter((p) => !cats.has(p.category))].slice(0, 6);
  }, [all, cart]);

  const subtotal = cart.reduce((n, l) => n + l.price * l.qty, 0);
  const left = freeAbove > 0 ? Math.max(0, freeAbove - subtotal) : 0;

  return (
    <div className={`drawer-root${cartOpen ? ' open' : ''}`} aria-hidden={!cartOpen}>
      <div className="drawer-scrim" onClick={closeCart} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title" inert={!cartOpen}>
        <div className="drawer-head">
          <h2 id="drawer-title">
            Your cart <span className="muted">({cartCount})</span>
          </h2>
          <button ref={closeRef} type="button" className="icon-btn" aria-label="Close cart" onClick={closeCart}>
            <CloseIcon />
          </button>
        </div>

        {freeAbove > 0 && cart.length > 0 && (
          <div className="free-ship">
            <TruckIcon />
            <div style={{ flex: 1 }}>
              <span>{left > 0 ? <>Add <strong>{money(left)}</strong> more for free delivery</> : <strong>You get free delivery!</strong>}</span>
              <div className="meter" aria-hidden="true">
                <span style={{ width: `${Math.min(100, (subtotal / freeAbove) * 100)}%` }} />
              </div>
            </div>
          </div>
        )}

        <div className="drawer-body">
          {cart.length === 0 ? (
            <div className="empty" style={{ padding: '48px 8px' }}>
              <p style={{ margin: '0 0 16px', fontWeight: 700 }}>Your cart is empty</p>
              <button type="button" className="btn btn-primary" onClick={closeCart}>
                Start shopping
              </button>
            </div>
          ) : (
            cart.map((l) => (
              <div className="drawer-line" key={l.product_id}>
                <Link href={`/products/${l.product_id}`} className="line-thumb" tabIndex={-1} aria-hidden="true">
                  <ProductMedia product={{ name: l.name, sku: l.sku, images: l.image ? [l.image] : [], brand: "TIA'M" }} />
                </Link>
                <div className="stack" style={{ flex: 1, gap: 6, minWidth: 0 }}>
                  <Link href={`/products/${l.product_id}`} className="drawer-name">
                    {displayName(l.name)}
                  </Link>
                  <div className="row" style={{ justifyContent: 'space-between', gap: 8 }}>
                    <div className="stepper stepper-sm">
                      <button
                        type="button"
                        aria-label={`Decrease quantity of ${displayName(l.name)}`}
                        onClick={() => (l.qty <= 1 ? removeFromCart(l.product_id) : setQty(l.product_id, l.qty - 1))}
                      >
                        −
                      </button>
                      <span>{l.qty}</span>
                      <button
                        type="button"
                        aria-label={`Increase quantity of ${displayName(l.name)}`}
                        onClick={() => setQty(l.product_id, l.qty + 1)}
                        disabled={l.qty >= MAX_QTY}
                      >
                        +
                      </button>
                    </div>
                    <strong>{money(l.price * l.qty)}</strong>
                  </div>
                </div>
              </div>
            ))
          )}
          {extras.length > 0 && (
            <div className="xsell">
              <h3>Pairs well with</h3>
              <div className="xsell-row">
                {extras.map((p) => (
                  <div className="xsell-item" key={p.id}>
                    <Link href={`/products/${p.id}`} className="xsell-thumb" tabIndex={-1} aria-hidden="true">
                      <ProductMedia product={p} />
                    </Link>
                    <Link href={`/products/${p.id}`} className="xsell-name">
                      {displayName(p.name)}
                    </Link>
                    <div className="row" style={{ justifyContent: 'space-between', gap: 6, flexWrap: 'nowrap' }}>
                      <strong style={{ fontSize: 14 }}>{money(p.price)}</strong>
                      <button type="button" className="xsell-add" onClick={() => addToCart(p)} aria-label={`Add ${displayName(p.name)} to cart`}>
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {cart.length > 0 && (
          <div className="drawer-foot">
            <div className="sum-row">
              <span className="muted">Subtotal</span>
              <strong style={{ fontSize: 18 }}>{money(subtotal)}</strong>
            </div>
            <p className="muted" style={{ margin: 0, fontSize: 13 }}>
              Delivery in {deliveryDaysLabel('dhaka')} inside Dhaka, {deliveryDaysLabel('outside')} outside. Charge added at checkout. No account
              needed, pay cash on delivery.
            </p>
            <Link href="/checkout" className="btn btn-primary btn-lg btn-block">
              Checkout
            </Link>
            <Link href="/cart" className="btn btn-outline btn-block">
              View full cart
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
