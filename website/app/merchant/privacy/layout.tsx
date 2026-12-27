import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Politique de confidentialité | Marchiva",
  description: "Consultez la politique de confidentialité de Marchiva et découvrez comment vos données personnelles sont utilisées et protégées.",
  alternates: { canonical: "https://marchivapp.com/merchant/privacy" },
  robots: { index: true, follow: true },
};

export default function PrivacyLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
