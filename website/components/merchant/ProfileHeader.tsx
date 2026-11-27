
"use client";

import React from "react";
import {
  Store,
  MapPin,
  Pencil,
  ShieldCheck,
  Copy,
  Share2,
} from "lucide-react";

interface ProfileHeaderProps {
  store: any;
  onEdit: () => void;
  onCopyLink?: () => void;
  onShare?: () => void;
}

export default function ProfileHeader({
  store,
  onEdit,
  onCopyLink,
  onShare,
}: ProfileHeaderProps) {
  const storeImage =
    store?.image ||
    store?.image_url ||
    store?.logo ||
    store?.photo ||
    null;

  const storeName = store?.nom_boutique || "Ma boutique";
  const storeCity = store?.ville || "RDC";
  const hasStore = Boolean(store?.id);

  return (
    <section className="w-full rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-900 sm:p-5">
      <div className="flex flex-col items-center text-center">

        {/* LOGO DE LA BOUTIQUE */}
        <div className="relative flex h-32 w-32 items-center justify-center rounded-full border-4 border-green-100 bg-green-50 p-1 dark:border-green-900 dark:bg-green-950 sm:h-36 sm:w-36">
          <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full border-2 border-white bg-green-100 dark:border-gray-800 dark:bg-gray-800">
            {storeImage ? (
              <img
                src={String(storeImage)}
                alt={`Logo de ${storeName}`}
                className="h-full w-full object-cover"
              />
            ) : (
              <Store
                size={48}
                strokeWidth={1.7}
                className="text-green-600"
              />
            )}
          </div>

          <div className="absolute bottom-1 right-0 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-green-600 dark:border-gray-900">
            <ShieldCheck size={15} className="text-white" />
          </div>
        </div>

        {/* NOM DE LA BOUTIQUE */}
        <h2 className="mt-3 max-w-full break-words text-xl font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-2xl">
          {storeName}
        </h2>

        {/* LOCALISATION */}
        <div className="mt-2 flex max-w-full items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1.5 dark:bg-gray-800">
          <MapPin
            size={15}
            className="shrink-0 text-gray-500 dark:text-gray-400"
          />
          <span className="truncate text-sm font-medium text-gray-600 dark:text-gray-300">
            {storeCity}
          </span>
        </div>

        {/* MESSAGE DE BIENVENUE */}
        <div className="mt-4 w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 dark:border-gray-700 dark:bg-gray-800">
          <p className="text-sm font-bold text-gray-900 dark:text-white">
            Bienvenue sur votre espace commerçant
          </p>
          <p className="mt-1 text-xs leading-relaxed text-gray-500 dark:text-gray-400">
            Gérez votre boutique et vos produits facilement.
          </p>
        </div>

        {/* MODIFIER LA BOUTIQUE */}
        <button
          type="button"
          onClick={onEdit}
          className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-green-700 active:scale-[0.99]"
        >
          <Pencil size={17} />
          Modifier ma boutique
        </button>

        {/* ACTIONS DE PARTAGE */}
        <div className="mt-5 w-full">
          <p className="mb-3 text-left text-xs text-gray-500 dark:text-gray-400">
            Partagez votre boutique avec vos clients.
          </p>

          <div className="grid grid-cols-2 gap-2">
            {/* COPIER LE LIEN */}
            <button
              type="button"
              onClick={onCopyLink}
              disabled={!hasStore || !onCopyLink}
              className="flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-xl border border-green-200 bg-green-50 px-2 py-2 text-xs font-bold text-green-800 transition hover:bg-green-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-green-800 dark:bg-green-950 dark:text-green-300 dark:hover:bg-green-900 sm:text-sm"
            >
              <Copy size={16} className="shrink-0" />
              <span>Copier le lien</span>
            </button>

            {/* PARTAGER */}
            <button
              type="button"
              onClick={onShare}
              disabled={!hasStore || !onShare}
              className="flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-xl bg-green-700 px-2 py-2 text-xs font-bold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
            >
              <Share2 size={16} className="shrink-0" />
              <span>Partager ma boutique</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
