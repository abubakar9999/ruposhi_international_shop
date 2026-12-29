'use client';

import Link from './Store';
import { useRef, useState } from 'react';
import type { ShopProduct } from '@/lib/api';
import { ProductMedia } from './ProductMedia';

/**
 * All photos of a product in one swipeable strip, with arrows for mouse users.
 * With `href` each photo links to the product (cards); with `thumbs` small previews are listed below.
 */
export function PhotoStrip({
  product,
  priority,
  href,
  thumbs,
}: {
  product: ShopProduct;
  priority?: boolean;
  href?: string;
  thumbs?: boolean;
}) {
  const strip = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(0);
  // Cards load only their first photo until someone points at or swipes them, to save data.
  const [touched, setTouched] = useState(false);
  const count = Math.max(1, product.images.length);
  const card = Boolean(href);

  const go = (i: number) => {
    const el = strip.current;
    if (!el) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left: ((i + count) % count) * el.clientWidth, behavior: calm ? 'auto' : 'smooth' });
  };

  return (
    <>
      <div className={card ? 'photo-strip' : 'photo-strip main'} onPointerEnter={() => setTouched(true)} onPointerDown={() => setTouched(true)}>
        <div
          ref={strip}
          className="photo-track"
          tabIndex={card || count === 1 ? -1 : 0}
          role={card ? undefined : 'group'}
          aria-label={card ? undefined : 'Product photos'}
          aria-hidden={card || undefined}
          onScroll={(e) => setShown(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))}
        >
          {Array.from({ length: count }, (_, i) => {
            const photo = (i === 0 || !card || touched) && <ProductMedia product={product} index={i} priority={priority && i === 0} />;
            return href ? (
              <Link key={i} href={href} className="photo-slide" tabIndex={-1} draggable={false}>
                {photo}
              </Link>
            ) : (
              <div key={i} className="photo-slide zoomable">
                {photo}
              </div>
            );
          })}
        </div>
        {count > 1 && (
          <>
            <button type="button" className="photo-arrow prev" aria-label="Previous photo" tabIndex={card ? -1 : 0} onClick={() => go(shown - 1)}>
              ‹
            </button>
            <button type="button" className="photo-arrow next" aria-label="Next photo" tabIndex={card ? -1 : 0} onClick={() => go(shown + 1)}>
              ›
            </button>
            {card ? (
              <span className="photo-dots" aria-hidden="true">
                {Array.from({ length: count }, (_, i) => (
                  <i key={i} className={i === shown ? 'on' : ''} />
                ))}
              </span>
            ) : (
              <span className="photo-count" aria-live="polite">
                <span className="sr-only">Photo </span>
                {shown + 1} / {count}
              </span>
            )}
          </>
        )}
      </div>
      {thumbs && count > 1 && (
        <div className="thumbs" role="group" aria-label="Choose a photo">
          {product.images.map((_, i) => (
            <button key={i} type="button" aria-current={i === shown} aria-label={`Photo ${i + 1}`} onClick={() => go(i)}>
              <ProductMedia product={product} index={i} />
            </button>
          ))}
        </div>
      )}
    </>
  );
}
