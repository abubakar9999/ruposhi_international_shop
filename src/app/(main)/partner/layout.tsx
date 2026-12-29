import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'নিজের অনলাইন দোকান',
  description: 'বিনা খরচে নিজের নামে অনলাইন দোকান খুলুন। অর্ডার আনবেন আপনি, ডেলিভারি দেব আমরা।',
};

export default function PartnerLayout({ children }: { children: React.ReactNode }) {
  return <div lang="bn">{children}</div>;
}
