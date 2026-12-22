'use client';

import { displayName } from '@/lib/format';
import { HeartIcon } from './Icons';
import { useShop } from './ShopProvider';

/** Heart toggle that saves a product to the wishlist (kept in this browser, no account needed). */
export function WishButton({ productId, name, className = 'wish-btn' }: { productId: string; name: string; className?: string }) {
  const { isWished, toggleWish, ready } = useShop();
  const on = ready && isWished(productId);
  const label = displayName(name);
  return (
    <button
      type="button"
      className={className}
      aria-pressed={on}
      aria-label={on ? `Remove ${label} from wishlist` : `Save ${label} to wishlist`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleWish(productId, label);
      }}
    >
      <HeartIcon filled={on} />
    </button>
  );
}
