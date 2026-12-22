'use client';

import Link from 'next/link';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, ApiError, getToken, setToken, type Customer, type ShopProduct } from '@/lib/api';
import { CartDrawer } from './CartDrawer';

export type CartLine = {
  product_id: string;
  sku: string;
  name: string;
  price: number;
  image: string | null;
  qty: number;
};

export const MAX_QTY = 20;
const CART_KEY = 'rs_cart';
const WISH_KEY = 'rs_wishlist';
const RECENT_KEY = 'rs_recent';
const MAX_RECENT = 12;

type Toast = { id: number; text: string; href?: string; linkText?: string };

type ShopState = {
  ready: boolean;
  cart: CartLine[];
  cartCount: number;
  addToCart: (p: ShopProduct, qty?: number) => void;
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
  signOut: () => void;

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

function readCart(): CartLine[] {
  try {
    const raw = window.localStorage.getItem(CART_KEY);
    const parsed = raw ? (JSON.parse(raw) as CartLine[]) : [];
    return Array.isArray(parsed) ? parsed.filter((l) => l && l.product_id && l.qty > 0) : [];
  } catch {
    return [];
  }
}

export function ShopProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [toastState, setToastState] = useState<Toast | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load the saved cart and check the saved session once, in the browser.
  useEffect(() => {
    setCart(readCart());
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
  }, []);

  // Keep other tabs in step with this one.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === CART_KEY) setCart(readCart());
      if (e.key === WISH_KEY) setWishlist(readIds(WISH_KEY));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    if (ready) window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart, ready]);

  useEffect(() => {
    if (ready) window.localStorage.setItem(WISH_KEY, JSON.stringify(wishlist));
  }, [wishlist, ready]);

  useEffect(() => {
    if (ready) window.localStorage.setItem(RECENT_KEY, JSON.stringify(recent));
  }, [recent, ready]);

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  const toast = useCallback((text: string, href?: string, linkText?: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToastState({ id: Date.now(), text, href, linkText });
    toastTimer.current = setTimeout(() => setToastState(null), 3200);
  }, []);

  const addToCart = useCallback(
    (p: ShopProduct, qty = 1) => {
      setCart((prev) => {
        const existing = prev.find((l) => l.product_id === p.id);
        if (existing) {
          return prev.map((l) => (l.product_id === p.id ? { ...l, qty: Math.min(MAX_QTY, l.qty + qty), price: p.price, name: p.name } : l));
        }
        return [...prev, { product_id: p.id, sku: p.sku, name: p.name, price: p.price, image: p.images[0] ?? null, qty: Math.min(MAX_QTY, qty) }];
      });
      setCartOpen(true);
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

  const signOut = useCallback(() => {
    setToken(null);
    setCustomer(null);
  }, []);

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
