import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Salke Lojistik - Operasyon & Sevkiyat Yönetim Portalı',
  description: 'Salke Lojistik 2026 sevkiyat, ciro, kârlılık ve operasyon takip sistemi',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" suppressHydrationWarning>
      <body className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 antialiased selection:bg-blue-500 selection:text-white">
        {children}
      </body>
    </html>
  );
}
