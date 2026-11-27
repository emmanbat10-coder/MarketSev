"use client";

import { useRouter } from "next/navigation";
import {
ArrowLeft,
CheckCircle2,
Heart,
MapPin,
ShieldCheck,
ShoppingBag,
Store,
Users,
Zap,
} from "lucide-react";

const values = [
{
icon: Store,
title: "Visibilite des commerces",
text: "MARCHIVA aide les commercants a presenter leurs boutiques et leurs produits a davantage de clients.",
},
{
icon: Users,
title: "Clients et commercants",
text: "La plateforme facilite la decouverte des produits et la mise en relation directe avec les commerces.",
},
{
icon: MapPin,
title: "Commerce local",
text: "Les utilisateurs peuvent decouvrir plus facilement les boutiques et produits disponibles dans leur environnement.",
},
{
icon: Zap,
title: "Recherche simplifiee",
text: "MARCHIVA rassemble les informations essentielles pour rendre la recherche de produits plus rapide et pratique.",
},
];

const features = [
"Decouverte de boutiques",
"Recherche de produits",
"Presentation des produits",
"Contact direct avec les commercants",
"Recherche autour de soi",
"Gestion de boutique",
];

export default function MerchantAboutPage() {
const router = useRouter();

return ( <main className="min-h-screen bg-slate-50 text-slate-900"> <header className="border-b border-slate-200 bg-white"> <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
<button
type="button"
onClick={() => router.back()}
className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
> <ArrowLeft className="h-4 w-4" />
Retour </button>

      <div className="flex items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-green-600 text-white">
          <ShoppingBag className="h-5 w-5" />
        </div>

        <span className="text-lg font-bold">
          Market<span className="text-green-600">Sev</span>
        </span>
      </div>

      <div className="hidden items-center gap-2 text-sm text-slate-500 sm:flex">
        <ShieldCheck className="h-4 w-4 text-green-600" />
        Marketplace
      </div>
    </div>
  </header>

  <section className="bg-white">
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <div className="inline-flex items-center gap-2 rounded-full bg-green-50 px-4 py-2 text-sm font-semibold text-green-700">
          <Heart className="h-4 w-4" />
          A propos de MARCHIVA
        </div>

        <h1 className="mt-6 text-4xl font-bold tracking-tight sm:text-5xl">
          Le commerce local,
          <span className="block text-green-600">
            plus simple a decouvrir.
          </span>
        </h1>

        <p className="mt-6 text-base leading-8 text-slate-600 sm:text-lg">
          MARCHIVA est une plateforme qui facilite la decouverte des
          boutiques et des produits disponibles localement. Elle permet
          egalement aux commercants de presenter leur activite et leurs
          produits en ligne.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => router.push("/")}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-6 py-3.5 text-sm font-semibold text-white hover:bg-green-700"
          >
            <ShoppingBag className="h-4 w-4" />
            Decouvrir MARCHIVA
          </button>

          <button
            type="button"
            onClick={() => router.push("/merchant")}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Store className="h-4 w-4" />
            Espace commercant
          </button>
        </div>
      </div>
    </div>
  </section>

  <section className="border-y border-slate-200 bg-slate-50">
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid gap-6 md:grid-cols-3">
        <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
          <Store className="h-7 w-7 text-green-600" />

          <h2 className="mt-5 text-2xl font-bold">
            Boutiques
          </h2>

          <p className="mt-3 text-sm leading-6 text-slate-500">
            Retrouvez des commerces et leurs informations essentielles sur
            une seule plateforme.
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
          <ShoppingBag className="h-7 w-7 text-green-600" />

          <h2 className="mt-5 text-2xl font-bold">
            Produits
          </h2>

          <p className="mt-3 text-sm leading-6 text-slate-500">
            Recherchez et decouvrez les produits proposes par les
            commercants.
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
          <Users className="h-7 w-7 text-green-600" />

          <h2 className="mt-5 text-2xl font-bold">
            Communaute
          </h2>

          <p className="mt-3 text-sm leading-6 text-slate-500">
            Une plateforme qui rapproche les clients et les acteurs du
            commerce local.
          </p>
        </div>
      </div>
    </div>
  </section>

  <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
    <div className="grid gap-12 lg:grid-cols-2">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wider text-green-600">
          Notre objectif
        </p>

        <h2 className="mt-3 text-3xl font-bold tracking-tight">
          Construire une experience adaptee au commerce local.
        </h2>

        <p className="mt-5 text-base leading-7 text-slate-600">
          Nous voulons rendre la recherche de commerces et de produits
          plus accessible, tout en permettant aux petites et grandes
          boutiques de mieux presenter leur activite en ligne.
        </p>

        <div className="mt-7 rounded-2xl border border-green-100 bg-green-50 p-6">
          <div className="flex gap-4">
            <ShieldCheck className="h-6 w-6 shrink-0 text-green-600" />

            <div>
              <h3 className="font-semibold text-green-900">
                Une plateforme pensee pour la confiance
              </h3>

              <p className="mt-2 text-sm leading-6 text-green-800">
                MARCHIVA cherche a offrir une experience claire, pratique
                et fiable pour les utilisateurs comme pour les commercants.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div>
        <h2 className="text-2xl font-bold">
          Ce que MARCHIVA permet
        </h2>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {features.map((feature) => (
            <div
              key={feature}
              className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-green-600" />

              <span className="text-sm font-medium leading-6 text-slate-700">
                {feature}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  </section>

  <section className="bg-white">
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-wider text-green-600">
          Nos valeurs
        </p>

        <h2 className="mt-3 text-3xl font-bold tracking-tight">
          Une plateforme construite autour des utilisateurs.
        </h2>
      </div>

      <div className="mt-10 grid gap-5 md:grid-cols-2">
        {values.map((value) => {
          const Icon = value.icon;

          return (
            <div
              key={value.title}
              className="rounded-3xl border border-slate-200 bg-slate-50 p-7 hover:bg-white hover:shadow-md"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-sm">
                <Icon className="h-6 w-6 text-green-600" />
              </div>

              <h3 className="mt-5 text-lg font-bold">
                {value.title}
              </h3>

              <p className="mt-2 text-sm leading-7 text-slate-600">
                {value.text}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  </section>

  <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
    <div className="rounded-3xl bg-slate-900 px-6 py-10 text-white sm:px-10">
      <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-600">
              <Store className="h-5 w-5" />
            </div>

            <span className="text-xl font-bold">
              Market<span className="text-green-400">Sev</span>
            </span>
          </div>

          <h2 className="mt-6 text-3xl font-bold">
            Vous etes commercant ?
          </h2>

          <p className="mt-3 text-sm leading-7 text-slate-300">
            Creez votre espace commercant et commencez a presenter votre
            boutique et vos produits sur MARCHIVA.
          </p>
        </div>

        <button
          type="button"
          onClick={() => router.push("/merchant/create-store")}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-green-600 px-6 py-3.5 text-sm font-semibold text-white hover:bg-green-500"
        >
          <Store className="h-4 w-4" />
          Creer ma boutique
        </button>
      </div>
    </div>
  </section>

  <footer className="border-t border-slate-200 bg-white">
    <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between lg:px-8">
      <p>
        © {new Date().getFullYear()} MARCHIVA. Tous droits reserves.
      </p>

      <div className="flex flex-wrap gap-5">
        <button
          type="button"
          onClick={() => router.push("/merchant/terms")}
          className="hover:text-green-600"
        >
          Conditions
        </button>

        <button
          type="button"
          onClick={() => router.push("/merchant/privacy")}
          className="hover:text-green-600"
        >
          Confidentialite
        </button>

        <button
          type="button"
          onClick={() => router.push("/merchant/help")}
          className="hover:text-green-600"
        >
          Aide
        </button>
      </div>
    </div>
  </footer>
</main>

);
}
