// Entrepreneur shops live at /s/<slug>. Pages, cart and prices below that path belong to
// that shop; everything else is the main shop.

export type StorePartner = {
  slug: string;
  shop_name: string;
  tagline: string;
  about: string;
  theme: string;
  whatsapp: string;
  facebook_url: string;
  logo: string;
  banner: string;
};

/** The entrepreneur shop the browser is on, or '' on the main shop. */
export function currentStore(): string {
  if (typeof window === 'undefined') return '';
  return /^\/s\/([a-z0-9-]+)/i.exec(window.location.pathname)?.[1].toLowerCase() ?? '';
}

/** Browser storage key, so every shop keeps its own cart and wishlist. */
export function storeKey(key: string, slug: string): string {
  return slug ? `${key}:${slug}` : key;
}

// Accounts are shared by all shops and stay at one address.
const SHARED = /^\/(login|account|partner|api)(\/|\?|#|$)/;

/** Turns a main-shop path into the same page inside an entrepreneur's shop. */
export function storePath(slug: string, href: string): string {
  if (!slug || !href.startsWith('/') || SHARED.test(href)) return href;
  const rest = /^\/($|[?#])/.test(href) ? href.slice(1) : href;
  return `/s/${slug}${rest}`;
}

const PER_STORE = /^\/shop\/(products|categories|checkout\/quote|orders)(\/|\?|$)/;

/** Adds the shop to API calls whose answer depends on it (its products, prices and orders). */
export function withStore(path: string, slug: string): string {
  if (!slug || !PER_STORE.test(path) || path.startsWith('/shop/orders/track')) return path;
  return `${path}${path.includes('?') ? '&' : '?'}partner=${encodeURIComponent(slug)}`;
}

type Theme = { label: string; accent: string; ink: string; soft: string; line: string; bg: string };

/** Shop colours an entrepreneur can choose. White text is readable on every accent. */
export const THEMES: Record<string, Theme> = {
  rose: { label: 'গোলাপি', accent: '#c2185b', ink: '#9a1249', soft: '#fde8f0', line: '#f5c3d6', bg: '#fff7f9' },
  plum: { label: 'বেগুনি', accent: '#7b2d8e', ink: '#5d1f6d', soft: '#f5e8f8', line: '#dfc0e6', bg: '#fcf8fd' },
  berry: { label: 'লাল', accent: '#b3261e', ink: '#8c1b15', soft: '#fdeae8', line: '#f3c6c2', bg: '#fff9f8' },
  teal: { label: 'টিল', accent: '#0f766e', ink: '#0b5751', soft: '#e0f3f1', line: '#b4dcd8', bg: '#f6fbfa' },
  forest: { label: 'সবুজ', accent: '#2f6b3c', ink: '#22502c', soft: '#e6f2e8', line: '#bfdcc5', bg: '#f8fbf8' },
  navy: { label: 'নীল', accent: '#1f4b99', ink: '#163773', soft: '#e6edf8', line: '#bfd0ec', bg: '#f7f9fd' },
  coffee: { label: 'কফি', accent: '#7a4a2b', ink: '#5c361e', soft: '#f6ebe3', line: '#e2cbbb', bg: '#fdfaf7' },
  black: { label: 'কালো', accent: '#2b2b2f', ink: '#111113', soft: '#ececef', line: '#cfcfd6', bg: '#fafafa' },
};

export function themeVars(theme: string): Record<string, string> {
  const t = THEMES[theme] ?? THEMES.rose;
  return { '--accent': t.accent, '--accent-ink': t.ink, '--accent-soft': t.soft, '--accent-line': t.line, '--bg': t.bg, '--chip': t.soft, '--orange-ink': t.ink, '--rose-gold': t.ink };
}
