import { StoreFrame } from '@/components/StoreFrame';

export default function MainShopLayout({ children }: { children: React.ReactNode }) {
  return <StoreFrame partner={null}>{children}</StoreFrame>;
}
