'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import type { ShopProduct } from '@/lib/api';
import { deliveryDaysLabel, deliveryWindow, displayName, money } from '@/lib/format';
import { ShareIcon, TruckIcon } from './Icons';
import { ProductMedia } from './ProductMedia';
import { ProductRail, RecentlyViewed } from './ProductRail';
import { MAX_QTY, useShop } from './ShopProvider';
import { WishButton } from './WishButton';

export function ProductDetail({ product, related = [] }: { product: ShopProduct; related?: ShopProduct[] }) {
  const { addToCart, markViewed, toast } = useShop();
  const buyRef = useRef<HTMLDivElement>(null);
  const [buyHidden, setBuyHidden] = useState(false);
  const [eta, setEta] = useState('');

  // Dates depend on the shopper's clock, so work them out in the browser.
  useEffect(() => setEta(deliveryWindow('dhaka')), []);

  useEffect(() => {
    markViewed(product.id);
  }, [product.id, markViewed]);

  // Show a sticky buy bar on phones once the main buttons scroll out of view.
  useEffect(() => {
    const el = buyRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setBuyHidden(!entry.isIntersecting && entry.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const share = async () => {
    const url = window.location.href;
    const title = `${product.brand} ${displayName(product.name)}`;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast('Link copied — paste it to share');
    } catch {
      /* the shopper closed the share sheet */
    }
  };
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const [shown, setShown] = useState(0);
  const [lang, setLang] = useState<'en' | 'bn'>('en');
  const hasBN = Boolean(product.name_bn || product.description_bn);
  const maxQty = product.low_stock_left > 0 ? Math.min(MAX_QTY, product.low_stock_left) : MAX_QTY;
  const description = lang === 'bn' && product.description_bn ? product.description_bn : product.description;

  return (
    <>
      <Link href="/" className="btn btn-ghost" style={{ paddingLeft: 0 }}>
        ← Back to shop
      </Link>
      <div className="pdp">
        <div className="pdp-media">
          <div className="main zoomable">
            <ProductMedia product={product} index={shown} priority />
          </div>
          {product.images.length > 1 && (
            <div className="thumbs" role="group" aria-label="Product photos">
              {product.images.map((_, i) => (
                <button key={i} type="button" aria-current={i === shown} aria-label={`Photo ${i + 1}`} onClick={() => setShown(i)}>
                  <ProductMedia product={product} index={i} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="pdp-info">
          <div className="row" style={{ justifyContent: 'space-between', gap: 12 }}>
            <span className="eyebrow" style={{ margin: 0 }}>
              {product.brand} · {product.category}
            </span>
            {hasBN && (
              <div className="chips" role="group" aria-label="Language">
                <button type="button" className="chip" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>
                  English
                </button>
                <button type="button" className="chip" aria-pressed={lang === 'bn'} onClick={() => setLang('bn')} lang="bn">
                  বাংলা
                </button>
              </div>
            )}
          </div>
          <div className="row" style={{ gap: 12, justifyContent: 'space-between', flexWrap: 'nowrap', alignItems: 'flex-start' }}>
            <h1 lang={lang === 'bn' && product.name_bn ? 'bn' : 'en'}>
              {lang === 'bn' && product.name_bn ? product.name_bn : displayName(product.name)}
            </h1>
            <div className="row" style={{ gap: 8, flexWrap: 'nowrap' }}>
              <WishButton productId={product.id} name={product.name} className="icon-btn icon-btn-line" />
              <button type="button" className="icon-btn icon-btn-line" aria-label="Share this product" onClick={share}>
                <ShareIcon />
              </button>
            </div>
          </div>
          <div>
            <span className="price" style={{ fontSize: 28 }}>
              {money(product.price)}
            </span>
            {product.compare_at_price > product.price && <span className="compare">{money(product.compare_at_price)}</span>}
          </div>
          {!product.in_stock && <div className="alert alert-error">Out of stock right now.</div>}
          {product.in_stock && product.low_stock_left > 0 && (
            <div className="alert" style={{ background: 'var(--warn-soft)', color: 'var(--warn-ink)' }}>
              Only {product.low_stock_left} left in stock
            </div>
          )}

          {product.in_stock && (
            <div className="row" style={{ gap: 12 }} ref={buyRef}>
              <div className="stepper">
                <button type="button" aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))}>
                  −
                </button>
                <span aria-live="polite" aria-label={`Quantity ${qty}`}>
                  {qty}
                </span>
                <button type="button" aria-label="Increase quantity" onClick={() => setQty((q) => Math.min(maxQty, q + 1))}>
                  +
                </button>
              </div>
              <button type="button" className="btn btn-outline btn-lg" style={{ flex: '1 1 150px' }} onClick={() => addToCart(product, qty)}>
                Add to cart
              </button>
              <button
                type="button"
                className="btn btn-primary btn-lg"
                style={{ flex: '1 1 150px' }}
                onClick={() => {
                  addToCart(product, qty);
                  router.push('/checkout');
                }}
              >
                Buy now
              </button>
            </div>
          )}

          <div className="assure">
            <span>
              <TruckIcon /> Inside Dhaka {deliveryDaysLabel('dhaka')} · Outside Dhaka {deliveryDaysLabel('outside')}
            </span>
            {eta && product.in_stock && (
              <span className="assure-eta">Order today, arrives {eta} in Dhaka</span>
            )}
            <span>✓ Genuine TIA&apos;M, batch &amp; expiry tracked</span>
            <span>✓ Cash on delivery, no account needed</span>
          </div>

          {description && (
            <p style={{ margin: 0, color: 'var(--ink-2)', whiteSpace: 'pre-line' }} lang={lang === 'bn' && product.description_bn ? 'bn' : 'en'}>
              {description}
            </p>
          )}

          <ul className="spec">
            {product.pack_size && (
              <li>
                <span className="muted">Size</span>
                <strong>{product.pack_size}</strong>
              </li>
            )}
            {product.skin_types.length > 0 && (
              <li>
                <span className="muted">Suits</span>
                <strong>{product.skin_types.join(', ')} skin</strong>
              </li>
            )}
            <li>
              <span className="muted">SKU</span>
              <strong>{product.sku}</strong>
            </li>
            <li>
              <span className="muted">Payment</span>
              <strong>Cash on delivery</strong>
            </li>
            <li>
              <span className="muted">Delivery time</span>
              <strong>
                Dhaka {deliveryDaysLabel('dhaka')}, outside {deliveryDaysLabel('outside')}
              </strong>
            </li>
            <li>
              <span className="muted">Delivery charge</span>
              <strong>Shown at checkout by area</strong>
            </li>
          </ul>
        </div>
      </div>

      <ProductRail title="You may also like" products={related} id="related" />
      <RecentlyViewed excludeId={product.id} />

      {product.in_stock && (
        <div className={`buy-bar${buyHidden ? ' show' : ''}`} aria-hidden={!buyHidden} inert={!buyHidden}>
          <div className="stack" style={{ minWidth: 0 }}>
            <span className="ellipsis" style={{ fontSize: 13 }}>{displayName(product.name)}</span>
            <strong>{money(product.price)}</strong>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => addToCart(product, qty)}>
            Add to cart
          </button>
        </div>
      )}
    </>
  );
}
