'use client';

import type { Category, ShopProduct } from '@/lib/api';
import { ProductMedia } from './ProductMedia';

/** Category filter with one product photo per category. */
export function CategoryTiles({
  categories,
  products,
  value,
  onChange,
}: {
  categories: Category[];
  products: ShopProduct[];
  value: string;
  onChange: (category: string) => void;
}) {
  const tiles = categories
    .filter((c) => c.count > 0)
    .map((c) => {
      const inside = products.filter((p) => p.category === c.name);
      return { ...c, sample: inside.find((p) => p.images.length > 0) ?? inside[0] };
    });
  if (tiles.length < 2) return null;
  return (
    <div className="cats" role="group" aria-label="Filter by category">
      <button type="button" className="cat" aria-pressed={!value} onClick={() => onChange('')}>
        <span className="cat-photo cat-all">{products.length}</span>
        <span>All products</span>
      </button>
      {tiles.map((c) => (
        <button key={c.name} type="button" className="cat" aria-pressed={value === c.name} onClick={() => onChange(value === c.name ? '' : c.name)}>
          <span className="cat-photo">{c.sample && <ProductMedia product={c.sample} decorative />}</span>
          <span>{c.name}</span>
        </button>
      ))}
    </div>
  );
}
