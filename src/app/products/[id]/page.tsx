import type { Metadata } from 'next';
import Link from 'next/link';
import { ProductDetail } from '@/components/ProductDetail';
import { serverGet, type ShopProduct } from '@/lib/api';
import { displayName } from '@/lib/format';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const p = await serverGet<ShopProduct>(`/shop/products/${encodeURIComponent(id)}`);
  if (!p) return { title: 'Product not found' };
  return {
    title: `${p.brand} ${displayName(p.name)}`,
    description: p.description || `${p.brand} ${displayName(p.name)} — genuine stock from Ruposhi International.`,
  };
}

export default async function ProductPage({ params }: Props) {
  const { id } = await params;
  const product = await serverGet<ShopProduct>(`/shop/products/${encodeURIComponent(id)}`);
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
  const all = (await serverGet<ShopProduct[]>('/shop/products')) ?? [];
  const others = all.filter((p) => p.id !== product.id && p.in_stock);
  const related = [...others.filter((p) => p.category === product.category), ...others.filter((p) => p.category !== product.category)].slice(0, 8);
  return <ProductDetail product={product} related={related} />;
}
