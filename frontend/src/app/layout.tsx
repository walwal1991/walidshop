import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { StoreProvider } from '@/components/StoreProvider';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { STORE_NAME } from '@/lib/format';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: `${STORE_NAME} — Everyday Essentials, Tech, Home & More`,
  description: `Shop electronics, home & kitchen, fashion, sports, office, and personal care at ${STORE_NAME} with fast shipping and secure Stripe checkout.`,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        <StoreProvider>
          <Header />
          <main style={{ minHeight: 'calc(100vh - 280px)' }}>{children}</main>
          <Footer />
        </StoreProvider>
      </body>
    </html>
  );
}
