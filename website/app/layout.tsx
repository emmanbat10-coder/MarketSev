import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import "./globals.css";

import MobileNavigation from "../components/MobileNavigation";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL('https://marchivapp.com'),
  title: 'Marchiva',
  description: 'Marchiva vous permet de découvrir des boutiques, explorer des produits et comparer les prix en République démocratique du Congo.',
  applicationName: 'Marchiva',
  icons: { icon: '/icon.jpg', shortcut: '/icon.jpg', apple: '/icon.jpg' },
  openGraph: {
    type: 'website',
    locale: 'fr_FR',
    url: 'https://marchivapp.com/',
    siteName: 'Marchiva',
    title: 'Marchiva',
    description: 'Découvrez des boutiques, explorez des produits et comparez les prix en RDC.',
    images: [{ url: '/logo-marchiva.jpeg', width: 1254, height: 1254, alt: 'Logo officiel Marchiva' }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    ><body className="min-h-screen bg-white font-sans pb-24 md:pb-28">

        <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify({"@context":"https://schema.org","@graph":[{"@type":"WebSite","name":"Marchiva","url":"https://marchivapp.com/"},{"@type":"Organization","name":"Marchiva","url":"https://marchivapp.com/","logo":{"@type":"ImageObject","url":"https://marchivapp.com/logo-marchiva.jpeg","width":1254,"height":1254}}]})}} />
        {children}

        <MobileNavigation />
      </body>
    </html>
  );
}
