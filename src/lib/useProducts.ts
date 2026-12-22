'use client';

import { useEffect, useState } from 'react';
import { api, type ShopProduct } from './api';

// One shared copy of the public catalog in the browser, loaded the first time something needs it
// (search suggestions, wishlist, recently viewed). Refreshed after five minutes.
const TTL_MS = 5 * 60 * 1000;
let cache: { at: number; list: ShopProduct[] } | null = null;
let pending: Promise<ShopProduct[]> | null = null;

function fresh(): ShopProduct[] | null {
  return cache && Date.now() - cache.at < TTL_MS ? cache.list : null;
}

export function loadProducts(): Promise<ShopProduct[]> {
  const hit = fresh();
  if (hit) return Promise.resolve(hit);
  if (!pending) {
    pending = api<ShopProduct[]>('/shop/products', { auth: false })
      .then((list) => {
        cache = { at: Date.now(), list };
        return list;
      })
      .finally(() => {
        pending = null;
      });
  }
  return pending;
}

/** The catalog, or null while it loads. Pass enabled=false to wait (e.g. until the search box is focused). */
export function useProducts(enabled = true): ShopProduct[] | null {
  const [list, setList] = useState<ShopProduct[] | null>(() => fresh());
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    loadProducts()
      .then((p) => live && setList(p))
      .catch(() => live && setList([]));
    return () => {
      live = false;
    };
  }, [enabled]);
  return list;
}
