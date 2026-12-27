
"use client";

import React from "react";
import {
  UserRound,
  CircleHelp,
  FileText,
  ShieldCheck,
  Info,
  ChevronRight,
  Settings2,
} from "lucide-react";

interface SettingsSectionProps {
  onEdit: () => void;
  onLanguage: () => void;
  onDarkMode: () => void;
  onNotifications: () => void;
  onHelp: () => void;
  onTerms: () => void;
  onPrivacy: () => void;
  onAbout: () => void;
}

export default function SettingsSection({
  onEdit,
  onHelp,
  onTerms,
  onPrivacy,
  onAbout,
}: SettingsSectionProps) {
  const sections = [
    {
      title: "Modifier le profil",
      description: "Gérez les informations de votre boutique",
      icon: UserRound,
      onClick: onEdit,
      color: "text-emerald-600",
      background: "bg-emerald-50",
    },
    {
      title: "Aide et assistance",
      description: "Trouvez des réponses à vos questions",
      icon: CircleHelp,
      onClick: onHelp,
      color: "text-blue-600",
      background: "bg-blue-50",
    },
    {
      title: "Conditions d'utilisation",
      description: "Consultez les règles d'utilisation",
      icon: FileText,
      onClick: onTerms,
      color: "text-violet-600",
      background: "bg-violet-50",
    },
    {
      title: "Confidentialité",
      description: "Découvrez comment vos données sont protégées",
      icon: ShieldCheck,
      onClick: onPrivacy,
      color: "text-teal-600",
      background: "bg-teal-50",
    },
    {
      title: "À propos de Marchiva",
      description: "En savoir plus sur notre plateforme",
      icon: Info,
      onClick: onAbout,
      color: "text-orange-600",
      background: "bg-orange-50",
    },
  ];

  return (
    <section className="mb-6 mt-5 w-full rounded-[24px] border border-slate-100 bg-white p-5 shadow-[0_4px_20px_rgba(15,23,42,0.045)] sm:p-6">

      {/* EN-TÊTE */}
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-[17px] font-extrabold tracking-tight text-slate-900">
            Paramètres
          </h2>
          <p className="mt-1 text-[12px] text-slate-500">
            Gérez votre compte et vos préférences
          </p>
        </div>

        <div className="flex h-10 w-10 items-center justify-center rounded-[13px] bg-emerald-50">
          <Settings2
            size={20}
            strokeWidth={2.2}
            className="text-emerald-600"
          />
        </div>
      </div>

      {/* LISTE DES PARAMÈTRES */}
      <div className="space-y-1">
        {sections.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.title}
              type="button"
              onClick={item.onClick}
              className="group flex min-h-[72px] w-full items-center gap-3 rounded-[16px] px-2.5 py-3 text-left transition-all duration-200 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 active:scale-[0.99]"
            >
              {/* ICÔNE */}
              <span
                className={`flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[14px] ${item.background}`}
              >
                <Icon
                  size={21}
                  strokeWidth={2}
                  className={item.color}
                />
              </span>

              {/* TEXTE */}
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-bold text-slate-800">
                  {item.title}
                </span>

                <span className="mt-1 block text-[11px] leading-[17px] text-slate-500">
                  {item.description}
                </span>
              </span>

              {/* FLÈCHE */}
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors group-hover:bg-white">
                <ChevronRight
                  size={19}
                  strokeWidth={2}
                  className="text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-emerald-600"
                />
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
