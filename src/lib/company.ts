import type { StorePartner } from './store';

/** Ruposhi International's own contact details, shown on the main shop. */
export const COMPANY = {
  name: 'Ruposhi International',
  address: [
    '2nd Floor, Shipon Traders, Ramrail Bus Stand',
    'House 17, Village/Road Magura',
    'Post Office Senda-3400',
    'Brahmanbaria Sadar, Brahmanbaria',
  ],
  mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Ramrail Bus Stand, Brahmanbaria Sadar, Brahmanbaria, Bangladesh')}`,
};

/** NEXT_PUBLIC_WHATSAPP_NUMBER replaces this number without a code change. */
const DEFAULT_WHATSAPP = '01901651950';

/** 01XXXXXXXXX for people to read. */
export function whatsappNumber(partner: StorePartner | null): string {
  if (partner) return partner.whatsapp;
  const digits = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '').replace(/\D/g, '');
  return (digits || DEFAULT_WHATSAPP).replace(/^88(?=01)/, '');
}

/** Opens a WhatsApp chat with this shop, or '' when an entrepreneur gave no number. */
export function whatsappLink(partner: StorePartner | null, message?: string): string {
  const number = whatsappNumber(partner);
  if (!number) return '';
  const hello = message ?? `Hi ${partner?.shop_name ?? COMPANY.name}, I have a question about a product.`;
  return `https://wa.me/88${number}?text=${encodeURIComponent(hello)}`;
}
