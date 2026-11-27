"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronDown,
  HelpCircle,
  MessageCircle,
  Mail,
  Store,
  Package,
  CreditCard,
  MapPin,
} from "lucide-react";

const faqs = [
  {
    question: "Comment créer ma boutique MARCHIVA ?",
    answer:
      "Depuis votre espace commerçant, cliquez sur « Créer ma boutique », renseignez les informations demandées puis validez. Vous pourrez ensuite gérer votre boutique et ajouter vos produits.",
  },
  {
    question: "Comment ajouter un produit ?",
    answer:
      "Depuis votre tableau de bord commerçant, utilisez l'action « Ajouter un produit ». Vous pourrez renseigner le nom, la description, le prix, la disponibilité et les informations nécessaires à sa publication.",
  },
  {
    question: "Comment modifier les informations de ma boutique ?",
    answer:
      "Accédez à votre profil commerçant puis choisissez l'option de modification. Vous pourrez mettre à jour le nom, l'adresse, le numéro WhatsApp, la description et l'image de votre boutique.",
  },
  {
    question: "Comment les clients peuvent-ils me contacter ?",
    answer:
      "Votre numéro WhatsApp peut être affiché sur votre boutique afin de permettre aux clients de vous contacter directement.",
  },
  {
    question: "Pourquoi ma boutique peut-elle être suspendue ?",
    answer:
      "Une boutique peut être suspendue par l'administration lorsqu'elle ne respecte pas les règles de MARCHIVA. Si votre boutique est suspendue, un motif peut être affiché dans votre espace.",
  },
  {
    question: "Comment fonctionne l'abonnement commerçant ?",
    answer:
      "L'abonnement permet aux commerçants de maintenir leur présence et leurs services sur MARCHIVA selon les conditions du plan choisi. Vous pouvez consulter son statut et sa date d'expiration depuis votre espace commerçant.",
  },
  {
    question: "Puis-je modifier ma localisation ?",
    answer:
      "Oui. Les informations de localisation de votre boutique peuvent être mises à jour depuis les outils prévus à cet effet dans votre espace commerçant.",
  },
];

export default function MerchantHelpPage() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  function toggleFaq(index: number) {
    setOpenIndex((current) => (current === index ? null : index));
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-5 py-4 sm:px-8">
          <Link
            href="/merchant"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-50"
            aria-label="Retour"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>

          <div>
            <p className="text-sm font-semibold text-emerald-600">
              Espace commerçant
            </p>
            <h1 className="text-lg font-extrabold text-slate-950">
              Centre d&apos;aide
            </h1>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 lg:py-10">
        <section className="mb-8 overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-600 via-emerald-500 to-green-400 p-7 text-white shadow-sm sm:p-10">
          <div className="max-w-3xl">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
              <HelpCircle className="h-7 w-7" />
            </div>

            <h2 className="mt-6 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Comment pouvons-nous vous aider ?
            </h2>

            <p className="mt-3 max-w-2xl text-sm leading-6 text-white/85 sm:text-base">
              Retrouvez les réponses aux questions les plus fréquentes
              concernant la gestion de votre boutique MARCHIVA.
            </p>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <section>
            <div className="mb-4">
              <h2 className="text-xl font-extrabold text-slate-950">
                Questions fréquentes
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Les informations essentielles pour gérer votre activité.
              </p>
            </div>

            <div className="space-y-3">
              {faqs.map((faq, index) => {
                const isOpen = openIndex === index;

                return (
                  <div
                    key={faq.question}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                  >
                    <button
                      type="button"
                      onClick={() => toggleFaq(index)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left transition hover:bg-slate-50"
                    >
                      <span className="text-sm font-bold text-slate-900 sm:text-base">
                        {faq.question}
                      </span>

                      <ChevronDown
                        className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${
                          isOpen ? "rotate-180 text-emerald-500" : ""
                        }`}
                      />
                    </button>

                    {isOpen && (
                      <div className="border-t border-slate-100 px-5 pb-5 pt-4">
                        <p className="text-sm leading-6 text-slate-500">
                          {faq.answer}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50">
                <Store className="h-5 w-5 text-emerald-600" />
              </div>

              <h3 className="mt-4 font-extrabold text-slate-950">
                Gérer ma boutique
              </h3>

              <p className="mt-1 text-sm leading-6 text-slate-500">
                Accédez rapidement aux outils de gestion de votre boutique.
              </p>

              <Link
                href="/merchant"
                className="mt-4 flex items-center justify-center rounded-xl bg-emerald-500 px-4 py-3 text-sm font-bold text-white transition hover:bg-emerald-600"
              >
                Ouvrir mon espace
              </Link>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="font-extrabold text-slate-950">
                Accès rapides
              </h3>

              <div className="mt-3 space-y-1">
                <Link
                  href="/produits"
                  className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-emerald-700"
                >
                  <Package className="h-4 w-4" />
                  Mes produits
                </Link>

                <Link
                  href="/merchant/subscription"
                  className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-emerald-700"
                >
                  <CreditCard className="h-4 w-4" />
                  Mon abonnement
                </Link>

                <Link
                  href="/profil/modifier"
                  className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-emerald-700"
                >
                  <MapPin className="h-4 w-4" />
                  Modifier ma boutique
                </Link>
              </div>
            </div>

            <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white">
                <MessageCircle className="h-5 w-5 text-emerald-600" />
              </div>

              <h3 className="mt-4 font-extrabold text-emerald-950">
                Besoin d&apos;une assistance ?
              </h3>

              <p className="mt-1 text-sm leading-6 text-emerald-800/70">
                Si votre question ne figure pas dans cette liste, contactez
                l&apos;équipe MARCHIVA.
              </p>

              <a
                href="mailto:support@MARCHIVA.com"
                className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-emerald-700 hover:text-emerald-800"
              >
                <Mail className="h-4 w-4" />
                Contacter le support
              </a>
            </div>
          </aside>
        </div>

        <footer className="mt-10 border-t border-slate-200 pt-6">
          <div className="flex flex-col gap-2 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
            <p>MARCHIVA — Centre d&apos;aide commerçant</p>
            <p>© {new Date().getFullYear()} MARCHIVA</p>
          </div>
        </footer>
      </div>
    </main>
  );
}