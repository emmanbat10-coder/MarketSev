
"use client";

import React from "react";
import { Package, Heart } from "lucide-react";

interface StatisticsCardProps {
  products: number;
  favorites: number;
}

export default function StatisticsCard({
  products,
  favorites,
}: StatisticsCardProps) {
  return (
    <section className="mt-6 w-full rounded-2xl border border-gray-100 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <h2 className="mb-5 text-xl font-bold text-gray-900 dark:text-white">
        📊 Statistiques
      </h2>

      <div className="flex justify-around gap-4">
        <div className="flex min-w-0 flex-1 flex-col items-center">
          <div className="flex h-[55px] w-[55px] items-center justify-center rounded-full bg-green-100">
            <Package size={26} className="text-green-600" />
          </div>

          <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
            {products}
          </p>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Produits
          </p>
        </div>

        <div className="flex min-w-0 flex-1 flex-col items-center">
          <div className="flex h-[55px] w-[55px] items-center justify-center rounded-full bg-pink-100">
            <Heart size={26} className="text-pink-500" />
          </div>

          <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
            {favorites}
          </p>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Favoris
          </p>
        </div>
      </div>
    </section>
  );
}
