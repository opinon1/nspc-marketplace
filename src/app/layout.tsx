import type { Metadata } from 'next';
import { IBM_Plex_Mono, IBM_Plex_Sans, IBM_Plex_Sans_Condensed } from 'next/font/google';
import type { ReactNode } from 'react';
import Topbar from '@/components/Topbar';
import './globals.css';

const plexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-body',
});
const plexCondensed = IBM_Plex_Sans_Condensed({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-display',
});
const plexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'NSPC Market',
  description: 'Internal grey market for NSPC org members',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${plexSans.variable} ${plexCondensed.variable} ${plexMono.variable}`}>
      <body>
        <div className="app">
          <Topbar />
          <main>{children}</main>
          <footer className="footer">
            <span>NSPC INTERNAL MARKET</span>
            <span className="footer-rule" aria-hidden />
            <span>TRADES SETTLE IN-GAME OR ON DISCORD</span>
          </footer>
        </div>
      </body>
    </html>
  );
}
