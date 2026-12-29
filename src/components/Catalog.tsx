'use client';

import { useStore } from './Store';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useMemo } from 'react';
import type { Category, ShopProduct } from '@/lib/api';
import { CategoryTiles } from './CategoryTiles';
import { ProductCard } from './ProductCard';

const SORTS = [
  { id: '', label: 'Featured' },
  { id: 'price-asc', label: 'Price: low to high' },
  { id: 'price-desc', label: 'Price: high to low' },
  { id: 'name', label: 'Name A–Z' },
] as const;

export function Catalog({ products, categories }: { products: ShopProduct[]; categories: Category[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const { path } = useStore();
  const pathname = usePathname();
  const category = params.get('category') ?? '';
  const skin = params.get('skin') ?? '';
  const sort = params.get('sort') ?? '';
  const inStock = params.get('stock') === '1';
  const q = (params.get('q') ?? '').trim().toLowerCase();

  // Skin types offered by at least one product, so the filter never shows an empty choice.
  // One choice for everything (such as "all") is not worth a filter.
  const skinTypes = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => p.skin_types.forEach((s) => s && set.add(s)));
    return set.size > 1 ? [...set].sort() : [];
  }, [products]);

  const list = useMemo(() => {
    const words = q ? q.split(/\s+/) : [];
    const out = products.filter((p) => {
      if (category && p.category !== category) return false;
      if (skin && !p.skin_types.includes(skin)) return false;
      if (inStock && !p.in_stock) return false;
      if (words.length === 0) return true;
      const hay = `${p.name} ${p.name_bn} ${p.brand} ${p.category} ${p.description} ${p.skin_types.join(' ')}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
    if (sort === 'price-asc') out.sort((a, b) => a.price - b.price);
    else if (sort === 'price-desc') out.sort((a, b) => b.price - a.price);
    else if (sort === 'name') out.sort((a, b) => a.name.localeCompare(b.name));
    else out.sort((a, b) => Number(b.in_stock) - Number(a.in_stock));
    return out;
  }, [products, category, skin, inStock, sort, q]);

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    const qs = next.toString();
    router.replace(`${pathname}${qs ? `?${qs}` : ''}`, { scroll: false });
  };

  const filtered = Boolean(category || skin || inStock || q);
  const label = `${list.length} ${list.length === 1 ? 'product' : 'products'}${category ? ` in ${category}` : ''}${q ? ` matching “${params.get('q')}”` : ''}`;

  return (
    <section aria-labelledby="products-title">
      <div className="section-head" id="products">
        <h2 id="products-title">Our products</h2>
      </div>
      <CategoryTiles categories={categories} products={products} value={category} onChange={(c) => setParam('category', c)} />

      <div className="toolbar">
        <p className="toolbar-count" aria-live="polite">
          {filtered ? label : ''}
        </p>
        {q && (
          <button type="button" className="link-btn" onClick={() => setParam('q', '')}>
            Clear search
          </button>
        )}
        {skinTypes.length > 0 && (
          <label className="select-pill">
            <span>Skin type</span>
            <select value={skin} onChange={(e) => setParam('skin', e.target.value)}>
              <option value="">All skin types</option>
              {skinTypes.map((s) => (
                <option key={s} value={s}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="toggle">
          <input type="checkbox" checked={inStock} onChange={(e) => setParam('stock', e.target.checked ? '1' : '')} />
          <span className="toggle-track" aria-hidden="true" />
          <span>In stock only</span>
        </label>
        <label className="select-pill">
          <span>Sort</span>
          <select value={sort} onChange={(e) => setParam('sort', e.target.value)}>
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {list.length > 0 ? (
        <div className="product-grid">
          {list.map((p, i) => (
            <ProductCard key={p.id} product={p} priority={i < 4} />
          ))}
        </div>
      ) : (
        <div className="card empty">
          <p style={{ margin: '0 0 16px', fontWeight: 700 }}>No products match your filters.</p>
          {filtered && (
            <button type="button" className="btn btn-outline" onClick={() => router.replace(path('/#products'), { scroll: false })}>
              Clear filters
            </button>
          )}
        </div>
      )}
    </section>
  );
}
