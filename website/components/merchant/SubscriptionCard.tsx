"use client";

import React from "react";

type Subscription = {
  status?: string;
  plan?: string;
  end_date?: string;
};

type SubscriptionCardProps = {
  subscription: Subscription | null;
  onPress: () => void;
};

export default function SubscriptionCard({
  subscription,
  onPress,
}: SubscriptionCardProps) {
  const endDate = subscription?.end_date
    ? new Date(subscription.end_date)
    : null;

  const validDate =
    endDate && !Number.isNaN(endDate.getTime());

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const remainingDays =
    validDate && endDate
      ? Math.ceil(
          (new Date(
            endDate.getFullYear(),
            endDate.getMonth(),
            endDate.getDate()
          ).getTime() - today.getTime()) / 86400000
        )
      : null;

  const isActive =
    !!subscription &&
    subscription.status !== "expired" &&
    (remainingDays === null || remainingDays >= 0);

  const statusLabel = !subscription
    ? "Aucun abonnement"
    : !isActive
    ? "Abonnement expiré"
    : subscription.status === "pending"
    ? "Paiement en attente"
    : "Abonnement actif";

  const statusColor = !subscription
    ? "text-slate-500 bg-slate-100"
    : !isActive
    ? "text-red-700 bg-red-50"
    : subscription.status === "pending"
    ? "text-amber-700 bg-amber-50"
    : "text-green-700 bg-green-50";

  return (
    <button
      type="button"
      onClick={onPress}
      className="flex w-full items-center gap-4 rounded-[20px] border border-green-200 bg-white p-4 text-left shadow-sm transition hover:border-green-400 hover:shadow-md"
    >
      <div className="flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-2xl bg-green-50 text-2xl">
        💳
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-base font-black text-slate-900">
          Mon abonnement
        </p>

        <span
          className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${statusColor}`}
        >
          {statusLabel}
        </span>

        {validDate && endDate && (
          <p className="mt-2 text-xs text-slate-500">
            Expiration :{" "}
            {endDate.toLocaleDateString("fr-FR")}
          </p>
        )}

        {isActive && remainingDays !== null && (
          <p className="mt-1 text-xs text-slate-500">
            {remainingDays === 0
              ? "Dernier jour"
              : remainingDays === 1
              ? "1 jour restant"
              : remainingDays > 1
              ? `${remainingDays} jours restants`
              : ""}
          </p>
        )}

        <p className="mt-2 text-sm font-semibold text-green-700">
          Voir les détails et payer
        </p>
      </div>

      <span
        aria-hidden="true"
        className="shrink-0 text-2xl font-light text-green-600"
      >
        ›
      </span>
    </button>
  );
}