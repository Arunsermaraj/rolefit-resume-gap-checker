import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';

// Self-hosted variable fonts: builds no longer depend on fonts.googleapis.com,
// work offline, and make zero third-party requests at runtime.
const fraunces = localFont({
  src: './fonts/fraunces-latin-variable.woff2',
  variable: '--font-display',
  weight: '100 900',
  display: 'swap',
});

const plusJakarta = localFont({
  src: './fonts/plus-jakarta-sans-latin-variable.woff2',
  variable: '--font-sans',
  weight: '200 800',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#0B1117',
};

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ||
      'https://rolefit-resume-gap-checker.vercel.app'
  ),
  title: 'RoleFit — Executive Resume Alignment & Typesetting Studio',
  description:
    'Audit your resume against any job description, verify skill evidence, and export a formatted one-page PDF directly in your browser.',
  openGraph: {
    title: 'RoleFit — Atelier Studio',
    description:
      'Evidence-weighted resume alignment and one-page A4 typesetting, entirely in your browser.',
    images: [
      {
        url: '/brand/rolefit-logo.png',
        width: 670,
        height: 825,
        alt: 'RoleFit — Atelier Studio, Resume Alignment Studio',
      },
    ],
  },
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