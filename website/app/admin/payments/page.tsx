"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  Eye,
  FileImage,
  Loader2,
  RefreshCw,
  Search,
  XCircle,
  X,
} from "lucide-react";
import { supabase } from "../../../lib/supabase";

type PaymentStatus = "pending" | "approved" | "rejected" | string;

type Payment = {
  id: number;
  store_id: number | null;
  amount: number | null;
  amount_usd: number | null;
  amount_cdf: number | null;
  currency: string | null;
  status: PaymentStatus | null;
  payment_method: string | null;
  transaction_id: string | null;
  reference: string | null;
  proof_image: string | null;
  proof_url: string | null;
  created_at: string | null;
  updated_at: string | null;
  period_days: number | null;
  duration_days: number | null;
};

type StoreData = {
  id: number;
  nom_boutique: string | null;
  user_id: string | null;
};

type PaymentWithStore = Payment & {
  store?: StoreData | null;
};

type UserRole = "admin" | "super_admin";

function getErrorMessage(error: unknown): string {
  if (!error) return "Erreur inconnue";

  if (typeof error === "string") return error;

  if (typeof error === "object") {
    const err = error as {
      message?: string;
      details?: string;
      hint?: string;
      code?: string;
    };

    return [
      err.message,
      err.details,
      err.hint,
      err.code ? `Code: ${err.code}` : null,
    ]
      .filter(Boolean)
      .join(" | ") || "Erreur inconnue";
  }

  return "Erreur inconnue";
}

function formatMoney(value: number | null, currency = "") {
  if (value === null || value === undefined) return "—";

  return `${new Intl.NumberFormat("fr-FR").format(value)}${
    currency ? ` ${currency}` : ""
  }`;
}

function formatDate(value: string | null) {
  if (!value) return "—";

  try {
    return new Intl.DateTimeFormat("fr-FR", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  } catch {
    return value;
  }
}

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<PaymentWithStore[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<
    "all" | "pending" | "approved" | "rejected"
  >("all");
  const [selectedPayment, setSelectedPayment] =
    useState<PaymentWithStore | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);

  const checkSuperAdmin = useCallback(async () => {
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError) throw sessionError;

    if (!session?.user) {
      window.location.href = "/auth/login";
      return false;
    }

    const { data, error: roleError } = await supabase
      .from("roles")
      .select("role,status,is_suspended")
      .eq("user_id", session.user.id)
      .maybeSingle();

    if (roleError) throw roleError;

    if (data?.role !== "super_admin") {
      window.location.href = "/admin";
      return false;
    }

    if (
      data.status === "inactive" ||
      data.is_suspended === true
    ) {
      window.location.href = "/profil";
      return false;
    }

    setRole("super_admin");
    return true;
  }, []);

  const loadPayments = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const allowed = await checkSuperAdmin();

      if (!allowed) return;

      await supabase.rpc("cleanup_expired_payments");

      const { data: paymentData, error: paymentError } =
        await supabase
          .from("payments")
          .select("*")
          .order("created_at", { ascending: false });

      if (paymentError) throw paymentError;

      const rawPayments = (paymentData ?? []) as Payment[];

      const storeIds = Array.from(
        new Set(
          rawPayments
            .map((payment) => payment.store_id)
            .filter(
              (id): id is number => typeof id === "number"
            )
        )
      );

      let stores: StoreData[] = [];

      if (storeIds.length > 0) {
        const { data: storeData, error: storesError } =
          await supabase
            .from("stores")
            .select("id,nom_boutique,user_id")
            .in("id", storeIds);

        if (storesError) throw storesError;

        stores = (storeData ?? []) as StoreData[];
      }

      const storeMap = new Map<number, StoreData>();

      stores.forEach((store) => {
        storeMap.set(store.id, store);
      });

      setPayments(
        rawPayments.map((payment) => ({
          ...payment,
          store: payment.store_id
            ? storeMap.get(payment.store_id) ?? null
            : null,
        }))
      );
    } catch (err) {
      console.error("Erreur chargement paiements :", err);

      setError(
        `Impossible de charger les paiements. ${getErrorMessage(err)}`
      );
    } finally {
      setLoading(false);
    }
  }, [checkSuperAdmin]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const updatePayment = async (
    payment: PaymentWithStore,
    status: "approved" | "rejected"
  ) => {
    try {
      setActionLoading(payment.id);
      setError(null);

      const allowed = await checkSuperAdmin();

      if (!allowed) return;

      if (status === "approved") {
        const { error: rpcError } = await supabase.rpc(
          "approve_payment",
          {
            p_payment_id: payment.id,
          }
        );

        if (rpcError) throw rpcError;
      } else {
        const { error: updateError } = await supabase
          .from("payments")
          .update({
            status: "rejected",
          })
          .eq("id", payment.id);

        if (updateError) throw updateError;
      }

      setPayments((current) =>
        current.map((item) =>
          item.id === payment.id
            ? { ...item, status }
            : item
        )
      );

      setSelectedPayment((current) =>
        current?.id === payment.id
          ? { ...current, status }
          : current
      );
    } catch (err) {
      console.error("Erreur modification paiement :", err);

      setError(
        `Impossible de modifier le paiement. ${getErrorMessage(err)}`
      );
    } finally {
      setActionLoading(null);
    }
  };

  const stats = useMemo(() => {
    const pending = payments.filter(
      (p) => p.status === "pending"
    ).length;

    const approved = payments.filter(
      (p) => p.status === "approved"
    ).length;

    const rejected = payments.filter(
      (p) => p.status === "rejected"
    ).length;

    return {
      total: payments.length,
      pending,
      approved,
      rejected,
    };
  }, [payments]);

  const filteredPayments = useMemo(() => {
    const query = search.trim().toLowerCase();

    return payments.filter((payment) => {
      const matchesFilter =
        filter === "all" || payment.status === filter;

      if (!matchesFilter) return false;

      if (!query) return true;

      const searchable = [
        payment.id,
        payment.transaction_id,
        payment.reference,
        payment.payment_method,
        payment.status,
        payment.store?.nom_boutique,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchable.includes(query);
    });
  }, [payments, search, filter]);

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-slate-600">
          <Loader2 className="h-8 w-8 animate-spin text-green-600" />
          <p>Chargement des paiements...</p>
        </div>
      </main>
    );
  }

  if (role !== "super_admin") {
    return null;
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Paiements
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Gérez les paiements et abonnements des boutiques.
            </p>
          </div>

          <button
            type="button"
            onClick={loadPayments}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <RefreshCw className="h-4 w-4" />
            Actualiser
          </button>
        </div>

        {error && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="font-semibold">
                Une erreur est survenue
              </p>
              <p className="mt-1 break-words text-sm">
                {error}
              </p>
            </div>
          </div>
        )}

        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Total</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {stats.total}
            </p>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
            <p className="text-sm text-amber-700">En attente</p>
            <p className="mt-2 text-3xl font-bold text-amber-800">
              {stats.pending}
            </p>
          </div>

          <div className="rounded-2xl border border-green-200 bg-green-50 p-5">
            <p className="text-sm text-green-700">Approuvés</p>
            <p className="mt-2 text-3xl font-bold text-green-800">
              {stats.approved}
            </p>
          </div>

          <div className="rounded-2xl border border-red-200 bg-red-50 p-5">
            <p className="text-sm text-red-700">Rejetés</p>
            <p className="mt-2 text-3xl font-bold text-red-800">
              {stats.rejected}
            </p>
          </div>
        </div>

        <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-xl">
              <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un paiement, une boutique..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none focus:border-green-500 focus:bg-white focus:ring-2 focus:ring-green-100"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["all", "Tous"],
                  ["pending", "En attente"],
                  ["approved", "Approuvés"],
                  ["rejected", "Rejetés"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setFilter(value)}
                  className={`rounded-xl px-4 py-2 text-sm font-semibold ${
                    filter === value
                      ? "bg-green-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredPayments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <Clock3 className="mx-auto h-12 w-12 text-slate-300" />
            <h2 className="mt-4 text-lg font-bold text-slate-900">
              Aucun paiement trouvé
            </h2>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead className="border-b border-slate-200 bg-slate-50">
                  <tr>
                    <th className="px-5 py-4 text-left text-xs font-bold uppercase text-slate-500">
                      Boutique
                    </th>
                    <th className="px-5 py-4 text-left text-xs font-bold uppercase text-slate-500">
                      Montant
                    </th>
                    <th className="px-5 py-4 text-left text-xs font-bold uppercase text-slate-500">
                      Méthode
                    </th>
                    <th className="px-5 py-4 text-left text-xs font-bold uppercase text-slate-500">
                      Statut
                    </th>
                    <th className="px-5 py-4 text-left text-xs font-bold uppercase text-slate-500">
                      Date
                    </th>
                    <th className="px-5 py-4 text-right text-xs font-bold uppercase text-slate-500">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredPayments.map((payment) => (
                    <tr
                      key={payment.id}
                      className="hover:bg-slate-50"
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">
                          {payment.store?.nom_boutique ||
                            "Boutique inconnue"}
                        </p>
                        <p className="text-xs text-slate-400">
                          Paiement #{payment.id}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-bold text-slate-900">
                          {payment.amount_usd !== null
                            ? formatMoney(
                                payment.amount_usd,
                                "USD"
                              )
                            : payment.amount !== null
                            ? formatMoney(
                                payment.amount,
                                payment.currency || ""
                              )
                            : "—"}
                        </p>

                        {payment.amount_cdf !== null && (
                          <p className="text-xs text-slate-500">
                            {formatMoney(
                              payment.amount_cdf,
                              "FC"
                            )}
                          </p>
                        )}
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {payment.payment_method || "—"}
                      </td>

                      <td className="px-5 py-4">
                        {payment.status === "approved" && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Approuvé
                          </span>
                        )}

                        {payment.status === "pending" && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-700">
                            <Clock3 className="h-3.5 w-3.5" />
                            En attente
                          </span>
                        )}

                        {payment.status === "rejected" && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-700">
                            <XCircle className="h-3.5 w-3.5" />
                            Rejeté
                          </span>
                        )}

                        {![
                          "approved",
                          "pending",
                          "rejected",
                        ].includes(payment.status || "") && (
                          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">
                            {payment.status || "Inconnu"}
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-500">
                        {formatDate(payment.created_at)}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedPayment(payment)
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Eye className="h-4 w-4" />
                            Détails
                          </button>

                          {payment.status === "pending" && (
                            <>
                              <button
                                type="button"
                                disabled={
                                  actionLoading === payment.id
                                }
                                onClick={() =>
                                  updatePayment(
                                    payment,
                                    "approved"
                                  )
                                }
                                className="rounded-lg bg-green-600 px-3 py-2 text-xs font-bold text-white hover:bg-green-700 disabled:opacity-50"
                              >
                                {actionLoading ===
                                payment.id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  "Approuver"
                                )}
                              </button>

                              <button
                                type="button"
                                disabled={
                                  actionLoading === payment.id
                                }
                                onClick={() =>
                                  updatePayment(
                                    payment,
                                    "rejected"
                                  )
                                }
                                className="rounded-lg bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50"
                              >
                                Rejeter
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {selectedPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 p-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Détails du paiement
                </h2>
                <p className="text-sm text-slate-500">
                  Paiement #{selectedPayment.id}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedPayment(null)}
                className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 p-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase text-slate-400">
                    Boutique
                  </p>
                  <p className="mt-1 font-bold text-slate-900">
                    {selectedPayment.store?.nom_boutique ||
                      "Inconnue"}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase text-slate-400">
                    Statut
                  </p>
                  <p className="mt-1 font-bold text-slate-900">
                    {selectedPayment.status || "—"}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase text-slate-400">
                    Méthode
                  </p>
                  <p className="mt-1 font-bold text-slate-900">
                    {selectedPayment.payment_method || "—"}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase text-slate-400">
                    Date
                  </p>
                  <p className="mt-1 font-bold text-slate-900">
                    {formatDate(selectedPayment.created_at)}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <p className="text-sm font-bold text-slate-900">
                  Montant
                </p>

                <div className="mt-2 flex flex-wrap gap-3">
                  {selectedPayment.amount_usd !== null && (
                    <span className="rounded-lg bg-green-50 px-3 py-2 font-bold text-green-700">
                      {formatMoney(
                        selectedPayment.amount_usd,
                        "USD"
                      )}
                    </span>
                  )}

                  {selectedPayment.amount_cdf !== null && (
                    <span className="rounded-lg bg-blue-50 px-3 py-2 font-bold text-blue-700">
                      {formatMoney(
                        selectedPayment.amount_cdf,
                        "FC"
                      )}
                    </span>
                  )}

                  {selectedPayment.amount !== null &&
                    selectedPayment.amount_usd === null &&
                    selectedPayment.amount_cdf === null && (
                      <span className="rounded-lg bg-slate-100 px-3 py-2 font-bold text-slate-700">
                        {formatMoney(
                          selectedPayment.amount,
                          selectedPayment.currency || ""
                        )}
                      </span>
                    )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-400">
                    Transaction
                  </p>
                  <p className="mt-1 break-all text-sm text-slate-700">
                    {selectedPayment.transaction_id || "—"}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase text-slate-400">
                    Référence
                  </p>
                  <p className="mt-1 break-all text-sm text-slate-700">
                    {selectedPayment.reference || "—"}
                  </p>
                </div>
              </div>

              {(selectedPayment.proof_image ||
                selectedPayment.proof_url) && (
                <div>
                  <div className="mb-2 flex items-center gap-2">
                    <FileImage className="h-5 w-5 text-green-600" />
                    <p className="font-bold text-slate-900">
                      Preuve de paiement
                    </p>
                  </div>

                  <img
                    src={
                      selectedPayment.proof_image ||
                      selectedPayment.proof_url ||
                      ""
                    }
                    alt="Preuve de paiement"
                    className="max-h-[500px] w-full rounded-xl border border-slate-200 object-contain"
                  />
                </div>
              )}

              {selectedPayment.status === "pending" && (
                <div className="flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    disabled={
                      actionLoading === selectedPayment.id
                    }
                    onClick={() =>
                      updatePayment(
                        selectedPayment,
                        "approved"
                      )
                    }
                    className="flex-1 rounded-xl bg-green-600 px-4 py-3 font-bold text-white hover:bg-green-700 disabled:opacity-50"
                  >
                    Approuver le paiement
                  </button>

                  <button
                    type="button"
                    disabled={
                      actionLoading === selectedPayment.id
                    }
                    onClick={() =>
                      updatePayment(
                        selectedPayment,
                        "rejected"
                      )
                    }
                    className="flex-1 rounded-xl bg-red-600 px-4 py-3 font-bold text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    Rejeter le paiement
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}