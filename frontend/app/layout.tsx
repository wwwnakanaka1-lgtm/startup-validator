import './globals.css';
import type { ReactNode } from 'react';
import { ThemeProvider } from 'next-themes';
import { BottomNav } from '@/components/BottomNav';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { ThemeToggle } from '@/components/ThemeToggle';
import type { Viewport } from 'next';

export const metadata = {
  title: 'Startup Validator',
  description: '起業アイデア検証ツール',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ja" suppressHydrationWarning>
      <body className="bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 min-h-screen pb-20">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-indigo-600 focus:text-white focus:rounded-xl focus:text-sm focus:font-semibold"
        >
          メインコンテンツへスキップ
        </a>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <header className="max-w-lg mx-auto px-4 pt-4 flex justify-between items-center">
            <h1 className="text-lg font-bold text-indigo-600 dark:text-indigo-400">
              Startup Validator
            </h1>
            <ThemeToggle />
          </header>
          <main id="main-content" className="max-w-lg mx-auto px-4 py-4">
            <ErrorBoundary>{children}</ErrorBoundary>
          </main>
          <BottomNav />
        </ThemeProvider>
      </body>
    </html>
  );
}
