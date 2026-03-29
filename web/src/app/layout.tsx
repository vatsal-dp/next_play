import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'NextPlay Task Board',
  description: 'Kanban task manager assessment project',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
