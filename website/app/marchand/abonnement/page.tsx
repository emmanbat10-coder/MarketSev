"use client";

import React, { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

type Subscription = {
  id?: number;
  plan?: string;
  status?: string;
  start_date?: string;
  end_date?: string;
  amount?: number;
  currency?: string;
  duration_months?: number;
};

type Settings = {
  id?: number;
  subscription_usd?: number;
  subscription_cdf?: number;
  subscription_duration_days?: number;
  notification_days_before?: number;
  airtel_money?: boolean;
  orange_money?: boolean;
  mpesa?: boolean;
  airtel_number?: string;
  orange_number?: string;
  mpesa_number?: string;
};

type Store = {
  id: number;
  nom_boutique?: string;
};

type Payment = {
  id: number;
  store_id?: number;
  subscription_id?: number | null;
  payment_method?: string;
  phone_number?: string;
  amount?: number;
  currency?: string;
  duration_months?: number;
  status?: string;
  payment_image?: string;
  created_at?: string;
};

const DURATION_OPTIONS = [
  { months: 1, label: "1 mois" },
  { months: 3, label: "3 mois" },
  { months: 6, label: "6 mois" },
  { months: 12, label: "12 mois" },
];

function formatNumber(value: number | undefined, currency: string) {
  if (value === undefined || Number.isNaN(value)) return "—";

  return `${new Intl.NumberFormat("fr-FR").format(value)} ${currency}`;
}

function formatDate(date?: string) {
  if (!date) return "—";

  const d = new Date(date);

  if (Number.isNaN(d.getTime())) return "—";

  return d.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function getDaysRemaining(endDate?: string) {
  if (!endDate) return 0;

  const end = new Date(`${endDate.slice(0, 10)}T00:00:00`);
  const today = new Date();

  const todayOnly = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );

  const difference = end.getTime() - todayOnly.getTime();

  return Math.ceil(difference / 86400000);
}

function getStatusLabel(status?: string) {
  switch (status) {
    case "pending":
      return "En attente";
    case "approved":
      return "Approuvé";
    case "rejected":
      return "Rejeté";
    case "paid":
      return "Payé";
    default:
      return status || "Inconnu";
  }
}

export default function AbonnementPage() {
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const [store, setStore] = useState<Store | null>(null);
  const [subscription, setSubscription] =
    useState<Subscription | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);

  const [durationMonths, setDurationMonths] = useState(1);
  const [currency, setCurrency] = useState<"USD" | "CDF">("USD");

  const [paymentMethod, setPaymentMethod] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");

  const [paymentFile, setPaymentFile] = useState<File | null>(null);

  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      setErrorMessage("");

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        window.location.href = "/connexion";
        return;
      }

      const { data: storeData, error: storeError } =
        await supabase
          .from("stores")
          .select("id, nom_boutique")
          .eq("user_id", user.id)
          .maybeSingle();

      if (storeError) {
        throw storeError;
      }

      if (!storeData) {
        setStore(null);
        setSubscription(null);
        setPayments([]);
      } else {
        setStore(storeData);

        const {
          data: subscriptionData,
          error: subscriptionError,
        } = await supabase
          .from("subscriptions")
          .select("*")
          .eq("store_id", storeData.id)
          .order("created_at", {
            ascending: false,
          })
          .limit(1);

        if (subscriptionError) {
          console.error(
            "Erreur récupération abonnement :",
            subscriptionError
          );
        }

        setSubscription(subscriptionData?.[0] ?? null);

        const { data: paymentsData, error: paymentsError } =
          await supabase
            .from("payments")
            .select("*")
            .eq("store_id", storeData.id)
            .order("created_at", {
              ascending: false,
            })
            .limit(20);

        if (paymentsError) {
          console.error(
            "Erreur récupération paiements :",
            paymentsError
          );
        }

        setPayments(paymentsData ?? []);
      }

      const {
        data: settingsData,
        error: settingsError,
      } = await supabase
        .from("platform_settings")
        .select(
          `
            id,
            subscription_usd,
            subscription_cdf,
            subscription_duration_days,
            notification_days_before,
            airtel_money,
            orange_money,
            mpesa,
            airtel_number,
            orange_number,
            mpesa_number
          `
        )
        .order("id", {
          ascending: true,
        })
        .limit(1)
        .maybeSingle();

      if (settingsError) {
        throw settingsError;
      }

      setSettings(settingsData);

      if (
        !settingsData?.airtel_money &&
        !settingsData?.orange_money &&
        !settingsData?.mpesa
      ) {
        setPaymentMethod("");
      }
    } catch (error) {
      console.error("Erreur chargement abonnement :", error);

      setErrorMessage(
        "Impossible de charger les informations d'abonnement."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const availableMethods = useMemo(() => {
    if (!settings) return [];

    const methods: {
      name: string;
      number?: string;
    }[] = [];

    if (settings.airtel_money) {
      methods.push({
        name: "Airtel Money",
        number: settings.airtel_number,
      });
    }

    if (settings.orange_money) {
      methods.push({
        name: "Orange Money",
        number: settings.orange_number,
      });
    }

    if (settings.mpesa) {
      methods.push({
        name: "M-Pesa Vodacom",
        number: settings.mpesa_number,
      });
    }

    return methods;
  }, [settings]);

  useEffect(() => {
    if (
      paymentMethod &&
      !availableMethods.some(
        (method) => method.name === paymentMethod
      )
    ) {
      setPaymentMethod("");
    }
  }, [availableMethods, paymentMethod]);

  const amount = useMemo(() => {
    if (!settings) return 0;

    const price =
      currency === "USD"
        ? Number(settings.subscription_usd ?? 0)
        : Number(settings.subscription_cdf ?? 0);

    return price * durationMonths;
  }, [settings, currency, durationMonths]);

  const daysRemaining = getDaysRemaining(
    subscription?.end_date
  );

  const subscriptionExpired =
    !!subscription?.end_date && daysRemaining < 0;

  const subscriptionExpiresToday =
    !!subscription?.end_date && daysRemaining === 0;

  const subscriptionActive =
    !!subscription &&
    !subscriptionExpired &&
    subscription.status !== "expired";

  const handleFileChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0] ?? null;

    if (!file) {
      setPaymentFile(null);
      return;
    }

    if (!file.type.startsWith("image/")) {
      setErrorMessage(
        "Veuillez sélectionner une image pour la preuve de paiement."
      );
      event.target.value = "";
      setPaymentFile(null);
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      setErrorMessage(
        "L'image est trop volumineuse. Taille maximale : 8 Mo."
      );
      event.target.value = "";
      setPaymentFile(null);
      return;
    }

    setErrorMessage("");
    setPaymentFile(file);
  };

  const submitPayment = async () => {
    setMessage("");
    setErrorMessage("");

    if (!store) {
      setErrorMessage(
        "Aucune boutique n'est associée à votre compte."
      );
      return;
    }

    if (!settings) {
      setErrorMessage(
        "Les paramètres d'abonnement ne sont pas disponibles."
      );
      return;
    }

    if (!paymentMethod) {
      setErrorMessage(
        "Veuillez sélectionner un moyen de paiement."
      );
      return;
    }

    if (!phoneNumber.trim()) {
      setErrorMessage(
        "Veuillez entrer le numéro utilisé pour le paiement."
      );
      return;
    }

    if (!paymentFile) {
      setErrorMessage(
        "Veuillez ajouter la preuve de paiement."
      );
      return;
    }

    if (amount <= 0) {
      setErrorMessage(
        "Le prix de l'abonnement n'est pas configuré correctement."
      );
      return;
    }

    try {
      setSending(true);

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        window.location.href = "/connexion";
        return;
      }

      const extension =
        paymentFile.name.split(".").pop()?.toLowerCase() ||
        "jpg";

      const safeExtension =
        extension.replace(/[^a-z0-9]/g, "") || "jpg";

      const filePath = `store_${store.id}_${Date.now()}.${safeExtension}`;

      const { error: uploadError } =
        await supabase.storage
          .from("paiements")
          .upload(filePath, paymentFile, {
            cacheControl: "3600",
            upsert: false,
            contentType: paymentFile.type || "image/jpeg",
          });

      if (uploadError) {
        throw uploadError;
      }

      const { data: publicUrlData } =
        supabase.storage
          .from("paiements")
          .getPublicUrl(filePath);

      const paymentImageUrl =
        publicUrlData.publicUrl;

      const paymentPayload = {
        store_id: store.id,

        subscription_id:
          subscription?.id ?? null,

        payment_method: paymentMethod,

        phone_number: phoneNumber.trim(),

        amount,

        currency,

        duration_months: durationMonths,

        status: "pending",

        payment_image: paymentImageUrl,
      };

      console.log(
        "DONNÉES PAYMENT :",
        paymentPayload
      );

      const { error: paymentError } =
        await supabase
          .from("payments")
          .insert(paymentPayload);

      if (paymentError) {
        throw paymentError;
      }

      setMessage(
        `Votre demande de paiement de ${formatNumber(
          amount,
          currency
        )} pour ${durationMonths} mois a été envoyée. Elle sera vérifiée par le Super Admin.`
      );

      setPhoneNumber("");
      setPaymentMethod("");
      setPaymentFile(null);

      const input =
        document.getElementById(
          "payment-proof"
        ) as HTMLInputElement | null;

      if (input) {
        input.value = "";
      }

      await loadData();
    } catch (error: any) {
      console.error(
        "Erreur envoi paiement :",
        error
      );

      setErrorMessage(
        error?.message ||
          "Impossible d'envoyer la demande de paiement. Vérifiez votre connexion et réessayez."
      );
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-green-500" />
          <p className="text-slate-600">
            Chargement de votre abonnement...
          </p>
        </div>
      </main>
    );
  }

  if (!store) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-12">
        <div className="mx-auto max-w-2xl rounded-3xl bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-3xl">
            🏪
          </div>

          <h1 className="text-2xl font-bold text-slate-900">
            Aucune boutique trouvée
          </h1>

          <p className="mt-3 text-slate-600">
            Votre compte marchand ne possède pas encore de
            boutique.
          </p>

          <button
            onClick={() =>
              (window.location.href = "/marchand/boutique")
            }
            className="mt-6 rounded-xl bg-green-500 px-6 py-3 font-semibold text-white transition hover:bg-green-600"
          >
            Gérer ma boutique
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        {/* HEADER */}
        <div className="mb-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <p className="mb-1 text-sm font-medium text-green-600">
                Espace marchand
              </p>

              <h1 className="text-3xl font-bold tracking-tight text-slate-900">
                Mon abonnement
              </h1>

              <p className="mt-2 text-slate-600">
                Gérez l'accès premium de votre boutique{" "}
                <span className="font-semibold text-slate-800">
                  {store.nom_boutique || ""}
                </span>
              </p>
            </div>

            <button
              onClick={() =>
                (window.location.href = "/marchand")
              }
              className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              ← Retour au tableau de bord
            </button>
          </div>
        </div>

        {/* ALERTS */}
        {message && (
          <div className="mb-6 rounded-2xl border border-green-200 bg-green-50 p-4 text-green-800">
            <div className="flex gap-3">
              <span className="text-xl">✓</span>
              <div>
                <p className="font-bold">
                  Demande envoyée
                </p>
                <p className="mt-1 text-sm">
                  {message}
                </p>
              </div>
            </div>
          </div>
        )}

        {errorMessage && (
          <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700">
            <div className="flex gap-3">
              <span className="text-xl">!</span>
              <div>
                <p className="font-bold">
                  Une erreur est survenue
                </p>
                <p className="mt-1 text-sm">
                  {errorMessage}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* CURRENT SUBSCRIPTION */}
        <section className="mb-8 overflow-hidden rounded-3xl bg-slate-900 p-6 text-white shadow-lg sm:p-8">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="mb-3 flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-green-500 text-2xl">
                  ★
                </div>

                <div>
                  <p className="text-sm text-slate-400">
                    Abonnement actuel
                  </p>

                  <h2 className="text-2xl font-bold">
                    {subscription
                      ? subscription.plan ||
                        "Premium"
                      : "Aucun abonnement"}
                  </h2>
                </div>
              </div>

              {subscription ? (
                <div className="space-y-2 text-sm text-slate-300">
                  <p>
                    Début :{" "}
                    <span className="font-semibold text-white">
                      {formatDate(
                        subscription.start_date
                      )}
                    </span>
                  </p>

                  <p>
                    Expiration :{" "}
                    <span className="font-semibold text-white">
                      {formatDate(
                        subscription.end_date
                      )}
                    </span>
                  </p>

                  {subscription.duration_months && (
                    <p>
                      Durée :{" "}
                      <span className="font-semibold text-white">
                        {subscription.duration_months} mois
                      </span>
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-slate-400">
                  Vous n'avez pas encore d'abonnement
                  actif.
                </p>
              )}
            </div>

            <div className="rounded-3xl bg-white/10 p-6 text-center lg:min-w-[230px]">
              {subscriptionActive ? (
                <>
                  <p className="text-sm text-slate-400">
                    Temps restant
                  </p>

                  <p className="mt-2 text-4xl font-bold">
                    {daysRemaining}
                  </p>

                  <p className="text-slate-300">
                    {daysRemaining === 1
                      ? "jour"
                      : "jours"}
                  </p>

                  <div className="mt-4 inline-flex rounded-full bg-green-500/20 px-4 py-2 text-sm font-semibold text-green-300">
                    Abonnement actif
                  </div>
                </>
              ) : subscriptionExpiresToday ? (
                <>
                  <p className="text-3xl font-bold text-amber-300">
                    Aujourd'hui
                  </p>

                  <p className="mt-2 text-sm text-slate-300">
                    Votre abonnement expire aujourd'hui.
                  </p>
                </>
              ) : (
                <>
                  <p className="text-3xl font-bold text-red-300">
                    Expiré
                  </p>

                  <p className="mt-2 text-sm text-slate-300">
                    Renouvelez votre abonnement pour
                    continuer.
                  </p>
                </>
              )}
            </div>
          </div>
        </section>

        {/* SUBSCRIPTION OFFER */}
        <section className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-3xl bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-7">
              <p className="text-sm font-semibold uppercase tracking-wider text-green-600">
                Premium marchand
              </p>

              <h2 className="mt-2 text-2xl font-bold text-slate-900">
                Renouveler mon abonnement
              </h2>

              <p className="mt-2 text-slate-600">
                Choisissez la durée, votre devise et votre
                moyen de paiement.
              </p>
            </div>

            {/* DURATION */}
            <div className="mb-7">
              <label className="mb-3 block text-sm font-bold text-slate-800">
                Durée
              </label>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {DURATION_OPTIONS.map((option) => {
                  const selected =
                    durationMonths === option.months;

                  return (
                    <button
                      key={option.months}
                      type="button"
                      onClick={() =>
                        setDurationMonths(
                          option.months
                        )
                      }
                      className={`rounded-2xl border-2 px-3 py-4 text-sm font-bold transition ${
                        selected
                          ? "border-green-500 bg-green-50 text-green-700"
                          : "border-slate-200 bg-white text-slate-700 hover:border-green-300"
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* CURRENCY */}
            <div className="mb-7">
              <label className="mb-3 block text-sm font-bold text-slate-800">
                Devise
              </label>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setCurrency("USD")}
                  className={`rounded-2xl border-2 p-4 text-left transition ${
                    currency === "USD"
                      ? "border-green-500 bg-green-50"
                      : "border-slate-200 hover:border-green-300"
                  }`}
                >
                  <p className="font-bold text-slate-900">
                    USD
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    {formatNumber(
                      settings?.subscription_usd,
                      "USD"
                    )}{" "}
                    / mois
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setCurrency("CDF")}
                  className={`rounded-2xl border-2 p-4 text-left transition ${
                    currency === "CDF"
                      ? "border-green-500 bg-green-50"
                      : "border-slate-200 hover:border-green-300"
                  }`}
                >
                  <p className="font-bold text-slate-900">
                    CDF
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    {formatNumber(
                      settings?.subscription_cdf,
                      "CDF"
                    )}{" "}
                    / mois
                  </p>
                </button>
              </div>
            </div>

            {/* TOTAL */}
            <div className="mb-7 rounded-3xl bg-slate-900 p-6 text-white">
              <p className="text-sm text-slate-400">
                Montant à payer
              </p>

              <p className="mt-2 text-4xl font-bold">
                {formatNumber(
                  amount,
                  currency
                )}
              </p>

              <p className="mt-2 text-sm text-slate-400">
                {durationMonths}{" "}
                {durationMonths === 1
                  ? "mois"
                  : "mois"}{" "}
                d'abonnement
              </p>
            </div>

            {/* PAYMENT METHOD */}
            <div className="mb-7">
              <label className="mb-3 block text-sm font-bold text-slate-800">
                Moyen de paiement
              </label>

              {availableMethods.length === 0 ? (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                  Aucun moyen de paiement n'est
                  actuellement activé.
                </div>
              ) : (
                <div className="space-y-3">
                  {availableMethods.map((method) => {
                    const selected =
                      paymentMethod ===
                      method.name;

                    return (
                      <button
                        key={method.name}
                        type="button"
                        onClick={() => { setPaymentMethod(method.name); setPhoneNumber(method.number ?? ""); }}
                        className={`w-full rounded-2xl border-2 p-4 text-left transition ${
                          selected
                            ? "border-green-500 bg-green-50"
                            : "border-slate-200 hover:border-green-300"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-4">
                          <div className="flex min-w-0 items-center gap-3">
                            <img
                              src={method.name.includes("Airtel") ? "/images/payment/airtel.png" : method.name.includes("Orange") ? "/images/payment/orange.jpg" : "/images/payment/mpesa.png"}
                              alt={method.name}
                              className="h-11 w-11 shrink-0 rounded-lg object-contain"
                            />
                            <div>
                            <p className="font-bold text-slate-900">
                              {method.name}
                            </p>

                            {selected && method.number && (
                              <p className="mt-1 text-sm text-slate-500">
                                Numéro utilisé pour le paiement :{" "}
                                <span className="font-semibold">
                                  {method.number}
                                </span>
                              </p>
                            )}
                            </div>
                          </div>

                          <div
                            className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${
                              selected
                                ? "border-green-500 bg-green-500 text-white"
                                : "border-slate-300"
                            }`}
                          >
                            {selected && "✓"}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* PHONE */}
            <div className="mb-7">
              <label
                htmlFor="phone"
                className="mb-3 block text-sm font-bold text-slate-800"
              >
                Numéro utilisé pour le paiement
              </label>

              <input
                id="phone"
                type="tel"
                value={phoneNumber}
                onChange={(event) =>
                  setPhoneNumber(
                    event.target.value
                  )
                }
                placeholder="+243..."
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-4 text-slate-900 outline-none transition focus:border-green-500 focus:ring-4 focus:ring-green-100"
              />
            </div>

            {/* PROOF */}
            <div className="mb-7">
              <label
                htmlFor="payment-proof"
                className="mb-3 block text-sm font-bold text-slate-800"
              >
                Preuve de paiement
              </label>

              <label
                htmlFor="payment-proof"
                className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-8 text-center transition hover:border-green-400 hover:bg-green-50"
              >
                <div className="mb-3 text-3xl">
                  📷
                </div>

                <p className="font-semibold text-slate-800">
                  {paymentFile
                    ? paymentFile.name
                    : "Ajouter une capture ou photo"}
                </p>

                <p className="mt-1 text-sm text-slate-500">
                  Image uniquement, maximum 8 Mo
                </p>

                <input
                  id="payment-proof"
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>

            {/* SUBMIT */}
            <button
              type="button"
              disabled={
                sending ||
                availableMethods.length === 0
              }
              onClick={submitPayment}
              className="w-full rounded-2xl bg-green-500 px-6 py-4 font-bold text-white shadow-sm transition hover:bg-green-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {sending
                ? "Envoi en cours..."
                : `Envoyer la demande — ${formatNumber(
                    amount,
                    currency
                  )}`}
            </button>

            <p className="mt-4 text-center text-xs leading-5 text-slate-500">
              Après l'envoi, votre paiement sera vérifié
              par l'administration avant l'activation ou
              le renouvellement de votre abonnement.
            </p>
          </div>

          {/* RIGHT SIDE */}
          <div className="space-y-6">
            {/* INFO */}
            <div className="rounded-3xl bg-white p-6 shadow-sm sm:p-7">
              <h3 className="text-xl font-bold text-slate-900">
                Comment ça marche ?
              </h3>

              <div className="mt-6 space-y-5">
                {[
                  {
                    number: "1",
                    title: "Choisissez votre durée",
                    text: "Sélectionnez 1, 3, 6 ou 12 mois.",
                  },
                  {
                    number: "2",
                    title: "Effectuez le paiement",
                    text: "Utilisez le moyen de paiement affiché.",
                  },
                  {
                    number: "3",
                    title: "Ajoutez la preuve",
                    text: "Envoyez la capture ou la photo de votre paiement.",
                  },
                  {
                    number: "4",
                    title: "Attendez la vérification",
                    text: "L'administration vérifie votre demande.",
                  },
                ].map((item) => (
                  <div
                    key={item.number}
                    className="flex gap-4"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-100 font-bold text-green-700">
                      {item.number}
                    </div>

                    <div>
                      <p className="font-bold text-slate-900">
                        {item.title}
                      </p>

                      <p className="mt-1 text-sm leading-5 text-slate-500">
                        {item.text}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* SETTINGS */}
            {settings && (
              <div className="rounded-3xl bg-white p-6 shadow-sm sm:p-7">
                <h3 className="text-xl font-bold text-slate-900">
                  Informations
                </h3>

                <div className="mt-5 space-y-4">
                  <div className="flex justify-between gap-4 border-b border-slate-100 pb-4">
                    <span className="text-sm text-slate-500">
                      Prix USD
                    </span>

                    <span className="font-bold text-slate-900">
                      {formatNumber(
                        settings.subscription_usd,
                        "USD"
                      )}
                    </span>
                  </div>

                  <div className="flex justify-between gap-4 border-b border-slate-100 pb-4">
                    <span className="text-sm text-slate-500">
                      Prix CDF
                    </span>

                    <span className="font-bold text-slate-900">
                      {formatNumber(
                        settings.subscription_cdf,
                        "CDF"
                      )}
                    </span>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="text-sm text-slate-500">
                      Durée de référence
                    </span>

                    <span className="font-bold text-slate-900">
                      {settings.subscription_duration_days ??
                        30}{" "}
                      jours
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* PAYMENT HISTORY */}
        <section className="mt-8 rounded-3xl bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-slate-900">
              Mes demandes de paiement
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Historique des paiements envoyés pour votre
              boutique.
            </p>
          </div>

          {payments.length === 0 ? (
            <div className="rounded-2xl bg-slate-50 p-8 text-center">
              <p className="font-semibold text-slate-700">
                Aucune demande de paiement
              </p>

              <p className="mt-1 text-sm text-slate-500">
                Vos prochaines demandes apparaîtront ici.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-sm text-slate-500">
                    <th className="px-3 py-3 font-semibold">
                      Date
                    </th>

                    <th className="px-3 py-3 font-semibold">
                      Durée
                    </th>

                    <th className="px-3 py-3 font-semibold">
                      Montant
                    </th>

                    <th className="px-3 py-3 font-semibold">
                      Paiement
                    </th>

                    <th className="px-3 py-3 font-semibold">
                      Statut
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {payments.map((payment) => {
                    const status =
                      payment.status || "";

                    const statusClass =
                      status === "approved" ||
                      status === "paid"
                        ? "bg-green-100 text-green-700"
                        : status === "rejected"
                        ? "bg-red-100 text-red-700"
                        : "bg-amber-100 text-amber-700";

                    return (
                      <tr
                        key={payment.id}
                        className="border-b border-slate-100 last:border-0"
                      >
                        <td className="px-3 py-4 text-sm text-slate-700">
                          {formatDate(
                            payment.created_at
                          )}
                        </td>

                        <td className="px-3 py-4 text-sm font-semibold text-slate-800">
                          {payment.duration_months ||
                            "—"}{" "}
                          mois
                        </td>

                        <td className="px-3 py-4 text-sm font-bold text-slate-900">
                          {formatNumber(
                            payment.amount,
                            payment.currency ||
                              ""
                          )}
                        </td>

                        <td className="px-3 py-4 text-sm text-slate-700">
                          <div>
                            <p className="font-semibold">
                              {payment.payment_method ||
                                "—"}
                            </p>

                            <p className="text-xs text-slate-500">
                              {payment.phone_number ||
                                "—"}
                            </p>
                          </div>
                        </td>

                        <td className="px-3 py-4">
                          <span
                            className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${statusClass}`}
                          >
                            {getStatusLabel(
                              payment.status
                            )}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}