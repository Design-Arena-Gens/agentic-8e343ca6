import './globals.css';
import type { ReactNode } from 'react';

export const metadata = {
  title: 'Pinterest Top Images Downloader',
  description: 'Find top-saved pins from your boards and download images',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="container">
          <header className="header">
            <h1>Pinterest Top Images Downloader</h1>
          </header>
          <main>{children}</main>
          <footer className="footer">Built for personal use with your token.</footer>
        </div>
      </body>
    </html>
  );
}
