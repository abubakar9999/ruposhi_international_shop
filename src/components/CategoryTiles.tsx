import Link from 'next/link';
import type { Category, ShopProduct } from '@/lib/api';
import { productTint } from '@/lib/format';
import { ProductMedia } from './ProductMedia';

/** Visual category tiles; each shows one product from that category. */
export function CategoryTiles({ categories, products }: { categories: Category[]; products: ShopProduct[] }) {
  const tiles = categories
    .filter((c) => c.count > 0)
    .map((c) => ({ ...c, sample: products.find((p) => p.category === c.name && p.images.length > 0) ?? products.find((p) => p.category === c.name) }))
    .slice(0, 8);
  if (tiles.length < 2) return null;
  return (
    <section aria-labelledby="cat-title">
      <div className="section-head" style={{ marginTop: 40 }}>
        <h2 id="cat-title">What are you looking for?</h2>
      </div>
      <div className="cat-tiles">
        {tiles.map((c) => (
          <Link key={c.name} href={`/?category=${encodeURIComponent(c.name)}#products`} className="cat-tile" style={{ background: productTint(c.name) }}>
            <span className="cat-tile-media">{c.sample && <ProductMedia product={c.sample} />}</span>
            <span className="cat-tile-text">
              <strong>{c.name}</strong>
              <span>
                {c.count} {c.count === 1 ? 'product' : 'products'}
              </span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
