
"use client";

import React from "react";
import {
  Store,
  MapPin,
  Pencil,
  ShieldCheck,
  Copy,
  Share2,
  ArrowUpRight,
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
    <section className="relative w-full overflow-hidden rounded-[28px] bg-white p-5 shadow-[0_8px_35px_rgba(15,23,42,0.055)] sm:p-7">
      {/* DÉCORATION SUPÉRIEURE */}
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-400 via-green-500 to-emerald-300" />

      <div className="relative flex flex-col items-center text-center">
        {/* LOGO */}
        <div className="relative mb-4">
          <div className="h-[126px] w-[126px] rounded-full bg-gradient-to-br from-emerald-100 to-green-50 p-[5px] shadow-[0_6px_20px_rgba(16,185,129,0.12)] sm:h-[140px] sm:w-[140px]">
            <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-white">
              {storeImage ? (
                <img
                  src={String(storeImage)}
                  alt={`Logo de ${storeName}`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Store
                  size={48}
                  strokeWidth={1.5}
                  className="text-emerald-500"
                />
              )}
            </div>
          </div>

          <div className="absolute bottom-1 right-0 flex h-9 w-9 items-center justify-center rounded-full border-[3px] border-white bg-emerald-500 shadow-md">
            <ShieldCheck
              size={17}
              strokeWidth={2.5}
              className="text-white"
            />
          </div>
        </div>

        {/* IDENTITÉ */}
        <h2 className="max-w-full break-words text-[24px] font-extrabold tracking-tight text-slate-900 sm:text-[28px]">
          {storeName}
        </h2>

        <div className="mt-2 inline-flex items-center gap-2 rounded-full bg-slate-50 px-4 py-2">
          <MapPin
            size={15}
            strokeWidth={2.2}
            className="shrink-0 text-emerald-600"
          />
          <span className="max-w-[250px] truncate text-[13px] font-semibold text-slate-600">
            {storeCity}
          </span>
        </div>

        {/* MESSAGE */}
        <div className="mt-6 w-full rounded-2xl bg-gradient-to-br from-emerald-50 to-green-50/60 px-5 py-5">
          <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm">
            <Store size={18} strokeWidth={2} />
          </div>

          <p className="mt-3 text-[15px] font-bold text-slate-900">
            Bienvenue sur votre espace commerçant
          </p>

          <p className="mx-auto mt-2 max-w-sm text-[13px] leading-6 text-slate-500">
            Gérez votre boutique, présentez vos produits et développez votre
            activité avec Marchiva.
          </p>
        </div>

        {/* MODIFICATION */}
        <button
          type="button"
          onClick={onEdit}
          className="mt-5 flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-2xl bg-emerald-500 px-5 py-3 text-sm font-bold text-white shadow-[0_5px_15px_rgba(34,197,94,0.20)] transition duration-200 hover:bg-emerald-600 hover:shadow-[0_7px_20px_rgba(34,197,94,0.25)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
        >
          <Pencil size={17} strokeWidth={2.3} />
          Modifier ma boutique
          <ArrowUpRight size={16} className="ml-auto opacity-75" />
        </button>

        {/* PARTAGE */}
        <div className="mt-7 w-full">
          <div className="mb-4 flex items-center justify-between">
            <div className="text-left">
              <p className="text-sm font-bold text-slate-900">
                Faites découvrir votre boutique
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Partagez votre vitrine avec vos clients.
              </p>
            </div>

            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Share2 size={18} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* COPIER */}
            <button
              type="button"
              onClick={onCopyLink}
              disabled={!hasStore || !onCopyLink}
              className="flex min-h-[49px] min-w-0 items-center justify-center gap-2 rounded-2xl bg-emerald-50 px-2 py-3 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
            >
              <Copy size={16} className="shrink-0" />
              <span>Copier le lien</span>
            </button>

            {/* PARTAGER */}
            <button
              type="button"
              onClick={onShare}
              disabled={!hasStore || !onShare}
              className="flex min-h-[49px] min-w-0 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-2 py-3 text-xs font-bold text-white shadow-[0_4px_12px_rgba(34,197,94,0.16)] transition hover:bg-emerald-600 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
            >
              <Share2 size={16} className="shrink-0" />
              <span>Partager</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
