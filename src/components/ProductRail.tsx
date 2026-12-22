'use client';

import { useMemo } from 'react';
import type { ShopProduct } from '@/lib/api';
import { useProducts } from '@/lib/useProducts';
import { ProductCard } from './ProductCard';
import { useShop } from './ShopProvider';

/** A horizontal, swipeable row of products. */
export function ProductRail({ title, products, id }: { title: string; products: ShopProduct[]; id?: string }) {
  if (products.length === 0) return null;
  const headingId = id ?? `rail-${title.replace(/\W+/g, '-').toLowerCase()}`;
  return (
    <section aria-labelledby={headingId} className="rail-section">
      <div className="section-head" style={{ marginTop: 40 }}>
        <h2 id={headingId}>{title}</h2>
      </div>
      <div className="rail">
        {products.map((p) => (
          <div className="rail-item" key={p.id}>
            <ProductCard product={p} />
          </div>
        ))}
      </div>
    </section>
  );
}

/** Products this shopper looked at before, newest first (kept in this browser only). */
export function RecentlyViewed({ excludeId }: { excludeId?: string }) {
  const { recent, ready } = useShop();
  const ids = useMemo(() => recent.filter((id) => id !== excludeId), [recent, excludeId]);
  const all = useProducts(ready && ids.length > 0);
  const list = useMemo(() => {
    if (!all) return [];
    const byId = new Map(all.map((p) => [p.id, p]));
    return ids.map((id) => byId.get(id)).filter((p): p is ShopProduct => Boolean(p));
  }, [all, ids]);
  return <ProductRail title="Recently viewed" products={list} id="recently-viewed" />;
}
