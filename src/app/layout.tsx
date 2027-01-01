import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { Analytics } from '@vercel/analytics/next';
import { siteUrl } from '@/lib/site';

// Font files live in the repo so a build never depends on Google being reachable.
const kaushan = localFont({
  src: '../fonts/kaushan-script-latin-400-normal.woff2',
  weight: '400',
  variable: '--font-kaushan',
});

const playfair = localFont({
  src: [
    { path: '../fonts/playfair-display-latin-wght-normal.woff2', weight: '400 900', style: 'normal' },
    { path: '../fonts/playfair-display-latin-wght-italic.woff2', weight: '400 900', style: 'italic' },
  ],
  variable: '--font-playfair',
});

const workSans = localFont({
  src: '../fonts/work-sans-latin-wght-normal.woff2',
  weight: '100 900',
  variable: '--font-work-sans',
});

const DESCRIPTION =
  'Vases, jugs, mugs and bowls thrown by hand in speckled stoneware and painted in cobalt by Richard Lee. Commissions welcome.';

export const metadata: Metadata = {
  // Lets per-page metadata use relative URLs (canonical, og:image) that resolve
  // against the site's real origin. Per-piece pages override these fields.
  metadataBase: new URL(siteUrl()),
  title: { default: 'Lee Pottery: handmade ceramics in Sydney', template: '%s | Lee Pottery' },
  description: DESCRIPTION,
  openGraph: {
    type: 'website',
    siteName: 'Lee Pottery',
    locale: 'en_AU',
    title: 'Lee Pottery: handmade ceramics in Sydney',
    description: DESCRIPTION,
    images: [{ url: '/images/studio/throwing.jpg', width: 1200, height: 1200, alt: 'Richard Lee at the wheel' }],
  },
  twitter: { card: 'summary_large_image' },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-AU" className={`${kaushan.variable} ${playfair.variable} ${workSans.variable}`}>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
