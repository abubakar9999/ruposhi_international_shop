'use client';

import Link from './Store';
import type { ShopProduct } from '@/lib/api';
import { money, splitName } from '@/lib/format';
import { AddButton } from './AddButton';
import { PhotoStrip } from './PhotoStrip';
import { WishButton } from './WishButton';

export function ProductCard({ product, priority }: { product: ShopProduct; priority?: boolean }) {
  const href = `/products/${product.id}`;
  const { title, detail } = splitName(product.name);
  const off = product.compare_at_price > product.price ? Math.round((1 - product.price / product.compare_at_price) * 100) : 0;
  return (
    <article className={product.in_stock ? 'product-card' : 'product-card is-out'}>
      <div className="media-wrap">
        <div className="media">
          <PhotoStrip product={product} priority={priority} href={href} />
        </div>
        {product.in_stock && off > 0 && <span className="ribbon ribbon-sale">{off}% off</span>}
        {product.in_stock && off === 0 && product.low_stock_left > 0 && <span className="ribbon ribbon-warn">Only {product.low_stock_left} left</span>}
        <WishButton productId={product.id} name={product.name} />
      </div>
      <div className="body">
        <Link href={href} className="name">
          {title}
        </Link>
        {(detail || product.pack_size) && <span className="detail">{detail || product.pack_size}</span>}
      </div>
      <p className="card-price">
        <span className="price">{money(product.price)}</span>
        {off > 0 && <span className="compare">{money(product.compare_at_price)}</span>}
      </p>
      <AddButton product={product} />
    </article>
  );
}
