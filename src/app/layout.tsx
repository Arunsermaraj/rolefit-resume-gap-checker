import type { Metadata, Viewport } from 'next';
import { Fraunces, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const fraunces = Fraunces({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-display',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#0B1117',
};

export const metadata: Metadata = {
  title: 'RoleFit — Executive Resume Alignment & Typesetting Studio',
  description:
    'Audit your resume against any job description, verify skill evidence, and export a formatted one-page PDF directly in your browser.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${fraunces.variable} ${plusJakarta.variable}`}>
      <body className="min-h-screen overflow-x-hidden bg-[#0B1117] font-sans text-[#F3F4F6] antialiased selection:bg-[#E2A84B]/25 selection:text-[#F6D38B]">
        {children}
      </body>
    </html>
  );
}