import type { Metadata, Viewport } from 'next';
import { Amiri, Manrope, Noto_Naskh_Arabic, Playfair_Display } from 'next/font/google';
import './globals.css';

const manrope = Manrope({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-serif',
  display: 'swap',
});

const notoNaskh = Noto_Naskh_Arabic({
  subsets: ['arabic'],
  weight: ['400', '600', '700'],
  variable: '--font-arabic-ui',
  display: 'swap',
});

const amiriQuran = Amiri({
  subsets: ['arabic'],
  weight: ['400', '700'],
  variable: '--font-quran',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Nafs — Salah, Quran & Daily Worship',
  description:
    'A calm, trustworthy Islamic digital experience to establish Salah, read and reflect upon the Holy Quran, and remember Allah SWT.',
  manifest: '/manifest.json',
  icons: {
    icon: '/icon.svg',
    apple: '/icon.svg',
  },
};

export const viewport: Viewport = {
  themeColor: '#102A22',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="forest-signature"
      className={`${manrope.variable} ${playfair.variable} ${notoNaskh.variable} ${amiriQuran.variable}`}
    >
      <body className="min-h-screen antialiased selection:bg-[#D6B77A]/30">
        {children}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js').catch(function() {});
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}