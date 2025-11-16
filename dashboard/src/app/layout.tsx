import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { Providers } from '@/components/providers/Providers';
import '@/styles/globals.css';
import '@/styles/ecolist_dashboard_reduced.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Ecolist Dashboard',
  description: 'Optimize your Jumia listings with AI-powered insights, competitor analysis, and profit calculations.',
  keywords: 'Jumia, seller, optimization, ecommerce, profit calculator, competitor analysis',
  authors: [{ name: 'Ecolist Team' }],
  viewport: 'width=device-width, initial-scale=1',
  themeColor: '#FF6600',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon.png', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
    shortcut: '/favicon.png',
  },
  openGraph: {
    title: 'Ecolist Dashboard',
    description: 'Optimize your Jumia listings with AI-powered insights',
    type: 'website',
    locale: 'en_US',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full dark">
      <body className={`${inter.className} h-full bg-background text-foreground antialiased`}>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}