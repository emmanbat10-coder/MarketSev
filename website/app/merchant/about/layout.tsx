import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "À propos de Marchiva | Le commerce local en RDC",
  description: "Découvrez Marchiva, la plateforme qui facilite la découverte des boutiques et des produits locaux en République démocratique du Congo.",
  alternates: { canonical: "https://marchivapp.com/merchant/about" },
  robots: { index: true, follow: true },
};

export default function AboutLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
