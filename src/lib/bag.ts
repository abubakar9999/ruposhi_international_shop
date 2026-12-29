// Keeps one cart and wishlist per customer account across logout, tabs and devices.
// The browser remembers what it last had in common with the account (the snapshot), so a
// product removed on one side is told apart from a product added on the other.

export type CartLine = {
  product_id: string;
  sku: string;
  name: string;
  price: number;
  image: string | null;
  qty: number;
};

export type Bag = { cart: CartLine[]; wishlist: string[] };

/** What this browser and the account last agreed on: quantity per product, and saved products. */
export type BagSnapshot = { cart: Record<string, number>; wishlist: string[] };

const SNAPSHOT_KEY = 'rs_bag';

export function snapshotOf(bag: Bag): BagSnapshot {
  return { cart: Object.fromEntries(bag.cart.map((l) => [l.product_id, l.qty])), wishlist: [...bag.wishlist] };
}

export function sameAsSnapshot(bag: Bag, snap: BagSnapshot | null): boolean {
  if (!snap) return false;
  return (
    bag.cart.length === Object.keys(snap.cart).length &&
    bag.cart.every((l) => snap.cart[l.product_id] === l.qty) &&
    bag.wishlist.length === snap.wishlist.length &&
    bag.wishlist.every((id, i) => snap.wishlist[i] === id)
  );
}

/** The snapshot for this customer, or null when this browser has not been in step with them yet. */
export function readSnapshot(customerId: string): BagSnapshot | null {
  try {
    const saved = JSON.parse(window.localStorage.getItem(SNAPSHOT_KEY) ?? 'null');
    return saved?.owner === customerId && saved.snap?.cart && Array.isArray(saved.snap.wishlist) ? saved.snap : null;
  } catch {
    return null;
  }
}

export function writeSnapshot(customerId: string, snap: BagSnapshot) {
  window.localStorage.setItem(SNAPSHOT_KEY, JSON.stringify({ owner: customerId, snap }));
}

export function clearSnapshot() {
  window.localStorage.removeItem(SNAPSHOT_KEY);
}

/**
 * Joins this browser's bag with the account's.
 * - Unchanged here since the snapshot: the account wins (it may have changed on another phone).
 * - Changed here: this browser wins, including removals.
 * - In both without a snapshot (a guest who logs in): the larger quantity, never the sum,
 *   so repeating the merge cannot inflate the cart.
 */
export function mergeBags(local: Bag, base: BagSnapshot | null, account: Bag): Bag {
  const localLines = new Map(local.cart.map((l) => [l.product_id, l]));
  const accountLines = new Map(account.cart.map((l) => [l.product_id, l]));
  const cart: CartLine[] = [];
  for (const id of new Set([...accountLines.keys(), ...localLines.keys()])) {
    const here = localLines.get(id);
    const there = accountLines.get(id);
    const before = base?.cart[id] ?? 0;
    const hereQty = here?.qty ?? 0;
    const thereQty = there?.qty ?? 0;
    const qty = hereQty === before ? thereQty : before === 0 ? Math.max(hereQty, thereQty) : hereQty;
    // The account's copy carries today's name and price.
    const line = there ?? here;
    if (line && qty > 0) cart.push({ ...line, qty });
  }

  const was = new Set(base?.wishlist);
  const here = new Set(local.wishlist);
  const there = new Set(account.wishlist);
  const keep = (id: string) => (here.has(id) === was.has(id) ? there.has(id) : here.has(id));
  const wishlist = [...new Set([...local.wishlist.filter((id) => !there.has(id)), ...account.wishlist])].filter(keep);
  return { cart, wishlist };
}
