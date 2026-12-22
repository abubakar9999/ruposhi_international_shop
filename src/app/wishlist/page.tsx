'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { ProductCard } from '@/components/ProductCard';
import { RecentlyViewed } from '@/components/ProductRail';
import { useShop } from '@/components/ShopProvider';
import type { ShopProduct } from '@/lib/api';
import { useProducts } from '@/lib/useProducts';

export default function WishlistPage() {
  const { wishlist, ready, addToCart } = useShop();
  const all = useProducts(ready);
  const items = useMemo(() => {
    if (!all) return null;
    const byId = new Map(all.map((p) => [p.id, p]));
    return wishlist.map((id) => byId.get(id)).filter((p): p is ShopProduct => Boolean(p));
  }, [all, wishlist]);
  const available = items?.filter((p) => p.in_stock) ?? [];

  return (
    <>
      <div className="row" style={{ justifyContent: 'space-between', gap: 12, marginBottom: 20 }}>
        <div>
          <h1 className="page-title">Your wishlist</h1>
          <p className="muted" style={{ margin: '4px 0 0' }}>Saved on this device. No account needed.</p>
        </div>
        {available.length > 1 && (
          <button type="button" className="btn btn-primary" onClick={() => available.forEach((p) => addToCart(p))}>
            Add all {available.length} to cart
          </button>
        )}
      </div>

      {!ready || items === null ? (
        <div className="product-grid">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton" style={{ aspectRatio: '3 / 4' }} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="card empty">
          <p style={{ margin: '0 0 6px', fontSize: 18, fontWeight: 700 }}>Nothing saved yet</p>
          <p className="muted" style={{ margin: '0 0 18px' }}>Tap the ♡ on any product to keep it here for later.</p>
          <Link href="/" className="btn btn-primary">
            Discover products
          </Link>
        </div>
      ) : (
        <div className="product-grid">
          {items.map((p) => (
            <div className="reveal" key={p.id}>
              <ProductCard product={p} />
            </div>
          ))}
        </div>
      )}

      <RecentlyViewed />
    </>
  );
}
