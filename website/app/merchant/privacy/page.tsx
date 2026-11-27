"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
ArrowLeft,
ChevronDown,
Eye,
FileText,
Lock,
Mail,
MapPin,
ShieldCheck,
Store,
UserRound,
} from "lucide-react";

const sections = [
{
title: "1. Informations que nous collectons",
content:
"MARCHIVA peut collecter les informations nécessaires au fonctionnement du service, notamment les informations de compte, les coordonnées fournies par l'utilisateur, les informations relatives aux boutiques et aux produits publiés par les commerçants.",
},
{
title: "2. Informations du profil",
content:
"Selon les fonctionnalités utilisées, un profil peut contenir un nom, une adresse e-mail, un numéro de téléphone et d'autres informations fournies volontairement par l'utilisateur.",
},
{
title: "3. Informations des boutiques",
content:
"Les commerçants peuvent fournir des informations concernant leur boutique, telles que le nom de la boutique, la ville, la commune, le quartier, l'avenue, le numéro du magasin, le numéro WhatsApp, une description et une image. Certaines de ces informations peuvent être visibles publiquement afin de permettre aux clients de trouver et contacter la boutique.",
},
{
title: "4. Localisation",
content:
"Certaines fonctionnalités de MARCHIVA peuvent utiliser des informations de localisation lorsque l'utilisateur les autorise. La localisation peut notamment servir à améliorer la découverte des boutiques et produits situés à proximité.",
},
{
title: "5. Utilisation des informations",
content:
"Les informations collectées peuvent être utilisées pour fournir les fonctionnalités de MARCHIVA, gérer les comptes et boutiques, afficher les produits, améliorer la recherche, assurer la sécurité de la plateforme et communiquer avec les utilisateurs lorsque cela est nécessaire.",
},
{
title: "6. Protection des données",
content:
"MARCHIVA met en œuvre des mesures destinées à protéger les informations des utilisateurs contre les accès non autorisés, la perte, la modification ou l'utilisation abusive. Aucun système connecté à Internet ne peut toutefois garantir une sécurité absolue.",
},
{
title: "7. Partage des informations",
content:
"MARCHIVA ne partage pas les informations personnelles avec des tiers de manière arbitraire. Certaines informations doivent toutefois être visibles pour permettre le fonctionnement des services, par exemple les informations publiques d'une boutique ou les coordonnées qu'un commerçant choisit d'afficher.",
},
{
title: "8. Communications",
content:
"MARCHIVA peut utiliser les coordonnées fournies par l'utilisateur pour les communications nécessaires au fonctionnement du compte, aux services utilisés, à la sécurité ou aux informations importantes concernant la plateforme.",
},
{
title: "9. Conservation des données",
content:
"Les informations sont conservées pendant la période nécessaire au fonctionnement des services ou conformément aux obligations applicables. Certaines données peuvent être conservées plus longtemps lorsque cela est nécessaire pour des raisons de sécurité, de preuve ou de conformité.",
},
{
title: "10. Vos choix",
content:
"L'utilisateur peut gérer certaines informations de son profil depuis son espace personnel. Les autorisations liées à certaines fonctionnalités, notamment la localisation, peuvent également être contrôlées depuis les paramètres de l'appareil ou du navigateur.",
},
{
title: "11. Modifications de cette politique",
content:
"Cette politique peut être mise à jour lorsque MARCHIVA ajoute de nouvelles fonctionnalités ou lorsque les pratiques de traitement des données évoluent. La version la plus récente sera publiée sur cette page.",
},
];

export default function MerchantPrivacyPage() {
const router = useRouter();
const [openSection, setOpenSection] = useState<number | null>(0);

return ( <main className="min-h-screen bg-slate-50 text-slate-900"> <header className="border-b border-slate-200 bg-white"> <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
<button
type="button"
onClick={() => router.back()}
className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
> <ArrowLeft className="h-4 w-4" />
Retour </button>

      <div className="flex items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-green-600 text-white">
          <Store className="h-5 w-5" />
        </div>

        <span className="text-lg font-bold tracking-tight">
          Market<span className="text-green-600">Sev</span>
        </span>
      </div>

      <div className="hidden items-center gap-2 text-sm text-slate-500 sm:flex">
        <Lock className="h-4 w-4 text-green-600" />
        Confidentialité
      </div>
    </div>
  </header>

  <section className="bg-white">
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="max-w-3xl">
        <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-green-50 px-4 py-2 text-sm font-semibold text-green-700">
          <ShieldCheck className="h-4 w-4" />
          Politique de confidentialité
        </div>

        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
          Vos informations et votre confidentialité
        </h1>

        <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">
          Cette page explique de manière simple quelles informations
          peuvent être utilisées par MARCHIVA et pourquoi elles sont
          nécessaires au fonctionnement de la plateforme.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <UserRound className="h-6 w-6 text-green-600" />
            <p className="mt-3 font-semibold">Votre compte</p>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              Les informations nécessaires à votre espace personnel.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <Store className="h-6 w-6 text-green-600" />
            <p className="mt-3 font-semibold">Votre boutique</p>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              Les informations que vous choisissez de publier.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <MapPin className="h-6 w-6 text-green-600" />
            <p className="mt-3 font-semibold">Localisation</p>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              Utilisée uniquement lorsque la fonctionnalité est autorisée.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <Eye className="h-6 w-6 text-green-600" />
            <p className="mt-3 font-semibold">Visibilité</p>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              Certaines informations peuvent être publiques.
            </p>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
    <div className="mb-8">
      <h2 className="text-2xl font-bold">Détails de la politique</h2>
      <p className="mt-2 text-sm text-slate-500">
        Sélectionnez une section pour afficher les informations.
      </p>
    </div>

    <div className="space-y-3">
      {sections.map((section, index) => {
        const isOpen = openSection === index;

        return (
          <div
            key={section.title}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
          >
            <button
              type="button"
              onClick={() =>
                setOpenSection(isOpen ? null : index)
              }
              className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left transition hover:bg-slate-50 sm:px-6"
            >
              <span className="font-semibold text-slate-900">
                {section.title}
              </span>

              <ChevronDown
                className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${
                  isOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {isOpen && (
              <div className="border-t border-slate-100 px-5 pb-6 pt-5 sm:px-6">
                <p className="text-sm leading-7 text-slate-600">
                  {section.content}
                </p>
              </div>
            )}
          </div>
        );
      })}
    </div>

    <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-green-50">
            <Mail className="h-5 w-5 text-green-600" />
          </div>

          <div>
            <h3 className="font-semibold">
              Une question concernant vos données ?
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Contactez l'équipe MARCHIVA pour obtenir de l'aide.
            </p>
          </div>
        </div>

        <a
          href="mailto:support@MARCHIVA.com"
          className="inline-flex items-center justify-center rounded-xl bg-green-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-green-700"
        >
          Contacter MARCHIVA
        </a>
      </div>
    </div>

    <div className="mt-6 text-center text-xs leading-6 text-slate-400">
      Cette politique est destinée à présenter clairement le fonctionnement
      de MARCHIVA. Elle pourra être complétée ou mise à jour selon
      l'évolution de la plateforme et des exigences applicables.
    </div>
  </section>

  <footer className="border-t border-slate-200 bg-white">
    <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
      <p>
        © {new Date().getFullYear()} MARCHIVA. Tous droits réservés.
      </p>

      <button
        type="button"
        onClick={() => router.push("/merchant")}
        className="font-semibold text-green-600 transition hover:text-green-700"
      >
        Retour à l'espace commerçant
      </button>
    </div>
  </footer>
</main>

);
}
