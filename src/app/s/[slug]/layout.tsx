import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { StoreFrame } from '@/components/StoreFrame';
import { imageSrc } from '@/lib/api';
import { getStorePartner } from '@/lib/store-server';

type Props = { params: Promise<{ slug: string }>; children: React.ReactNode };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const partner = await getStorePartner((await params).slug);
  if (!partner) return { title: 'Shop not found' };
  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'ruposhiinternational.com';
  const proto = h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https');
  const description = partner.tagline || `Shop at ${partner.shop_name}. Cash on delivery all over Bangladesh.`;
  const image = partner.banner || partner.logo;
  return {
    metadataBase: new URL(`${proto}://${host}`),
    title: { absolute: partner.shop_name, template: `%s · ${partner.shop_name}` },
    description,
    applicationName: partner.shop_name,
    openGraph: { title: partner.shop_name, description, type: 'website', images: image ? [imageSrc(image)] : undefined },
  };
}

export default async function PartnerShopLayout({ params, children }: Props) {
  const partner = await getStorePartner((await params).slug);
  if (!partner) notFound();
  return <StoreFrame partner={partner}>{children}</StoreFrame>;
}
