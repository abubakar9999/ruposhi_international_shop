'use client';

import NextLink from 'next/link';
import { createContext, useCallback, useContext, type ComponentProps } from 'react';
import { storePath, type StorePartner } from '@/lib/store';

const StoreContext = createContext<StorePartner | null>(null);

export function StoreProvider({ partner, children }: { partner: StorePartner | null; children: React.ReactNode }) {
  return <StoreContext.Provider value={partner}>{children}</StoreContext.Provider>;
}

/** The entrepreneur whose shop this is (null on the main shop), and paths that stay inside it. */
export function useStore() {
  const partner = useContext(StoreContext);
  const slug = partner?.slug ?? '';
  const path = useCallback((href: string) => storePath(slug, href), [slug]);
  return { partner, slug, path };
}

/** next/link that keeps shoppers inside the entrepreneur's shop they are visiting. */
export default function StoreLink({ href, ...props }: Omit<ComponentProps<typeof NextLink>, 'href'> & { href: string }) {
  const { path } = useStore();
  return <NextLink href={path(href)} {...props} />;
}
