
"use client";

import React from "react";
import {
  UserRound,
  CircleHelp,
  FileText,
  ShieldCheck,
  Info,
  ChevronRight,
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
      icon: UserRound,
      onClick: onEdit,
    },
    {
      title: "Aide",
      icon: CircleHelp,
      onClick: onHelp,
    },
    {
      title: "Conditions d'utilisation",
      icon: FileText,
      onClick: onTerms,
    },
    {
      title: "Confidentialité",
      icon: ShieldCheck,
      onClick: onPrivacy,
    },
    {
      title: "À propos de MARCHIVA",
      icon: Info,
      onClick: onAbout,
    },
  ];

  return (
    <section className="mb-6 mt-6 w-full rounded-2xl border border-gray-100 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <h2 className="mb-4 text-xl font-bold text-gray-900 dark:text-white">
        ⚙️ Paramètres
      </h2>

      <div className="divide-y divide-gray-100 dark:divide-gray-800">
        {sections.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.title}
              type="button"
              onClick={item.onClick}
              className="flex min-h-[58px] w-full items-center gap-3 py-3 text-left transition hover:bg-green-50 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-green-500 dark:hover:bg-gray-800"
            >
              <Icon
                size={22}
                className="shrink-0 text-green-600"
              />

              <span className="min-w-0 flex-1 text-sm font-medium text-gray-800 dark:text-gray-100">
                {item.title}
              </span>

              <ChevronRight
                size={19}
                className="shrink-0 text-gray-400"
              />
            </button>
          );
        })}
      </div>
    </section>
  );
}
