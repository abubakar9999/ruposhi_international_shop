// Types and fetch helpers for the shop endpoints of the Go API (/api/v1/shop/*).
// In the browser every call goes to this site's own /api/v1 proxy (see app/api/v1),
// so the API address is configured once, on the server, at runtime.

import { currentStore, withStore } from './store';

export type ShopProduct = {
  id: string;
  sku: string;
  name: string;
  name_bn: string;
  description: string;
  description_bn: string;
  category: string;
  brand: string;
  pack_size: string;
  skin_types: string[];
  price: number;
  compare_at_price: number;
  in_stock: boolean;
  low_stock_left: number;
  images: string[];
};

export type Category = { name: string; count: number };

export type PaymentMethod = { id: string; name: string; enabled: boolean };

export type ShopConfig = {
  currency_symbol: string;
  delivery_dhaka: number;
  delivery_outside: number;
  free_delivery_above: number;
  payment_methods: PaymentMethod[];
  /** False when the server has no SMS service, so codes cannot be sent. */
  sms_login: boolean;
  /** Public Firebase web config, or null when email and Google login are off. */
  firebase: FirebaseConfig | null;
};

export type FirebaseConfig = { apiKey: string; authDomain: string; projectId: string; appId: string };

export type Area = 'dhaka' | 'outside';

export type OrderStatus = 'placed' | 'confirmed' | 'packed' | 'shipped' | 'delivered' | 'cancelled' | 'returned';

export type ShopOrderItem = {
  product_id: string;
  sku: string;
  product_name: string;
  qty: number;
  unit_price: number;
  line_total: number;
};

export type ShopOrder = {
  id: string;
  order_number: string;
  customer_name: string;
  phone: string;
  email: string;
  area: Area;
  address_line: string;
  note: string;
  payment_method: string;
  payment_status: string;
  status: OrderStatus;
  subtotal: number;
  delivery_charge: number;
  total: number;
  items: ShopOrderItem[];
  created_at: string;
  updated_at: string;
};

export type Quote = {
  items: ShopOrderItem[];
  subtotal: number;
  delivery_charge: number;
  total: number;
};

export type Customer = {
  id: string;
  /** Empty for customers who log in with email or Google. */
  phone: string;
  full_name: string;
  email: string;
  /** True for email and Google accounts; their email cannot be edited here. */
  email_verified: boolean;
  skin_type: string;
  created_at: string;
};

export type Address = {
  id: string;
  label: string;
  recipient: string;
  phone: string;
  area: Area;
  address_line: string;
  is_default: boolean;
};

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** Server-side base URL of the Go API, read at request time. */
export function serverApiBase(): string {
  const raw = (process.env.API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080/api/v1').trim();
  const clean = raw.replace(/\/+$/, '');
  return clean.endsWith('/api/v1') ? clean : `${clean}/api/v1`;
}

export const TOKEN_KEY = 'rs_token';

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (token) window.localStorage.setItem(TOKEN_KEY, token);
  else window.localStorage.removeItem(TOKEN_KEY);
}

/** Browser fetch to the shop API through this site's proxy. */
export async function api<T>(path: string, init: { method?: string; body?: unknown; auth?: boolean } = {}): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = init.auth === false ? null : getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let res: Response;
  try {
    res = await fetch(`/api/v1${withStore(path, currentStore())}`, {
      method: init.method ?? 'GET',
      headers,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      cache: 'no-store',
    });
  } catch {
    throw new ApiError(0, 'We could not reach the shop. Check your internet connection and try again.');
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = typeof data?.error === 'string' ? capitalize(data.error) : 'Something went wrong. Please try again.';
    throw new ApiError(res.status, message);
  }
  return data as T;
}

/** Sends one image to the shop API and returns its address. */
export async function uploadImage(path: string, file: Blob, name: string): Promise<{ url: string }> {
  const form = new FormData();
  form.append('file', file, name);
  let res: Response;
  try {
    res = await fetch(`/api/v1${path}`, { method: 'POST', headers: { Authorization: `Bearer ${getToken() ?? ''}` }, body: form });
  } catch {
    throw new ApiError(0, 'We could not reach the shop. Check your internet connection and try again.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, typeof data?.error === 'string' ? capitalize(data.error) : 'The upload failed. Please try again.');
  return data as { url: string };
}

/** Server-component fetch straight to the Go API. Returns null when the API is unreachable. */
export async function serverGet<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${serverApiBase()}${path}`, { cache: 'no-store' });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Image paths from the API are relative to its origin; the proxy serves them on this site. */
export function imageSrc(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return path.startsWith('/api/v1/') ? path : `/api/v1${path.startsWith('/') ? '' : '/'}${path}`;
}
