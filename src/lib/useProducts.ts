'use client';

import { useEffect, useState } from 'react';
import { api, type ShopProduct } from './api';
import { currentStore } from './store';

// One shared copy of the public catalog in the browser, loaded the first time something needs it
// (search suggestions, wishlist, recently viewed). Refreshed after five minutes.
const TTL_MS = 5 * 60 * 1000;
// Kept per shop, because each entrepreneur has their own products and prices.
const cache = new Map<string, { at: number; list: ShopProduct[] }>();
const pending = new Map<string, Promise<ShopProduct[]>>();

function fresh(): ShopProduct[] | null {
  const hit = cache.get(currentStore());
  return hit && Date.now() - hit.at < TTL_MS ? hit.list : null;
}

export function loadProducts(): Promise<ShopProduct[]> {
  const hit = fresh();
  if (hit) return Promise.resolve(hit);
  const store = currentStore();
  const running = pending.get(store);
  if (running) return running;
  const load = api<ShopProduct[]>('/shop/products', { auth: false })
    .then((list) => {
      cache.set(store, { at: Date.now(), list });
      return list;
    })
    .finally(() => pending.delete(store));
  pending.set(store, load);
  return load;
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
