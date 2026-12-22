'use client';

import Link from 'next/link';
import type { ShopProduct } from '@/lib/api';
import { displayName, money } from '@/lib/format';
import { ProductMedia } from './ProductMedia';
import { useShop } from './ShopProvider';
import { WishButton } from './WishButton';

export function ProductCard({ product, priority }: { product: ShopProduct; priority?: boolean }) {
  const { addToCart } = useShop();
  const href = `/products/${product.id}`;
  const name = displayName(product.name);
  const off = product.compare_at_price > product.price ? Math.round((1 - product.price / product.compare_at_price) * 100) : 0;
  return (
    <article className="product-card">
      <div className="media-wrap">
        <Link href={href} className="media" tabIndex={-1} aria-hidden="true">
          <ProductMedia product={product} priority={priority} />
        </Link>
        {!product.in_stock && <span className="ribbon">Out of stock</span>}
        {product.in_stock && off > 0 && <span className="ribbon ribbon-sale">−{off}%</span>}
        {product.in_stock && off === 0 && product.low_stock_left > 0 && <span className="ribbon ribbon-warn">Only {product.low_stock_left} left</span>}
        <WishButton productId={product.id} name={product.name} />
      </div>
      <div className="body">
        <span className="cat">{product.category}</span>
        <Link href={href} className="name">
          {name}
        </Link>
        {product.pack_size && <span className="muted" style={{ fontSize: 13 }}>{product.pack_size}</span>}
      </div>
      <div className="foot">
        <span>
          <span className="price">{money(product.price)}</span>
          {off > 0 && <span className="compare">{money(product.compare_at_price)}</span>}
        </span>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={!product.in_stock}
          onClick={() => addToCart(product)}
          aria-label={`Add ${name} to cart`}
        >
          {product.in_stock ? 'Add to cart' : 'Sold out'}
        </button>
      </div>
    </article>
  );
}
