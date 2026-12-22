import { Suspense } from 'react';
import Link from 'next/link';
import { Catalog } from '@/components/Catalog';
import { CategoryTiles } from '@/components/CategoryTiles';
import { Faq } from '@/components/Faq';
import { ProductMedia } from '@/components/ProductMedia';
import { RecentlyViewed } from '@/components/ProductRail';
import { serverGet, type Category, type ShopConfig, type ShopProduct } from '@/lib/api';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [products, categories, config] = await Promise.all([
    serverGet<ShopProduct[]>('/shop/products'),
    serverGet<Category[]>('/shop/categories'),
    serverGet<ShopConfig>('/shop/config'),
  ]);

  // Up to three in-stock products, photos first, for the hero collage.
  const showcase = [...(products ?? [])]
    .filter((p) => p.in_stock)
    .sort((a, b) => Number(b.images.length > 0) - Number(a.images.length > 0))
    .slice(0, 3);

  return (
    <>
      <section className="hero hero-lux" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="eyebrow">Official TIA&apos;M store · Ruposhi International</p>
          <h1 id="hero-title">
            Skin that glows, <em>delivered to your door</em>
          </h1>
          <p className="lead">
            Genuine Korean TIA&apos;M serums, cleansers and sunscreen from batch-tracked stock. No account needed: add to cart,
            enter your address and pay cash on delivery.
          </p>
          <div className="row" style={{ gap: 12 }}>
            <a href="#products" className="btn btn-primary btn-lg">
              Shop the collection
            </a>
            <Link href="/track" className="btn btn-outline btn-lg">
              Track an order
            </Link>
          </div>
          <ul className="hero-proof" aria-label="Why shop with us">
            <li>
              <strong>100%</strong> genuine stock
            </li>
            <li>
              <strong>1–3 days</strong> in Dhaka
            </li>
            <li>
              <strong>COD</strong> all over Bangladesh
            </li>
          </ul>
        </div>
        {showcase.length > 0 && (
          <div className="hero-art" aria-hidden="true">
            <span className="blob blob-a" />
            <span className="blob blob-b" />
            {showcase.map((p, i) => (
              <Link key={p.id} href={`/products/${p.id}`} className={`hero-tile hero-tile-${i}`} tabIndex={-1}>
                <ProductMedia product={p} priority={i === 0} />
              </Link>
            ))}
            <span className="hero-badge hero-badge-a">✓ Authentic TIA&apos;M</span>
            <span className="hero-badge hero-badge-b">Cash on delivery</span>
          </div>
        )}
      </section>

      <section className="trust-bar" aria-label="Our promise">
        <div>
          <strong>Genuine stock</strong>
          <span>Straight from the official importer</span>
        </div>
        <div>
          <strong>Fast delivery</strong>
          <span>1–3 days Dhaka · 3–5 days outside</span>
        </div>
        <div>
          <strong>Pay on delivery</strong>
          <span>Cash to the rider, nothing online</span>
        </div>
        <div>
          <strong>No account needed</strong>
          <span>Order with name, phone and address</span>
        </div>
      </section>

      {products === null ? (
        <div className="card empty" style={{ marginTop: 32 }} role="alert">
          <p style={{ margin: '0 0 8px', fontWeight: 700 }}>The shop is taking a short break.</p>
          <p className="muted" style={{ margin: 0 }}>We could not load products right now. Please refresh in a minute.</p>
        </div>
      ) : (
        <Suspense>
          <CategoryTiles categories={categories ?? []} products={products} />
          <Catalog products={products} categories={categories ?? []} />
        </Suspense>
      )}
      <RecentlyViewed />
      <Faq config={config} />
    </>
  );
}
