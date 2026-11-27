
"use client";

import React from "react";
import {
  PackagePlus,
  Package,
  Store,
  ChevronRight,
} from "lucide-react";

interface QuickActionsProps {
  onAddProduct: () => void;
  onProducts: () => void;
  onStore: () => void;
}

export default function QuickActions({
  onAddProduct,
  onProducts,
  onStore,
}: QuickActionsProps) {
  const actions = [
    {
      title: "Ajouter un produit",
      description: "Publier un nouveau produit",
      icon: PackagePlus,
      onClick: onAddProduct,
    },
    {
      title: "Mes produits",
      description: "Gérer mes annonces",
      icon: Package,
      onClick: onProducts,
    },
    {
      title: "Ma boutique",
      description: "Voir ma boutique en ligne",
      icon: Store,
      onClick: onStore,
    },
  ];

  return (
    <section className="mt-6 w-full rounded-2xl border border-gray-100 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <h2 className="mb-4 text-xl font-bold text-gray-900 dark:text-white">
        ⚡ Actions rapides
      </h2>

      <div className="space-y-3">
        {actions.map((action) => {
          const Icon = action.icon;

          return (
            <button
              key={action.title}
              type="button"
              onClick={action.onClick}
              className="flex min-h-[76px] w-full items-center gap-3 rounded-xl border border-gray-100 p-3 text-left transition hover:border-green-200 hover:bg-green-50 focus:outline-none focus:ring-2 focus:ring-green-500 dark:border-gray-800 dark:hover:bg-gray-800"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-green-100 text-green-600">
                <Icon size={23} />
              </span>

              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-gray-900 dark:text-white">
                  {action.title}
                </span>
                <span className="mt-1 block text-sm text-gray-500 dark:text-gray-400">
                  {action.description}
                </span>
              </span>

              <ChevronRight
                size={20}
                className="shrink-0 text-gray-400"
              />
            </button>
          );
        })}
      </div>
    </section>
  );
}
