import type { Metadata, Viewport } from 'next';
import { Anek_Bangla } from 'next/font/google';
import './globals.css';

// One family drawn for both Bangla and Latin, so names, prices (৳) and Bangla text match.
const sans = Anek_Bangla({ subsets: ['latin', 'bengali'], variable: '--font-sans', display: 'swap', axes: ['wdth'] });

export const metadata: Metadata = {
  title: { default: "Ruposhi International: Korean skincare in Bangladesh", template: '%s · Ruposhi International' },
  description: "Korean skincare from Ruposhi International, official TIA'M distributor in Bangladesh. Order without an account and pay cash on delivery.",
  applicationName: 'Ruposhi International',
};

export const viewport: Viewport = { themeColor: '#C2185B', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={sans.variable}>
      {/* Browser extensions such as Grammarly add attributes to <body> before React starts. */}
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
