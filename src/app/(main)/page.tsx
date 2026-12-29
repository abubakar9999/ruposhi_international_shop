import { Suspense } from 'react';
import Link from 'next/link';
import { Catalog } from '@/components/Catalog';
import { ContactSection } from '@/components/ContactSection';
import { Faq } from '@/components/Faq';
import { ProductMedia } from '@/components/ProductMedia';
import { RecentlyViewed } from '@/components/ProductRail';
import { Promises } from '@/components/Promises';
import { serverGet, type Category, type ShopConfig, type ShopProduct } from '@/lib/api';
import { money, splitName } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [products, categories, config] = await Promise.all([
    serverGet<ShopProduct[]>('/shop/products'),
    serverGet<Category[]>('/shop/categories'),
    serverGet<ShopConfig>('/shop/config'),
  ]);

  const showcase = pickShowcase(products ?? []);
  const brands = [...new Set((products ?? []).map((p) => p.brand).filter(Boolean))].sort((a, b) => Number(isTiam(b)) - Number(isTiam(a)));

  return (
    <>
      <section className="shelf" aria-labelledby="hero-title">
        <div className="shelf-inner">
          <div className="shelf-copy">
            <h1 id="hero-title">Korean skincare, brought to your door</h1>
            <p>{brands.length > 0 && `${listOf(brands)}. `}Choose what you need and pay cash when it arrives.</p>
            <a href="#products" className="btn btn-primary btn-lg">
              See all products
            </a>
          </div>
          {showcase.length > 0 && (
            <ul className="shelf-row">
              {showcase.map((p, i) => (
                <li key={p.id}>
                  <Link href={`/products/${p.id}`}>
                    <span className="shelf-photo">
                      <ProductMedia product={p} priority={i < 3} decorative />
                    </span>
                    <span className="shelf-name">{splitName(p.name).title}</span>
                    <strong>{money(p.price)}</strong>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <Promises />

      {products === null ? (
        <div className="card empty" style={{ marginTop: 32 }} role="alert">
          <p style={{ margin: '0 0 8px', fontWeight: 700 }}>The shop is taking a short break.</p>
          <p className="muted" style={{ margin: 0 }}>We could not load products right now. Please refresh in a minute.</p>
        </div>
      ) : (
        <Suspense>
          <Catalog products={products} categories={categories ?? []} />
        </Suspense>
      )}
      <RecentlyViewed />
      <Faq config={config} />
      <ContactSection />
    </>
  );
}

const isTiam = (brand: string) => /^tia/i.test(brand);

/** Up to four products that can be bought now and have a photo, our main brand first. */
function pickShowcase(products: ShopProduct[]): ShopProduct[] {
  return products
    .filter((p) => p.in_stock && p.images.length > 0)
    .sort((a, b) => Number(isTiam(b.brand)) - Number(isTiam(a.brand)))
    .slice(0, 4);
}

function listOf(names: string[]): string {
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}
