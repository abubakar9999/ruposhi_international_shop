import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { Catalog } from '@/components/Catalog';
import { Faq } from '@/components/Faq';
import { RecentlyViewed } from '@/components/ProductRail';
import { Promises } from '@/components/Promises';
import { imageSrc, serverGet, type Category, type ShopConfig, type ShopProduct } from '@/lib/api';
import { withStore } from '@/lib/store';
import { getStorePartner } from '@/lib/store-server';

export const dynamic = 'force-dynamic';

export default async function PartnerHomePage({ params }: { params: Promise<{ slug: string }> }) {
  const partner = await getStorePartner((await params).slug);
  if (!partner) notFound();
  const [products, categories, config] = await Promise.all([
    serverGet<ShopProduct[]>(withStore('/shop/products', partner.slug)),
    serverGet<Category[]>(withStore('/shop/categories', partner.slug)),
    serverGet<ShopConfig>('/shop/config'),
  ]);

  return (
    <>
      <section className="partner-hero" aria-labelledby="hero-title">
        {partner.banner && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageSrc(partner.banner)} alt="" className="partner-banner" />
        )}
        <div className="partner-intro">
          {partner.logo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageSrc(partner.logo)} alt="" className="partner-logo partner-logo-lg" />
          )}
          <div>
            <h1 id="hero-title">{partner.shop_name}</h1>
            {partner.tagline && <p className="lead">{partner.tagline}</p>}
          </div>
        </div>
        {partner.about && <p className="partner-about">{partner.about}</p>}
      </section>

      <Promises />

      {!products || products.length === 0 ? (
        <div className="card empty" style={{ marginTop: 32 }}>
          <p style={{ margin: '0 0 8px', fontWeight: 700 }}>
            {products ? 'Products are coming soon.' : 'The shop is taking a short break.'}
          </p>
          <p className="muted" style={{ margin: 0 }}>Please check back a little later.</p>
        </div>
      ) : (
        <Suspense>
          <Catalog products={products} categories={categories ?? []} />
        </Suspense>
      )}
      <RecentlyViewed />
      <Faq config={config} />
    </>
  );
}
