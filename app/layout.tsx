import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'MyBrain',
  description: 'A personal context wiki compiled from what AI assistants remember about you.',
  robots: { index: false, follow: false }, // share endpoints set their own; default deny
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans antialiased text-zinc-900 bg-white">{children}</body>
    </html>
  );
}
