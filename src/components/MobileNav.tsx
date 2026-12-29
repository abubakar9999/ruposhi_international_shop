'use client';

import Link, { useStore } from './Store';
import { usePathname } from 'next/navigation';
import { BagIcon, HeartIcon, HomeIcon, TruckIcon, UserIcon } from './Icons';
import { useShop } from './ShopProvider';

/** App-style bottom bar on phones. Hidden on checkout so it never covers the order button. */
export function MobileNav() {
  const pathname = usePathname();
  const { cartCount, wishlist, customer, ready, openCart } = useShop();
  const { partner, path } = useStore();
  if (pathname.startsWith(path('/checkout'))) return null;

  const accountHref = customer ? '/account' : '/login';
  const is = (p: string) => (p === '/' ? pathname === path('/') : pathname.startsWith(path(p)));

  return (
    <nav className="mobile-nav" aria-label="Quick links">
      <Link href="/" aria-current={is('/') ? 'page' : undefined}>
        <HomeIcon />
        <span>Shop</span>
      </Link>
      <Link href="/wishlist" aria-current={is('/wishlist') ? 'page' : undefined}>
        <span className="icon-count">
          <HeartIcon size={20} />
          {ready && wishlist.length > 0 && <span className="dot-count">{wishlist.length}</span>}
        </span>
        <span>Wishlist</span>
      </Link>
      <button type="button" onClick={openCart} aria-label={`Open cart, ${cartCount} items`}>
        <span className="icon-count">
          <BagIcon size={20} />
          {ready && cartCount > 0 && <span className="dot-count">{cartCount}</span>}
        </span>
        <span>Cart</span>
      </button>
      {partner ? (
        <Link href="/track" aria-current={is('/track') ? 'page' : undefined}>
          <TruckIcon />
          <span>Track</span>
        </Link>
      ) : (
        <Link href={accountHref} aria-current={is('/account') || is('/login') ? 'page' : undefined}>
          <UserIcon size={20} />
          <span>{customer ? 'Account' : 'Log in'}</span>
        </Link>
      )}
    </nav>
  );
}
