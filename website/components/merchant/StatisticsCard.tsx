
"use client";

import React from "react";
import { Package, Heart, TrendingUp } from "lucide-react";

interface StatisticsCardProps {
  products: number;
  favorites: number;
}

export default function StatisticsCard({
  products,
  favorites,
}: StatisticsCardProps) {
  return (
    <section className="mt-5 w-full rounded-[24px] border border-slate-100 bg-white p-5 shadow-[0_4px_20px_rgba(15,23,42,0.045)] sm:p-6">

      {/* EN-TÊTE */}
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-[17px] font-extrabold tracking-tight text-slate-900">
            Statistiques
          </h2>
          <p className="mt-1 text-[12px] text-slate-500">
            Aperçu de votre boutique
          </p>
        </div>

        <div className="flex h-10 w-10 items-center justify-center rounded-[13px] bg-emerald-50">
          <TrendingUp size={20} strokeWidth={2.2} className="text-emerald-600" />
        </div>
      </div>

      {/* INDICATEURS */}
      <div className="grid grid-cols-2 gap-3">

        {/* PRODUITS */}
        <div className="rounded-[18px] bg-emerald-50/70 p-4">
          <div className="flex h-[43px] w-[43px] items-center justify-center rounded-[13px] bg-white shadow-sm">
            <Package
              size={22}
              strokeWidth={2.1}
              className="text-emerald-600"
            />
          </div>

          <p className="mt-4 text-[27px] font-extrabold leading-none tracking-tight text-slate-900">
            {products}
          </p>

          <p className="mt-2 text-[12px] font-semibold text-slate-500">
            Produits publiés
          </p>
        </div>

        {/* FAVORIS */}
        <div className="rounded-[18px] bg-pink-50/80 p-4">
          <div className="flex h-[43px] w-[43px] items-center justify-center rounded-[13px] bg-white shadow-sm">
            <Heart
              size={22}
              strokeWidth={2.1}
              className="text-pink-500"
            />
          </div>

          <p className="mt-4 text-[27px] font-extrabold leading-none tracking-tight text-slate-900">
            {favorites}
          </p>

          <p className="mt-2 text-[12px] font-semibold text-slate-500">
            Abonnés à la boutique
          </p>
        </div>

      </div>
    </section>
  );
}
