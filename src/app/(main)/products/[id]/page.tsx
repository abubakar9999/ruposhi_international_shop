import type { Metadata } from 'next';
import { ProductView, productMetadata } from '@/components/ProductView';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return productMetadata((await params).id, '', 'Ruposhi International');
}

export default async function ProductPage({ params }: Props) {
  return <ProductView id={(await params).id} slug="" />;
}
