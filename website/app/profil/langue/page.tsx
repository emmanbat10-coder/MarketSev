"use client";

import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Globe,
  Check,
} from "lucide-react";

export default function LanguePage() {
  const router = useRouter();

  function selectLanguage(language: string) {
    localStorage.setItem("marketsev_language", language);

    if (language === "Français") {
      alert("La langue française est sélectionnée.");
    } else {
      alert(`${language} sera disponible prochainement.`);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6">

        <button
          onClick={() => router.back()}
          className="w-11 h-11 rounded-full bg-white border border-slate-200 flex items-center justify-center shadow-sm"
        >
          <ArrowLeft className="w-5 h-5 text-slate-800" />
        </button>

        <div className="flex items-center gap-4 mt-7 mb-8">
          <div className="w-14 h-14 rounded-2xl bg-blue-100 flex items-center justify-center">
            <Globe className="w-7 h-7 text-blue-600" />
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Langue
            </h1>

            <p className="text-slate-500">
              Choisissez la langue de MARCHIVA.
            </p>
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">

          <LanguageOption
            name="Français"
            selected={true}
            onClick={() => selectLanguage("Français")}
          />

          <LanguageOption
            name="English"
            selected={false}
            onClick={() => selectLanguage("English")}
          />

        </div>

      </div>
    </main>
  );
}

function LanguageOption({
  name,
  selected,
  onClick,
}: {
  name: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center justify-between p-5 border-b border-slate-100 hover:bg-slate-50 transition text-left"
    >
      <span className="font-semibold text-slate-800">
        {name}
      </span>

      {selected && (
        <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
          <Check className="w-5 h-5 text-green-600" />
        </div>
      )}
    </button>
  );
}