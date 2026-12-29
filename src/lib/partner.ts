import type { Area, OrderStatus, ShopProduct } from './api';

// Types and Bangla texts for the entrepreneur panel (/partner).

export type Partner = {
  id: string;
  slug: string;
  shop_name: string;
  tagline: string;
  about: string;
  phone: string;
  whatsapp: string;
  facebook_url: string;
  address: string;
  theme: string;
  payout_method: string;
  payout_account: string;
  status: 'pending' | 'approved' | 'rejected' | 'suspended';
  status_note: string;
  commission_percent: number;
};

export type Balance = {
  available: number;
  on_hold: number;
  in_progress: number;
  paid: number;
  orders: number;
  new_orders: number;
  delivered: number;
  failed: number;
  sales: number;
};

export type PayoutInfo = { cycle: 'weekly' | 'monthly'; minimum: number; hold_days: number; due: boolean; next_date: string | null };

export type MyShop = { partner: Partner; logo: string; banner: string; balance: Balance; payout: PayoutInfo };

export type Offer = { product: ShopProduct; base_price: number; max_price: number; sell_price: number; selected: boolean; live: boolean };

export type PartnerOrder = {
  order_number: string;
  customer_name: string;
  phone: string;
  area: Area;
  status: OrderStatus;
  subtotal: number;
  earning: number;
  items: { product_name: string; qty: number; unit_price: number; earning: number }[];
  created_at: string;
};

export type Payout = { id: string; amount: number; method: string; account: string; reference: string; created_at: string };

export const PAYOUT_METHODS: Record<string, string> = { bkash: 'বিকাশ', nagad: 'নগদ', rocket: 'রকেট', bank: 'ব্যাংক' };

export const STATUS_BN: Record<OrderStatus, string> = {
  placed: 'নতুন',
  confirmed: 'কনফার্ম',
  packed: 'প্যাক করা',
  shipped: 'কুরিয়ারে',
  delivered: 'ডেলিভারি হয়েছে',
  cancelled: 'বাতিল',
  returned: 'ফেরত',
};

/** Profit on one unit, the same sum the server records with each order. */
export function unitProfit(sell: number, base: number, commissionPercent: number): number {
  return Math.round((sell - base + (sell * commissionPercent) / 100) * 100) / 100;
}

const ERRORS: [string, string][] = [
  ['needs 3 to 30', 'দোকানের লিংকে ৩ থেকে ৩০টি ইংরেজি অক্ষর, সংখ্যা বা ড্যাশ (-) দিন।'],
  ['is reserved', 'এই লিংকটি ব্যবহার করা যাবে না। অন্য একটি দিন।'],
  ['already taken', 'এই লিংকটি অন্য কেউ নিয়েছে। অন্য একটি দিন।'],
  ['shop name needs', 'দোকানের নাম ২ থেকে ৬০ অক্ষরের মধ্যে দিন।'],
  ['ruposhi name', 'দোকানের নামে “রূপসী / Ruposhi” ব্যবহার করা যাবে না।'],
  ['whatsapp number', 'WhatsApp নম্বর ১১ সংখ্যার হতে হবে এবং 01 দিয়ে শুরু হবে।'],
  ['11-digit mobile number starting with 01', 'সঠিক মোবাইল নম্বর দিন (১১ সংখ্যা, 01 দিয়ে শুরু)।'],
  ['facebook link', 'Facebook লিংক https://facebook.com/ দিয়ে শুরু হতে হবে।'],
  ['account number for your payments', 'যে নম্বরে টাকা নেবেন সেটি দিন।'],
  ['price must stay between', 'দাম সর্বনিম্ন ও সর্বোচ্চ সীমার মধ্যে রাখতে হবে।'],
  ['not active', 'আপনার দোকান এখন চালু নেই। আমাদের সাথে যোগাযোগ করুন।'],
  ['already applied', 'আপনি আগেই আবেদন করেছেন।'],
  ['could not reach', 'ইন্টারনেট সংযোগ পাওয়া যাচ্ছে না। আবার চেষ্টা করুন।'],
];

/** The API answers in English; this panel is in Bangla. */
export function errorBn(err: unknown): string {
  const text = err instanceof Error ? err.message : '';
  return ERRORS.find(([part]) => text.toLowerCase().includes(part))?.[1] ?? (text || 'কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।');
}
