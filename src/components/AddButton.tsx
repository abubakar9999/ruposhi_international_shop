'use client';

import type { ShopProduct } from '@/lib/api';
import { splitName } from '@/lib/format';
import { MAX_QTY, useShop } from './ShopProvider';

/** Adds a product, then becomes a − 2 + control so the amount can be changed in place. */
export function AddButton({ product }: { product: ShopProduct }) {
  const { cart, ready, addToCart, setQty, removeFromCart, toast } = useShop();
  const { title } = splitName(product.name);
  const qty = ready ? (cart.find((l) => l.product_id === product.id)?.qty ?? 0) : 0;

  if (!product.in_stock && qty === 0) {
    return <p className="sold-out">Out of stock</p>;
  }
  if (qty === 0) {
    return (
      <button
        type="button"
        className="btn btn-primary btn-block"
        aria-label={`Add ${title} to cart`}
        onClick={() => {
          addToCart(product, 1, false);
          toast('Added to your cart', '/cart', 'View cart');
        }}
      >
        Add to cart
      </button>
    );
  }
  const max = product.low_stock_left > 0 ? Math.min(MAX_QTY, product.low_stock_left) : MAX_QTY;
  return (
    <div className="stepper stepper-fill" role="group" aria-label={`${title} in your cart`}>
      <button
        type="button"
        aria-label={qty === 1 ? `Remove ${title} from cart` : `One less ${title}`}
        onClick={() => (qty === 1 ? removeFromCart(product.id) : setQty(product.id, qty - 1))}
      >
        −
      </button>
      <span aria-live="polite">{qty} in cart</span>
      <button type="button" aria-label={`One more ${title}`} disabled={qty >= max || !product.in_stock} onClick={() => setQty(product.id, qty + 1)}>
        +
      </button>
    </div>
  );
}
