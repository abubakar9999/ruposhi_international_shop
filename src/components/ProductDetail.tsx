'use client';

import Link, { useStore } from './Store';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import type { ShopProduct } from '@/lib/api';
import { whatsappLink } from '@/lib/company';
import { deliveryDaysLabel, deliveryWindow, displayName, money, splitName } from '@/lib/format';
import { CashIcon, ChatIcon, ShareIcon, TruckIcon } from './Icons';
import { PhotoStrip } from './PhotoStrip';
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
  const { path, partner } = useStore();
  const [qty, setQty] = useState(1);
  const [lang, setLang] = useState<'en' | 'bn'>('en');
  const { title, detail } = splitName(product.name);
  const askHref = whatsappLink(partner, `Hi, I have a question about ${displayName(product.name)}.`);
  const hasBN = Boolean(product.name_bn || product.description_bn);
  const maxQty = product.low_stock_left > 0 ? Math.min(MAX_QTY, product.low_stock_left) : MAX_QTY;
  const description = lang === 'bn' && product.description_bn ? product.description_bn : product.description;

  return (
    <>
      <Link href="/#products" className="btn btn-ghost" style={{ paddingLeft: 0 }}>
        All products
      </Link>
      <div className="pdp">
        <div className="pdp-media">
          <PhotoStrip key={product.id} product={product} priority thumbs />
        </div>

        <div className="pdp-info">
          <div className="row" style={{ justifyContent: 'space-between', gap: 12 }}>
            <Link href={`/?category=${encodeURIComponent(product.category)}#products`} className="pdp-cat">
              {product.brand} {product.category}
            </Link>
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
            <div>
              <h1 lang={lang === 'bn' && product.name_bn ? 'bn' : 'en'}>{lang === 'bn' && product.name_bn ? product.name_bn : title}</h1>
              {detail && <p className="pdp-detail">{detail}</p>}
            </div>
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
                  router.push(path('/checkout'));
                }}
              >
                Buy now
              </button>
            </div>
          )}

          <div className="assure">
            <span>
              <TruckIcon /> {deliveryDaysLabel('dhaka')} in Dhaka, {deliveryDaysLabel('outside')} outside
            </span>
            {eta && product.in_stock && (
              <span className="assure-eta">Order today, arrives {eta} in Dhaka</span>
            )}
            <span>
              <CashIcon /> Cash on delivery, no account needed
            </span>
            {askHref && (
              <a href={askHref} target="_blank" rel="noopener noreferrer">
                <ChatIcon size={18} /> {product.in_stock ? 'Ask about this product on WhatsApp' : 'Ask on WhatsApp when it will be back'}
              </a>
            )}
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
            {product.skin_types.length > 0 && !product.skin_types.includes('all') && (
              <li>
                <span className="muted">Suits</span>
                <strong>{product.skin_types.map((s) => s.replace('_', '-')).join(', ')} skin</strong>
              </li>
            )}
            <li>
              <span className="muted">SKU</span>
              <strong>{product.sku}</strong>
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
            <span className="ellipsis" style={{ fontSize: 14 }}>{title}</span>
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
