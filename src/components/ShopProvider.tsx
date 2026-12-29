'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, ApiError, getToken, setToken, TOKEN_KEY, type Customer, type ShopProduct } from '@/lib/api';
import { clearSnapshot, mergeBags, readSnapshot, sameAsSnapshot, snapshotOf, writeSnapshot, type Bag, type CartLine } from '@/lib/bag';
import { storeKey } from '@/lib/store';
import { CartDrawer } from './CartDrawer';
import Link, { useStore } from './Store';

export type { CartLine };

export const MAX_QTY = 20;
const MAX_RECENT = 12;
const SAVE_DELAY = 400;
const LOGOUT_WAIT = 4000;
const REFRESH_EVERY = 30000;

type Toast = { id: number; text: string; href?: string; linkText?: string };

type ShopState = {
  ready: boolean;
  cart: CartLine[];
  cartCount: number;
  /** Opens the cart drawer unless open is false. */
  addToCart: (p: ShopProduct, qty?: number, open?: boolean) => void;
  setQty: (productId: string, qty: number) => void;
  removeFromCart: (productId: string) => void;
  replaceCart: (lines: CartLine[]) => void;
  clearCart: () => void;

  cartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;

  wishlist: string[];
  isWished: (productId: string) => boolean;
  toggleWish: (productId: string, name?: string) => void;

  recent: string[];
  markViewed: (productId: string) => void;

  customer: Customer | null;
  authChecked: boolean;
  signIn: (token: string, customer: Customer) => void;
  updateCustomer: (customer: Customer) => void;
  /** Saves the bag to the account, then empties it from this browser. */
  signOut: () => Promise<void>;

  toast: (text: string, href?: string, linkText?: string) => void;
};

const ShopContext = createContext<ShopState | null>(null);

export function useShop(): ShopState {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error('useShop must be used inside <ShopProvider>');
  return ctx;
}

function readIds(key: string): string[] {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(key) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function readCart(key: string): CartLine[] {
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? (JSON.parse(raw) as CartLine[]) : [];
    return Array.isArray(parsed) ? parsed.filter((l) => l && l.product_id && l.qty > 0) : [];
  } catch {
    return [];
  }
}

export function ShopProvider({ children }: { children: React.ReactNode }) {
  // The frame remounts this provider for each shop, so these keys never change while it lives.
  const { slug } = useStore();
  const CART_KEY = storeKey('rs_cart', slug);
  const WISH_KEY = storeKey('rs_wishlist', slug);
  const RECENT_KEY = storeKey('rs_recent', slug);
  const [ready, setReady] = useState(false);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [toastState, setToastState] = useState<Toast | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // The account's bag belongs to the main shop; entrepreneur shops keep theirs in the browser.
  const syncs = slug === '';
  const bagRef = useRef<Bag>({ cart, wishlist });
  bagRef.current = { cart, wishlist };
  const customerId = customer?.id ?? '';
  const customerRef = useRef(customerId);
  customerRef.current = customerId;
  const queue = useRef<Promise<void>>(Promise.resolve());
  const lastSync = useRef(0);

  /** Brings the browser and the account in step. Runs one at a time; rejects when it could not. */
  const syncBag = useCallback((onlyIfChanged: boolean): Promise<void> => {
    const run = async () => {
      const owner = customerRef.current;
      if (!owner || !getToken()) return;
      if (onlyIfChanged && sameAsSnapshot(bagRef.current, readSnapshot(owner))) return;
      const account = await api<Bag>('/shop/me/bag');
      // Logged out or changed account while waiting.
      if (customerRef.current !== owner || !getToken()) return;
      const merged = mergeBags(bagRef.current, readSnapshot(owner), account);
      const snap = snapshotOf(merged);
      setCart(merged.cart);
      setWishlist(merged.wishlist);
      if (!sameAsSnapshot(account, snap)) {
        await api('/shop/me/bag', {
          method: 'PUT',
          body: { cart: merged.cart.map((l) => ({ product_id: l.product_id, qty: l.qty })), wishlist: merged.wishlist },
        });
      }
      if (customerRef.current !== owner) return;
      writeSnapshot(owner, snap);
      lastSync.current = Date.now();
    };
    const next = queue.current.then(run);
    queue.current = next.catch(() => undefined);
    return next;
  }, []);

  // After logging in (or opening the site logged in), fetch the account's bag.
  useEffect(() => {
    if (syncs && ready && customerId) syncBag(false).catch(() => undefined);
  }, [syncs, ready, customerId, syncBag]);

  // Save changes shortly after they are made.
  useEffect(() => {
    if (!syncs || !ready || !customerId) return;
    const t = setTimeout(() => syncBag(true).catch(() => undefined), SAVE_DELAY);
    return () => clearTimeout(t);
  }, [syncs, ready, customerId, cart, wishlist, syncBag]);

  // Coming back to the tab picks up changes made on another device.
  useEffect(() => {
    if (!syncs || !customerId) return;
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastSync.current > REFRESH_EVERY) syncBag(false).catch(() => undefined);
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [syncs, customerId, syncBag]);

  // Load the saved cart and check the saved session once, in the browser.
  useEffect(() => {
    setCart(readCart(CART_KEY));
    setWishlist(readIds(WISH_KEY));
    setRecent(readIds(RECENT_KEY));
    setReady(true);
    if (!getToken()) {
      setAuthChecked(true);
      return;
    }
    api<Customer>('/shop/me')
      .then(setCustomer)
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) setToken(null);
      })
      .finally(() => setAuthChecked(true));
  }, [CART_KEY, WISH_KEY, RECENT_KEY]);

  // Keep other tabs in step with this one.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === CART_KEY) setCart(readCart(CART_KEY));
      if (e.key === WISH_KEY) setWishlist(readIds(WISH_KEY));
      if (e.key === TOKEN_KEY) {
        if (!e.newValue) setCustomer(null);
        else api<Customer>('/shop/me').then(setCustomer).catch(() => undefined);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [CART_KEY, WISH_KEY]);

  useEffect(() => {
    if (ready) window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart, ready, CART_KEY]);

  useEffect(() => {
    if (ready) window.localStorage.setItem(WISH_KEY, JSON.stringify(wishlist));
  }, [wishlist, ready, WISH_KEY]);

  useEffect(() => {
    if (ready) window.localStorage.setItem(RECENT_KEY, JSON.stringify(recent));
  }, [recent, ready, RECENT_KEY]);

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  const toast = useCallback((text: string, href?: string, linkText?: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToastState({ id: Date.now(), text, href, linkText });
    toastTimer.current = setTimeout(() => setToastState(null), 3200);
  }, []);

  const addToCart = useCallback(
    (p: ShopProduct, qty = 1, open = true) => {
      setCart((prev) => {
        const existing = prev.find((l) => l.product_id === p.id);
        if (existing) {
          return prev.map((l) => (l.product_id === p.id ? { ...l, qty: Math.min(MAX_QTY, l.qty + qty), price: p.price, name: p.name } : l));
        }
        return [...prev, { product_id: p.id, sku: p.sku, name: p.name, price: p.price, image: p.images[0] ?? null, qty: Math.min(MAX_QTY, qty) }];
      });
      if (open) setCartOpen(true);
    },
    []
  );

  const toggleWish = useCallback(
    (productId: string, name?: string) => {
      const had = wishlist.includes(productId);
      setWishlist((prev) => (had ? prev.filter((id) => id !== productId) : [productId, ...prev.filter((id) => id !== productId)]));
      if (had) toast('Removed from your wishlist');
      else toast(`${name ? `${name} saved` : 'Saved'} to your wishlist`, '/wishlist', 'View');
    },
    [wishlist, toast]
  );

  const openCart = useCallback(() => setCartOpen(true), []);
  const closeCart = useCallback(() => setCartOpen(false), []);

  const markViewed = useCallback((productId: string) => {
    setRecent((prev) => [productId, ...prev.filter((id) => id !== productId)].slice(0, MAX_RECENT));
  }, []);

  const setQty = useCallback((productId: string, qty: number) => {
    setCart((prev) => prev.map((l) => (l.product_id === productId ? { ...l, qty: Math.max(1, Math.min(MAX_QTY, qty)) } : l)));
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((l) => l.product_id !== productId));
  }, []);

  const signIn = useCallback((token: string, c: Customer) => {
    setToken(token);
    setCustomer(c);
  }, []);

  const signOut = useCallback(async () => {
    let saved = false;
    if (syncs) {
      const tooLong = new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), LOGOUT_WAIT));
      saved = await Promise.race([syncBag(true), tooLong]).then(
        () => true,
        () => false
      );
    }
    customerRef.current = '';
    setToken(null);
    setCustomer(null);
    // The bag is safe in the account, so the next person on this device starts empty. If it
    // could not be saved it stays here and joins the account at the next login.
    if (saved) {
      clearSnapshot();
      setCart([]);
      setWishlist([]);
      setRecent([]);
    }
  }, [syncs, syncBag]);

  const value = useMemo<ShopState>(
    () => ({
      ready,
      cart,
      cartCount: cart.reduce((n, l) => n + l.qty, 0),
      addToCart,
      setQty,
      removeFromCart,
      replaceCart: (lines) => setCart(lines),
      clearCart: () => setCart([]),
      cartOpen,
      openCart,
      closeCart,
      wishlist,
      isWished: (id) => wishlist.includes(id),
      toggleWish,
      recent,
      markViewed,
      customer,
      authChecked,
      signIn,
      updateCustomer: setCustomer,
      signOut,
      toast,
    }),
    [ready, cart, cartOpen, openCart, closeCart, wishlist, recent, addToCart, setQty, removeFromCart, toggleWish, markViewed, customer, authChecked, signIn, signOut, toast]
  );

  return (
    <ShopContext.Provider value={value}>
      {children}
      <CartDrawer />
      {toastState && (
        <div className="toast" role="status" key={toastState.id}>
          <span>{toastState.text}</span>
          {toastState.href && (
            <Link href={toastState.href} onClick={() => setToastState(null)}>
              {toastState.linkText}
            </Link>
          )}
        </div>
      )}
    </ShopContext.Provider>
  );
}
