import type { Metadata } from 'next';
import { Inter, Playfair_Display } from 'next/font/google';
import './globals.css';
import { LanguageProvider } from '@/context/LanguageContext';
import { LanguageGate } from '@/components/LanguageGate';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  weight: ['500', '600', '700', '800', '900'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: "BOMBAY NX Wardha | Exclusive Men's Wear Collection Since 1995",
  description:
    "Bombay NX — Wardha's best men's wear store at Bade Chowk, Main Road (formerly Bombay Emporium). Browse Casual, Formal, Denim, Streetwear, Ethnic, Loungewear & Ramraj Clothing Wardha digital catalog.",
  keywords: [
    'Bombay NX Wardha',
    "Men's Wear Store Bade Chowk Wardha",
    'Ramraj Clothing Wardha',
    'Bombay Emporium Wardha',
    'Wardha mens fashion',
    'Ethnic wear Wardha',
    'Denim collection Wardha',
  ],
  openGraph: {
    title: "BOMBAY NX — Exclusive Men's Wear Collection | Wardha",
    description:
      '32+ years legacy in retail menswear at Bade Chowk, Main Road, Wardha. Browse section-wise collections with article numbers and stock availability.',
    type: 'website',
    locale: 'en_IN',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${playfair.variable}`}
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans bg-background text-primary min-h-screen antialiased overflow-x-hidden">
        <LanguageProvider>
          <LanguageGate />
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
