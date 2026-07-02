import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Topbar from '@/components/Topbar';
import './globals.css';

export const metadata: Metadata = {
  title: 'NSPC Marketplace',
  description: 'Internal grey market for NSPC org members',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="app">
          <Topbar />
          <main>{children}</main>
        </div>
      </body>
    </html>
  );
}
