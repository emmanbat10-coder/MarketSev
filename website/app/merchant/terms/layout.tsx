import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Conditions d'utilisation | Marchiva",
  description: "Consultez les conditions générales d'utilisation de Marchiva, la plateforme de découverte des boutiques et produits locaux.",
  alternates: { canonical: "https://marchivapp.com/merchant/terms" },
  robots: { index: true, follow: true },
};

export default function TermsLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
