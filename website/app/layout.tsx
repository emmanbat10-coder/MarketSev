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
  title: "MARCHIVA",
  description:
    "MARCHIVA — Découvrez les produits et boutiques disponibles autour de vous.",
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

        {children}

        <MobileNavigation />
      </body>
    </html>
  );
}
