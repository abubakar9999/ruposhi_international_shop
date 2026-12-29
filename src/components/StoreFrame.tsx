import Link from '@/components/Store';
import { StoreProvider } from '@/components/Store';
import { imageSrc } from '@/lib/api';
import { COMPANY, whatsappLink, whatsappNumber } from '@/lib/company';
import { themeVars, type StorePartner } from '@/lib/store';
import { BackToTop } from './BackToTop';
import { ChatButton } from './ChatButton';
import { Header } from './Header';
import { MobileNav } from './MobileNav';
import { ShopProvider } from './ShopProvider';

/** Header, footer, cart and colours around every page, for the main shop or one entrepreneur's. */
export function StoreFrame({ partner, children }: { partner: StorePartner | null; children: React.ReactNode }) {
  return (
    <div className={partner ? 'store-theme partner-shop' : 'store-theme'} style={partner ? themeVars(partner.theme) : undefined}>
      <StoreProvider partner={partner}>
        <ShopProvider key={partner?.slug ?? ''}>
          <a href="#main" className="sr-only">
            Skip to content
          </a>
          <Header />
          <main id="main" className="shell page">
            {children}
          </main>
          {partner ? <PartnerFooter partner={partner} /> : <MainFooter />}
          <MobileNav />
          <ChatButton />
          <BackToTop />
        </ShopProvider>
      </StoreProvider>
    </div>
  );
}

function DeliveryInfo() {
  return (
    <div>
      <h2>Delivery &amp; payment</h2>
      <p>Inside Dhaka 1–3 days</p>
      <p>Outside Dhaka 3–5 days</p>
      <p>Cash on delivery</p>
    </div>
  );
}

function PartnerFooter({ partner }: { partner: StorePartner }) {
  return (
    <footer className="site-footer site-footer-lux">
      <div className="shell footer-grid">
        <div className="footer-brand">
          {partner.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageSrc(partner.logo)} alt="" className="partner-logo" />
          ) : null}
          <strong style={{ color: '#fff', fontSize: 18 }}>{partner.shop_name}</strong>
          {partner.tagline && <p>{partner.tagline}</p>}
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
          <Link href="/#faq-title">Questions &amp; answers</Link>
          {partner.facebook_url && (
            <a href={partner.facebook_url} target="_blank" rel="noopener noreferrer nofollow">
              Facebook page
            </a>
          )}
        </nav>
        <DeliveryInfo />
      </div>
      <div className="shell footer-bottom">
        <span>
          {partner.shop_name} is an independent seller. Products and delivery by Ruposhi International.
        </span>
      </div>
    </footer>
  );
}

function MainFooter() {
  return (
    <footer className="site-footer site-footer-lux">
      <div className="shell footer-grid">
        <div className="footer-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Ruposhi International" width={131} height={48} />
          <p>Official distributor of TIA&apos;M Korean skincare in Bangladesh.</p>
          <address>
            {COMPANY.address.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </address>
          <a href={whatsappLink(null)} target="_blank" rel="noopener noreferrer" className="footer-whatsapp">
            WhatsApp {whatsappNumber(null)}
          </a>
        </div>
        <nav aria-label="Shop">
          <h2>Shop</h2>
          <Link href="/#products">All products</Link>
          <Link href="/wishlist">Wishlist</Link>
          <Link href="/cart">Cart</Link>
          <Link href="/partner">Open your own shop</Link>
        </nav>
        <nav aria-label="Help">
          <h2>Help</h2>
          <Link href="/track">Track an order</Link>
          <Link href="/account">My account</Link>
          <Link href="/#faq-title">Questions &amp; answers</Link>
          <Link href="/#contact">Contact us</Link>
        </nav>
        <DeliveryInfo />
      </div>
      <div className="shell footer-bottom">
        <span>© Ruposhi International</span>
      </div>
    </footer>
  );
}
