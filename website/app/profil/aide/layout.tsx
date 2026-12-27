import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Centre d'aide | Marchiva",
  description: "Besoin d'aide pour utiliser Marchiva ? Retrouvez les réponses aux questions fréquentes et les moyens de contacter notre équipe.",
  alternates: { canonical: "https://marchivapp.com/profil/aide" },
  robots: { index: true, follow: true },
};

export default function AideLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
