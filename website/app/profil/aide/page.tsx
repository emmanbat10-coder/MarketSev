"use client";

import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  HelpCircle,
  MessageCircle,
  Mail,
  Search,
} from "lucide-react";

export default function AidePage() {
  const router = useRouter();

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6">

        <button
          onClick={() => router.back()}
          className="w-11 h-11 rounded-full bg-white border border-slate-200 flex items-center justify-center shadow-sm"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-4 mt-7 mb-8">
          <div className="w-14 h-14 rounded-2xl bg-green-100 flex items-center justify-center">
            <HelpCircle className="w-7 h-7 text-green-600" />
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Centre d'aide MARCHIVA
            </h1>

            <p className="text-slate-500">
              Besoin d'aide ? Nous sommes là pour vous.
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-5">

          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-blue-100 flex items-center justify-center">
              <Search className="w-6 h-6 text-blue-600" />
            </div>

            <h2 className="font-bold text-xl mt-5 text-slate-900">
              Rechercher un produit
            </h2>

            <p className="text-slate-500 mt-2 leading-relaxed">
              Utilisez la recherche MARCHIVA pour trouver rapidement
              des produits et des boutiques.
            </p>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-green-100 flex items-center justify-center">
              <MessageCircle className="w-6 h-6 text-green-600" />
            </div>

            <h2 className="font-bold text-xl mt-5 text-slate-900">
              Contacter MARCHIVA
            </h2>

            <p className="text-slate-500 mt-2 leading-relaxed">
              Pour une question ou un problème, contactez notre équipe.
            </p>

            <a
              href="mailto:marketrdc7@gmail.com"
              className="inline-flex items-center gap-2 mt-5 text-green-600 font-bold"
            >
              <Mail className="w-4 h-4" />
              marketrdc7@gmail.com
            </a>
          </div>

        </div>

        <div className="mt-6 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900">
            Questions fréquentes
          </h2>

          <div className="mt-5 space-y-3">

            <Faq
              question="Comment rechercher un produit ?"
              answer="Utilisez la page Recherche et saisissez le nom ou la catégorie du produit que vous recherchez."
            />

            <Faq
              question="Comment ajouter une boutique ?"
              answer="Connectez-vous à votre compte puis accédez à l'espace marchand pour créer votre boutique."
            />

            <Faq
              question="Comment contacter un vendeur ?"
              answer="Ouvrez la boutique ou le produit puis utilisez le bouton WhatsApp lorsqu'il est disponible."
            />

          </div>
        </div>

      </div>
    </main>
  );
}

function Faq({
  question,
  answer,
}: {
  question: string;
  answer: string;
}) {
  return (
    <details className="rounded-2xl bg-slate-50 border border-slate-200 p-4">
      <summary className="font-semibold text-slate-800 cursor-pointer">
        {question}
      </summary>

      <p className="text-sm text-slate-500 mt-3 leading-relaxed">
        {answer}
      </p>
    </details>
  );
}