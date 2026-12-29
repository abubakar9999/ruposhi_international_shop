import type { Metadata } from 'next';
import { ProductView, productMetadata } from '@/components/ProductView';
import { getStorePartner } from '@/lib/store-server';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string; id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, id } = await params;
  const partner = await getStorePartner(slug);
  return productMetadata(id, slug, partner?.shop_name ?? '');
}

export default async function PartnerProductPage({ params }: Props) {
  const { slug, id } = await params;
  return <ProductView id={id} slug={slug} />;
}
