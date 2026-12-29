import type { OrderStatus } from './api';

/** sessionStorage key for the order just placed, so a guest sees it after checkout. */
export const LAST_ORDER_KEY = 'rs_last_order';

export function money(n: number, symbol = '৳'): string {
  const rounded = Math.round(n * 100) / 100;
  const text = Number.isInteger(rounded)
    ? rounded.toLocaleString('en-IN')
    : rounded.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${symbol}${text}`;
}

export function shortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Dhaka' });
}

/** Accepts 01XXXXXXXXX, +8801XXXXXXXXX, with spaces or dashes. Returns 01XXXXXXXXX or ''. */
export function normalizePhone(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('880')) digits = digits.slice(2);
  return /^01[3-9]\d{8}$/.test(digits) ? digits : '';
}

export const STATUS_STEPS: { id: OrderStatus; label: string; sub: string }[] = [
  { id: 'placed', label: 'Order placed', sub: 'We have received your order' },
  { id: 'confirmed', label: 'Confirmed', sub: 'We call you to confirm the order' },
  { id: 'packed', label: 'Packed', sub: 'Packed from in-date stock' },
  { id: 'shipped', label: 'Shipped', sub: 'Handed to the courier' },
  { id: 'delivered', label: 'Delivered', sub: 'Enjoy your skincare' },
];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  placed: 'Placed',
  confirmed: 'Confirmed',
  packed: 'Packed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  returned: 'Returned',
};

export const PAYMENT_LABEL: Record<string, string> = {
  cod: 'Cash on delivery',
  bkash: 'bKash',
  sslcommerz: 'Card, Nagad or Rocket',
};

export const SKIN_TYPES = ['Oily', 'Dry', 'Combination', 'Sensitive', 'Normal'];

/** A soft, stable tint per product for the drawn placeholder when it has no photo. */
export function productTint(key: string): string {
  const tints = ['#FBE1EA', '#F8E6DC', '#EFE0F3', '#FCE8EF', '#F5DDE3', '#F9EBE3', '#EADFF0', '#FDEEF3', '#F3E1E8', '#FAE6E0'];
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return tints[h % tints.length];
}

/** Product names in the catalog start with the brand; the shop shows the brand separately. */
export function displayName(name: string): string {
  return name.replace(/^TIA'?M\s+/i, '');
}

/** "Pore Cream 50ml (5% Niacinamide)" → title "Pore Cream 50ml", detail "5% Niacinamide". */
export function splitName(name: string): { title: string; detail: string } {
  const m = /^(.+?)\s*\(([^()]+)\)\s*$/.exec(displayName(name));
  return m ? { title: m[1], detail: m[2] } : { title: displayName(name), detail: '' };
}

/** Typical delivery time by area, in days after the order is placed. */
export const DELIVERY_DAYS: Record<'dhaka' | 'outside', [number, number]> = {
  dhaka: [1, 3],
  outside: [3, 5],
};

export function deliveryDaysLabel(area: 'dhaka' | 'outside'): string {
  const [a, b] = DELIVERY_DAYS[area];
  return `${a}–${b} days`;
}

/** Expected arrival window, e.g. "Thu 19 – Sat 21 Dec", counted from the order date (today by default). */
export function deliveryWindow(area: 'dhaka' | 'outside', from: Date | string = new Date()): string {
  const start = new Date(from);
  const [a, b] = DELIVERY_DAYS[area];
  const d1 = new Date(start.getTime() + a * 86400000);
  const d2 = new Date(start.getTime() + b * 86400000);
  const day = (d: Date) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' });
  const month = (d: Date) => d.toLocaleDateString('en-GB', { month: 'short' });
  return d1.getMonth() === d2.getMonth() ? `${day(d1)} – ${day(d2)} ${month(d2)}` : `${day(d1)} ${month(d1)} – ${day(d2)} ${month(d2)}`;
}
