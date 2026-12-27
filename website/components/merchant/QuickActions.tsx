
"use client";

import React from "react";
import {
  PackagePlus,
  Package,
  Store,
  ChevronRight,
  ArrowUpRight,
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
      description: "Mettez un nouvel article en vente",
      icon: PackagePlus,
      onClick: onAddProduct,
      featured: true,
    },
    {
      title: "Mes produits",
      description: "Consultez et gérez vos annonces",
      icon: Package,
      onClick: onProducts,
      featured: false,
    },
    {
      title: "Ma boutique",
      description: "Accédez à votre vitrine en ligne",
      icon: Store,
      onClick: onStore,
      featured: false,
    },
  ];

  return (
    <section className="mt-6 w-full rounded-3xl bg-white p-5 shadow-[0_4px_24px_rgba(15,23,42,0.045)] sm:p-6">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            Actions rapides
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Gérez votre activité en quelques clics
          </p>
        </div>

        <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
          <ArrowUpRight size={21} strokeWidth={2.2} />
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {actions.map((action) => {
          const Icon = action.icon;

          return (
            <button
              key={action.title}
              type="button"
              onClick={action.onClick}
              className={`group flex min-h-[88px] w-full items-center gap-3 rounded-2xl p-4 text-left transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 ${
                action.featured
                  ? "bg-emerald-50 hover:bg-emerald-100"
                  : "bg-slate-50 hover:bg-slate-100"
              }`}
            >
              <span
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-105 ${
                  action.featured
                    ? "bg-emerald-500 text-white shadow-sm shadow-emerald-200"
                    : "bg-white text-emerald-600 shadow-sm"
                }`}
              >
                <Icon size={22} strokeWidth={2} />
              </span>

              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-slate-900">
                  {action.title}
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-slate-500">
                  {action.description}
                </span>
              </span>

              <ChevronRight
                size={19}
                className="shrink-0 text-slate-400 transition-all duration-200 group-hover:translate-x-1 group-hover:text-emerald-600"
              />
            </button>
          );
        })}
      </div>
    </section>
  );
}
