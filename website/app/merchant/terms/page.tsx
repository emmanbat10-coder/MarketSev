"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
ArrowLeft,
CheckCircle2,
ChevronDown,
FileText,
ShieldCheck,
Store,
UserCheck,
} from "lucide-react";

const sections = [
{
title: "1. Présentation de MARCHIVA",
content:
"MARCHIVA est une plateforme permettant aux utilisateurs de découvrir des produits, des boutiques et des services proposés par des commerçants. Les commerçants peuvent créer et gérer leur boutique, publier leurs produits et permettre aux clients de les contacter.",
},
{
title: "2. Création et utilisation d'un compte",
content:
"L'utilisateur doit fournir des informations exactes lors de la création de son compte et est responsable de la confidentialité de ses identifiants. Un compte ne doit pas être utilisé pour usurper l'identité d'une autre personne ou pour mener des activités frauduleuses.",
},
{
title: "3. Commerçants et boutiques",
content:
"Les commerçants sont responsables des informations publiées concernant leur boutique, leurs produits, leurs prix, leur disponibilité et leurs coordonnées. MARCHIVA peut prendre des mesures lorsqu'une boutique ou un contenu ne respecte pas les règles de la plateforme.",
},
{
title: "4. Produits et informations publiées",
content:
"Les descriptions, images, prix et informations concernant les produits doivent être aussi exacts que possible. Le commerçant reste responsable du contenu qu'il publie. MARCHIVA ne garantit pas l'exactitude permanente des informations fournies par les commerçants.",
},
{
title: "5. Commandes et transactions",
content:
"MARCHIVA facilite principalement la découverte des produits et la mise en relation entre clients et commerçants. Lorsqu'une transaction est conclue directement avec un commerçant, les conditions de cette transaction doivent être convenues entre les parties concernées.",
},
{
title: "6. Contenu interdit",
content:
"Il est interdit d'utiliser MARCHIVA pour publier des contenus frauduleux, trompeurs, illégaux, offensants ou portant atteinte aux droits d'autres personnes. Les informations destinées à tromper les utilisateurs ou à faciliter une activité illégale peuvent être supprimées.",
},
{
title: "7. Abonnements commerçants",
content:
"Certaines fonctionnalités ou services destinés aux commerçants peuvent nécessiter un abonnement. Les conditions, la durée, le statut et les éventuelles modalités de renouvellement sont présentés au commerçant avant leur utilisation.",
},
{
title: "8. Suspension ou limitation d'un compte",
content:
"MARCHIVA peut suspendre ou limiter l'accès à certaines fonctionnalités lorsqu'un compte ou une boutique enfreint les règles de la plateforme, présente un risque pour les utilisateurs ou utilise le service de manière abusive.",
},
{
title: "9. Responsabilité",
content:
"Chaque utilisateur est responsable de son utilisation de MARCHIVA et des informations qu'il publie. MARCHIVA s'efforce de maintenir un service fiable, mais certains éléments peuvent dépendre de services externes, de la connexion Internet ou des informations fournies par les utilisateurs.",
},
{
title: "10. Modification des conditions",
content:
"Les présentes conditions peuvent être mises à jour afin de tenir compte de l'évolution de MARCHIVA, de ses fonctionnalités ou de ses obligations. Les utilisateurs seront invités à consulter la version la plus récente des conditions.",
},
];

export default function MerchantTermsPage() {
const router = useRouter();
const [openSection, setOpenSection] = useState<number | null>(0);

return ( <main className="min-h-screen bg-slate-50 text-slate-900"> <header className="border-b border-slate-200 bg-white"> <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
<button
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
        <ShieldCheck className="h-4 w-4 text-green-600" />
        Informations officielles
      </div>
    </div>
  </header>

  <section className="bg-white">
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="max-w-3xl">
        <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-green-50 px-4 py-2 text-sm font-semibold text-green-700">
          <FileText className="h-4 w-4" />
          Conditions d'utilisation
        </div>

        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
          Les règles qui encadrent l'utilisation de MARCHIVA
        </h1>

        <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">
          Ces conditions expliquent les principales règles applicables aux
          utilisateurs et aux commerçants qui utilisent la plateforme
          MARCHIVA.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <UserCheck className="h-6 w-6 text-green-600" />
            <p className="mt-3 font-semibold">Utilisateurs</p>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              Utilisation responsable du compte et des services.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <Store className="h-6 w-6 text-green-600" />
            <p className="mt-3 font-semibold">Commerçants</p>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              Informations fiables sur les boutiques et produits.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <ShieldCheck className="h-6 w-6 text-green-600" />
            <p className="mt-3 font-semibold">Sécurité</p>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              Des règles pour préserver la confiance sur la plateforme.
            </p>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
    <div className="mb-8">
      <h2 className="text-2xl font-bold">Conditions principales</h2>
      <p className="mt-2 text-sm text-slate-500">
        Ouvre une section pour consulter son contenu.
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

    <div className="mt-10 rounded-2xl border border-green-100 bg-green-50 p-6">
      <div className="flex gap-4">
        <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-green-600" />
        <div>
          <h3 className="font-semibold text-green-900">
            Utilisation responsable
          </h3>
          <p className="mt-1 text-sm leading-6 text-green-800">
            En utilisant MARCHIVA, vous acceptez de respecter les règles
            de la plateforme et les autres utilisateurs.
          </p>
        </div>
      </div>
    </div>
  </section>

  <footer className="border-t border-slate-200 bg-white">
    <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-slate-500 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
      <p>
        © {new Date().getFullYear()} MARCHIVA. Tous droits réservés.
      </p>

      <button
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
