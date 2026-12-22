import type { Metadata, Viewport } from 'next';
import { Manrope, Playfair_Display } from 'next/font/google';
import Link from 'next/link';
import { BackToTop } from '@/components/BackToTop';
import { ChatButton } from '@/components/ChatButton';
import { Header } from '@/components/Header';
import { MobileNav } from '@/components/MobileNav';
import { ShopProvider } from '@/components/ShopProvider';
import './globals.css';

const sans = Manrope({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const display = Playfair_Display({ subsets: ['latin'], variable: '--font-display', display: 'swap', style: ['normal', 'italic'] });

export const metadata: Metadata = {
  title: { default: "Ruposhi International — Genuine TIA'M skincare", template: '%s · Ruposhi International' },
  description: "Official TIA'M skincare from Ruposhi International. Order without an account, pay cash on delivery, track your order.",
  applicationName: 'Ruposhi International',
};

export const viewport: Viewport = { themeColor: '#C2185B', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable}`}>
      <body>
        <ShopProvider>
          <a href="#main" className="sr-only">
            Skip to content
          </a>
          <Header />
          <main id="main" className="shell page">
            {children}
          </main>
          <footer className="site-footer site-footer-lux">
            <div className="shell footer-grid">
              <div className="footer-brand">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logo.png" alt="Ruposhi International" width={131} height={48} />
                <p>Official distributor of TIA&apos;M Korean skincare in Bangladesh. Genuine, batch- and expiry-tracked stock.</p>
              </div>
              <nav aria-label="Shop">
                <h2>Shop</h2>
                <Link href="/#products">All products</Link>
                <Link href="/wishlist">Wishlist</Link>
                <Link href="/cart">Cart</Link>
              </nav>
              <nav aria-label="Help">
                <h2>Help</h2>
                <Link href="/track">Track an order</Link>
                <Link href="/account">My account</Link>
                <Link href="/#faq-title">Questions &amp; answers</Link>
              </nav>
              <div>
                <h2>Delivery &amp; payment</h2>
                <p>Inside Dhaka 1–3 days</p>
                <p>Outside Dhaka 3–5 days</p>
                <p>Cash on delivery</p>
              </div>
            </div>
            <div className="shell footer-bottom">
              <span>© Ruposhi International</span>
              <a href="https://ruposhiinternational.com" rel="noopener">
                ruposhiinternational.com
              </a>
            </div>
          </footer>
          <MobileNav />
          <ChatButton />
          <BackToTop />
        </ShopProvider>
      </body>
    </html>
  );
}
