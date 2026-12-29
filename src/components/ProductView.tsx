import type { Metadata } from 'next';
import Link from '@/components/Store';
import { ProductDetail } from '@/components/ProductDetail';
import { imageSrc, serverGet, type ShopProduct } from '@/lib/api';
import { displayName } from '@/lib/format';
import { withStore } from '@/lib/store';

const productPath = (id: string, slug: string) => withStore(`/shop/products/${encodeURIComponent(id)}`, slug);

export async function productMetadata(id: string, slug: string, seller: string): Promise<Metadata> {
  const p = await serverGet<ShopProduct>(productPath(id, slug));
  if (!p) return { title: 'Product not found' };
  const title = `${p.brand} ${displayName(p.name)}`;
  const description = p.description || `${title} — genuine stock from ${seller}.`;
  // Entrepreneurs share product links, so give Facebook and WhatsApp a photo to show.
  if (slug) return { title, description, openGraph: { title, description, images: p.images[0] ? [imageSrc(p.images[0])] : undefined } };
  return { title, description };
}

/** A product page, in the main shop (slug '') or an entrepreneur's. */
export async function ProductView({ id, slug }: { id: string; slug: string }) {
  const product = await serverGet<ShopProduct>(productPath(id, slug));
  if (!product) {
    return (
      <div className="card empty">
        <h1 style={{ fontSize: 24, margin: '0 0 8px' }}>This product is not available</h1>
        <p className="muted" style={{ margin: '0 0 20px' }}>It may have sold out or been removed from the online shop.</p>
        <Link href="/" className="btn btn-primary">
          Browse products
        </Link>
      </div>
    );
  }
  // Same category first, then anything else in stock, to fill a row of suggestions.
  const all = (await serverGet<ShopProduct[]>(withStore('/shop/products', slug))) ?? [];
  const others = all.filter((p) => p.id !== product.id && p.in_stock);
  const related = [...others.filter((p) => p.category === product.category), ...others.filter((p) => p.category !== product.category)].slice(0, 8);
  return <ProductDetail product={product} related={related} />;
}
