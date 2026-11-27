"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Store,
  Search,
  MapPin,
  CheckCircle2,
  Ban,
  RotateCcw,
  ChevronRight,
  XCircle,
  Package,
  CalendarDays,
  MessageCircle,
  UserRound,
  AlertTriangle,
  ShieldCheck,
  RefreshCw,
  Loader2,
} from "lucide-react";

import { supabase } from "../../../lib/supabase";

type Subscription = {
  store_id?: number | null;
  plan?: string | null;
  amount?: number | null;
  currency?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  status?: string | null;
};

type StoreRow = {
  id: number;
  nom_boutique?: string | null;
  image?: string | null;
  description?: string | null;

  ville?: string | null;
  commune?: string | null;
  quartier?: string | null;
  avenue?: string | null;

  whatsapp?: string | null;
  email?: string | null;

  auth_user_id?: string | null;
  user_id?: string | null;

  is_suspended?: boolean | null;
  suspension_reason?: string | null;
  suspended_at?: string | null;

  latitude?: number | null;
  longitude?: number | null;

  created_at?: string | null;

  ownerEmail?: string | null;
  productCount: number;

  subscription?: Subscription | null;
};

type FilterType = "all" | "active" | "suspended";

const COLORS = {
  primary: "#16A34A",
  primaryDark: "#15803D",
  primaryDeep: "#166534",
  primaryLight: "#DCFCE7",
  primarySoft: "#F0FDF4",

  background: "#F4F8F5",
  white: "#FFFFFF",

  text: "#102A1B",
  textSecondary: "#64748B",
  muted: "#94A3B8",
  border: "#E2E8F0",

  danger: "#DC2626",
  dangerLight: "#FEE2E2",

  warning: "#D97706",
  warningLight: "#FEF3C7",

  blue: "#2563EB",
  blueLight: "#DBEAFE",

  dark: "#0F172A",
};

export default function AdminMerchantsPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [stores, setStores] = useState<StoreRow[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterType>("all");

  const [changingStoreId, setChangingStoreId] =
    useState<number | null>(null);

  const [accessDenied, setAccessDenied] = useState(false);

  useEffect(() => {
    loadStores();
  }, []);

  async function loadStores() {
    try {
      setLoading(true);
      setAccessDenied(false);

      /*
      ============================================================
      1. VÉRIFICATION DE LA SESSION
      ============================================================
      */

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        router.replace("/connexion");
        return;
      }

      /*
      ============================================================
      2. VÉRIFICATION DU RÔLE
      ============================================================
      */

      const { data: roleData, error: roleError } = await supabase
        .from("roles")
        .select("role,status,is_suspended")
        .eq("user_id", user.id)
        .maybeSingle();

      if (roleError) {
        console.error("ERREUR RÔLE :", roleError);
      }

      const role = roleData?.role;

      if (
        role !== "admin" &&
        role !== "super_admin"
      ) {
        setAccessDenied(true);
        setLoading(false);
        return;
      }

      /*
      ============================================================
      3. BOUTIQUES
      ============================================================
      */

      const {
        data: storesData,
        error: storesError,
      } = await supabase
        .from("stores")
        .select(
          `
          id,
          nom_boutique,
          image,
          description,
          ville,
          commune,
          quartier,
          avenue,
          whatsapp,
          email,
          auth_user_id,
          user_id,
          is_suspended,
          suspension_reason,
          suspended_at,
          latitude,
          longitude,
          created_at
          `
        )
        .order("created_at", {
          ascending: false,
        });

      if (storesError) {
        console.error(
          "ERREUR BOUTIQUES :",
          storesError
        );

        throw new Error(
          "Impossible de charger les boutiques."
        );
      }

      const rows = (storesData || []) as StoreRow[];

      if (rows.length === 0) {
        setStores([]);
        return;
      }

      const storeIds = rows.map(
        (store) => store.id
      );

      /*
      ============================================================
      4. PRODUITS
      ============================================================
      */

      const {
        data: productsData,
        error: productsError,
      } = await supabase
        .from("products")
        .select("store_id")
        .in("store_id", storeIds);

      if (productsError) {
        console.error(
          "ERREUR PRODUITS :",
          productsError
        );
      }

      /*
      ============================================================
      5. ABONNEMENTS
      ============================================================
      */

      const {
        data: subscriptionsData,
        error: subscriptionsError,
      } = await supabase
        .from("subscriptions")
        .select(
          `
          store_id,
          plan,
          amount,
          currency,
          start_date,
          end_date,
          status
          `
        )
        .in("store_id", storeIds)
        .order("start_date", {
          ascending: false,
        });

      if (subscriptionsError) {
        console.error(
          "ERREUR ABONNEMENTS :",
          subscriptionsError
        );
      }

      /*
      ============================================================
      6. COMPTER LES PRODUITS
      ============================================================
      */

      const productCounts =
        new Map<number, number>();

      (productsData || []).forEach(
        (product: {
          store_id?: number | null;
        }) => {
          if (product.store_id == null) {
            return;
          }

          productCounts.set(
            product.store_id,
            (productCounts.get(
              product.store_id
            ) || 0) + 1
          );
        }
      );

      /*
      ============================================================
      7. DERNIER ABONNEMENT PAR BOUTIQUE
      ============================================================
      */

      const subscriptionMap =
        new Map<number, Subscription>();

      (subscriptionsData || []).forEach(
        (subscription) => {
          const storeId =
            subscription.store_id;

          if (storeId == null) {
            return;
          }

          if (
            !subscriptionMap.has(
              storeId
            )
          ) {
            subscriptionMap.set(
              storeId,
              subscription as Subscription
            );
          }
        }
      );

      /*
      ============================================================
      8. NORMALISATION
      ============================================================
      */

      const finalStores =
        rows.map((store) => ({
          ...store,

          ownerEmail:
            store.email || null,

          productCount:
            productCounts.get(
              store.id
            ) || 0,

          subscription:
            subscriptionMap.get(
              store.id
            ) || null,
        }));

      setStores(finalStores);
    } catch (error) {
      console.error(
        "ERREUR GENERALE BOUTIQUES :",
        error
      );

      setStores([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  /*
  ============================================================
  ACTUALISATION
  ============================================================
  */

  async function refreshStores() {
    setRefreshing(true);
    await loadStores();
  }

  /*
  ============================================================
  FILTRAGE
  ============================================================
  */

  const filteredStores = useMemo(() => {
    const value = search
      .trim()
      .toLowerCase();

    return stores.filter((store) => {
      const suspended = Boolean(
        store.is_suspended
      );

      const matchesFilter =
        filter === "all"
          ? true
          : filter === "active"
            ? !suspended
            : suspended;

      const searchableText = [
        store.nom_boutique,
        store.ownerEmail,
        store.email,
        store.whatsapp,
        store.ville,
        store.commune,
        store.quartier,
        store.avenue,
        store.description,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        !value ||
        searchableText.includes(value);

      return (
        matchesFilter &&
        matchesSearch
      );
    });
  }, [stores, search, filter]);

  /*
  ============================================================
  STATISTIQUES
  ============================================================
  */

  const total = stores.length;

  const suspended = stores.filter(
    (store) =>
      Boolean(store.is_suspended)
  ).length;

  const active = total - suspended;

  /*
  ============================================================
  SUSPENDRE / RÉACTIVER
  ============================================================
  */

  async function changeSuspension(
    store: StoreRow
  ) {
    const isSuspended = Boolean(
      store.is_suspended
    );

    const action = isSuspended
      ? "réactiver"
      : "suspendre";

    const confirmed = window.confirm(
      isSuspended
        ? `Voulez-vous réactiver « ${
            store.nom_boutique ||
            "cette boutique"
          } » ?`
        : `Voulez-vous suspendre « ${
            store.nom_boutique ||
            "cette boutique"
          } » ?`
    );

    if (!confirmed) {
      return;
    }

    setChangingStoreId(store.id);

    try {
      const updateData = isSuspended
        ? {
            is_suspended: false,
            suspension_reason: null,
            suspended_at: null,
          }
        : {
            is_suspended: true,
            suspension_reason:
              "Suspension administrative par MARCHIVA.",
            suspended_at:
              new Date().toISOString(),
          };

      const { error } =
        await supabase
          .from("stores")
          .update(updateData)
          .eq("id", store.id);

      if (error) {
        console.error(
          "ERREUR MODIFICATION STATUT :",
          error
        );

        window.alert(
          `Impossible de ${action} la boutique.`
        );

        return;
      }

      window.alert(
        isSuspended
          ? `« ${
              store.nom_boutique ||
              "La boutique"
            } » est maintenant active.`
          : `« ${
              store.nom_boutique ||
              "La boutique"
            } » a été suspendue.`
      );

      await loadStores();
    } catch (error) {
      console.error(
        "ERREUR SUSPENSION :",
        error
      );

      window.alert(
        "Une erreur est survenue."
      );
    } finally {
      setChangingStoreId(null);
    }
  }

  /*
  ============================================================
  OUVRIR UNE BOUTIQUE
  ============================================================
  */

  function openStore(store: StoreRow) {
    router.push(
      `/store/${store.id}`
    );
  }

  /*
  ============================================================
  FORMAT DATE
  ============================================================
  */

  function formatDate(
    value?: string | null
  ) {
    if (!value) {
      return "Non défini";
    }

    const date = new Date(
      `${value.slice(
        0,
        10
      )}T12:00:00`
    );

    if (
      Number.isNaN(
        date.getTime()
      )
    ) {
      return value;
    }

    return date.toLocaleDateString(
      "fr-FR",
      {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }
    );
  }

  /*
  ============================================================
  STATUT ABONNEMENT
  ============================================================
  */

  function getSubscriptionStatus(
    subscription?: Subscription | null
  ) {
    if (!subscription) {
      return {
        text: "Aucun abonnement",
        className:
          "bg-slate-100 text-slate-500",
      };
    }

    if (
      subscription.status ===
      "active"
    ) {
      return {
        text:
          subscription.plan ||
          "Abonnement actif",
        className:
          "bg-green-100 text-green-700",
      };
    }

    if (
      subscription.status ===
      "expired"
    ) {
      return {
        text: "Abonnement expiré",
        className:
          "bg-red-100 text-red-700",
      };
    }

    return {
      text:
        subscription.plan ||
        subscription.status ||
        "Abonnement",
      className:
        "bg-amber-100 text-amber-700",
    };
  }

  /*
  ============================================================
  CHARGEMENT
  ============================================================
  */

  if (loading) {
    return (
      <main className="min-h-screen bg-[#F4F8F5] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-green-100">
            <Store
              size={30}
              className="text-green-600"
            />
          </div>

          <Loader2
            size={26}
            className="animate-spin text-green-600"
          />

          <div className="text-center">
            <p className="font-extrabold text-slate-900">
              Chargement des boutiques...
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Préparation de la gestion administrative.
            </p>
          </div>
        </div>
      </main>
    );
  }

  /*
  ============================================================
  ACCÈS REFUSÉ
  ============================================================
  */

  if (accessDenied) {
    return (
      <main className="min-h-screen bg-[#F4F8F5] flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-sm border border-slate-200">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-100">
            <Ban
              size={30}
              className="text-red-600"
            />
          </div>

          <h1 className="mt-5 text-2xl font-black text-slate-900">
            Accès refusé
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            Cette rubrique est réservée aux administrateurs de MARCHIVA.
          </p>

          <button
            onClick={() =>
              router.push("/admin")
            }
            className="mt-6 rounded-xl bg-green-600 px-5 py-3 font-bold text-white transition hover:bg-green-700"
          >
            Retour à l'administration
          </button>
        </div>
      </main>
    );
  }

  /*
  ============================================================
  AFFICHAGE PRINCIPAL
  ============================================================
  */

  return (
    <main className="min-h-screen bg-[#F4F8F5] text-slate-900">
      <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">

        {/* ==================================================
            HERO
        ================================================== */}

        <section className="relative overflow-hidden rounded-[28px] bg-[#166534] p-6 text-white shadow-sm sm:p-8">
          <div className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-white/10" />

          <div className="pointer-events-none absolute -bottom-14 -left-12 h-28 w-28 rounded-full bg-white/5" />

          <div className="relative">
            <div className="flex items-start justify-between gap-5">
              <div>
                <p className="text-[11px] font-black tracking-[0.18em] text-green-200">
                  ADMINISTRATION
                </p>

                <h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">
                  Boutiques
                </h1>
              </div>

              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/10">
                <Store size={25} />
              </div>
            </div>

            <p className="mt-4 max-w-2xl text-sm leading-6 text-green-100">
              Gérez les boutiques présentes sur MARCHIVA.
              Consultez leur propriétaire, leur localisation,
              leurs produits et leur abonnement.
            </p>

            {/* RECHERCHE */}

            <div className="mt-6 flex h-14 items-center gap-3 rounded-2xl bg-white px-4 shadow-sm">
              <Search
                size={20}
                className="shrink-0 text-slate-400"
              />

              <input
                value={search}
                onChange={(event) =>
                  setSearch(
                    event.target.value
                  )
                }
                placeholder="Rechercher une boutique..."
                className="min-w-0 flex-1 bg-transparent text-sm font-medium text-slate-900 outline-none placeholder:text-slate-400"
                autoCapitalize="none"
                autoCorrect="off"
              />

              {search.length > 0 && (
                <button
                  onClick={() =>
                    setSearch("")
                  }
                  className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                  aria-label="Effacer la recherche"
                >
                  <XCircle size={19} />
                </button>
              )}
            </div>
          </div>
        </section>

        {/* ==================================================
            STATISTIQUES
        ================================================== */}

        <section className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">

          <StatCard
            icon={
              <Store
                size={19}
                className="text-blue-600"
              />
            }
            value={total}
            label="Total"
            active={filter === "all"}
            onClick={() =>
              setFilter("all")
            }
          />

          <StatCard
            icon={
              <CheckCircle2
                size={19}
                className="text-green-600"
              />
            }
            value={active}
            label="Actives"
            active={
              filter === "active"
            }
            onClick={() =>
              setFilter("active")
            }
          />

          <StatCard
            icon={
              <Ban
                size={19}
                className="text-red-600"
              />
            }
            value={suspended}
            label="Suspendues"
            active={
              filter === "suspended"
            }
            danger
            onClick={() =>
              setFilter("suspended")
            }
          />

        </section>

        {/* ==================================================
            ENTÊTE LISTE
        ================================================== */}

        <section className="mt-7 mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-black text-slate-900">
              Liste des boutiques
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {filteredStores.length} boutique
              {filteredStores.length !==
              1
                ? "s"
                : ""}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 rounded-full bg-green-100 px-3 py-2 text-xs font-extrabold text-green-700">
              <ShieldCheck size={14} />

              {filter === "all"
                ? "Toutes"
                : filter === "active"
                  ? "Actives"
                  : "Suspendues"}
            </div>

            <button
              onClick={refreshStores}
              disabled={refreshing}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                size={16}
                className={
                  refreshing
                    ? "animate-spin"
                    : ""
                }
              />

              Actualiser
            </button>
          </div>
        </section>

        {/* ==================================================
            LISTE
        ================================================== */}

        {filteredStores.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-slate-100">
              <Store
                size={38}
                className="text-slate-400"
              />
            </div>

            <h3 className="mt-5 text-xl font-black text-slate-900">
              Aucune boutique trouvée
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              {search
                ? "Aucune boutique ne correspond à votre recherche."
                : filter ===
                    "suspended"
                  ? "Aucune boutique suspendue pour le moment."
                  : filter ===
                      "active"
                    ? "Aucune boutique active pour le moment."
                    : "Aucune boutique enregistrée sur MARCHIVA."}
            </p>

            {(search ||
              filter !== "all") && (
              <button
                onClick={() => {
                  setSearch("");
                  setFilter("all");
                }}
                className="mt-5 rounded-xl bg-green-100 px-5 py-3 text-sm font-black text-green-700 transition hover:bg-green-200"
              >
                Réinitialiser
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {filteredStores.map(
              (store) => (
                <StoreCard
                  key={store.id}
                  store={store}
                  onOpen={openStore}
                  onToggleSuspension={
                    changeSuspension
                  }
                  changing={
                    changingStoreId ===
                    store.id
                  }
                  formatDate={
                    formatDate
                  }
                  getSubscriptionStatus={
                    getSubscriptionStatus
                  }
                />
              )
            )}
          </div>
        )}
      </div>
    </main>
  );
}

/*
============================================================
STAT CARD
============================================================
*/

function StatCard({
  icon,
  value,
  label,
  active,
  danger,
  onClick,
}: {
  icon: React.ReactNode;
  value: number;
  label: string;
  active: boolean;
  danger?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={[
        "rounded-2xl border bg-white p-4 text-left shadow-sm transition",
        active
          ? danger
            ? "border-red-300 bg-red-50"
            : "border-green-300 bg-green-50"
          : "border-slate-200 hover:border-slate-300 hover:shadow",
      ].join(" ")}
    >
      <div className="flex items-center justify-between">
        <div
          className={[
            "flex h-9 w-9 items-center justify-center rounded-xl",
            danger
              ? "bg-red-100"
              : "bg-blue-50",
          ].join(" ")}
        >
          {icon}
        </div>

        {active && (
          <span className="text-[10px] font-black uppercase tracking-wider text-green-600">
            Filtré
          </span>
        )}
      </div>

      <p
        className={[
          "mt-3 text-2xl font-black",
          danger
            ? "text-red-600"
            : "text-slate-900",
        ].join(" ")}
      >
        {value}
      </p>

      <p className="mt-0.5 text-xs font-bold text-slate-500">
        {label}
      </p>
    </button>
  );
}

/*
============================================================
STORE CARD
============================================================
*/

function StoreCard({
  store,
  onOpen,
  onToggleSuspension,
  changing,
  formatDate,
  getSubscriptionStatus,
}: {
  store: StoreRow;

  onOpen: (
    store: StoreRow
  ) => void;

  onToggleSuspension: (
    store: StoreRow
  ) => void;

  changing: boolean;

  formatDate: (
    value?: string | null
  ) => string;

  getSubscriptionStatus: (
    subscription?: Subscription | null
  ) => {
    text: string;
    className: string;
  };
}) {
  const suspended = Boolean(
    store.is_suspended
  );

  const address = [
    store.ville,
    store.commune,
    store.quartier,
  ]
    .filter(Boolean)
    .join(" • ");

  const subscription =
    getSubscriptionStatus(
      store.subscription
    );

  return (
    <article
      className={[
        "overflow-hidden rounded-[23px] border bg-white shadow-sm transition hover:shadow-md",
        suspended
          ? "border-red-200"
          : "border-slate-200",
      ].join(" ")}
    >
      {/* ACCENT */}

      <div
        className={[
          "h-1",
          suspended
            ? "bg-red-600"
            : "bg-green-600",
        ].join(" ")}
      />

      {/* IMAGE */}

      <div className="relative h-52 bg-slate-100">
        {store.image ? (
          <img
            src={store.image}
            alt={
              store.nom_boutique ||
              "Boutique MARCHIVA"
            }
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center text-slate-400">
            <Store size={44} />

            <span className="mt-2 text-xs font-semibold">
              Pas d'image
            </span>
          </div>
        )}

        {/* STATUT */}

        <div
          className={[
            "absolute left-4 top-4 flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-black text-white shadow-sm",
            suspended
              ? "bg-red-600"
              : "bg-green-600",
          ].join(" ")}
        >
          {suspended ? (
            <Ban size={13} />
          ) : (
            <CheckCircle2 size={13} />
          )}

          {suspended
            ? "Suspendue"
            : "Active"}
        </div>
      </div>

      {/* CONTENU */}

      <div className="p-5">

        {/* NOM */}

        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="text-xl font-black leading-6 text-slate-900">
              {store.nom_boutique ||
                "Boutique sans nom"}
            </h3>
          </div>

          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-slate-400">
            <ChevronRight size={19} />
          </div>
        </div>

        {/* PROPRIÉTAIRE */}

        {store.ownerEmail && (
          <InfoLine
            icon={
              <UserRound
                size={15}
                className="text-blue-600"
              />
            }
            iconClass="bg-blue-50"
            label="Propriétaire"
            value={store.ownerEmail}
          />
        )}

        {/* LOCALISATION */}

        {address && (
          <InfoLine
            icon={
              <MapPin
                size={15}
                className="text-green-600"
              />
            }
            iconClass="bg-green-50"
            label="Localisation"
            value={address}
          />
        )}

        {/* WHATSAPP */}

        {store.whatsapp && (
          <InfoLine
            icon={
              <MessageCircle
                size={15}
                className="text-green-700"
              />
            }
            iconClass="bg-green-100"
            label="WhatsApp"
            value={store.whatsapp}
          />
        )}

        {/* PRODUITS + DATE */}

        <div className="mt-3 grid grid-cols-2 gap-2">

          <div className="flex min-h-[68px] items-center gap-3 rounded-2xl bg-slate-50 p-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-green-100">
              <Package
                size={16}
                className="text-green-600"
              />
            </div>

            <div>
              <p className="text-[10px] font-black uppercase tracking-wide text-slate-400">
                Produits
              </p>

              <p className="mt-1 text-lg font-black text-slate-900">
                {store.productCount}
              </p>
            </div>
          </div>

          <div className="flex min-h-[68px] items-center gap-3 rounded-2xl bg-slate-50 p-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-100">
              <CalendarDays
                size={16}
                className="text-blue-600"
              />
            </div>

            <div className="min-w-0">
              <p className="text-[10px] font-black uppercase tracking-wide text-slate-400">
                Créée le
              </p>

              <p className="mt-1 text-xs font-black text-slate-900">
                {formatDate(
                  store.created_at
                )}
              </p>
            </div>
          </div>

        </div>

        {/* ABONNEMENT */}

        <div className="mt-3 rounded-2xl border border-slate-100 bg-slate-50 p-3">

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={[
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-black",
                subscription.className,
              ].join(" ")}
            >
              <ShieldCheck size={14} />

              {subscription.text}
            </span>

            {store.subscription
              ?.end_date && (
              <span className="text-xs font-semibold text-slate-500">
                Jusqu'au{" "}
                {formatDate(
                  store.subscription
                    .end_date
                )}
              </span>
            )}
          </div>

          {store.subscription
            ?.amount != null && (
            <p className="mt-2 text-xs font-bold text-slate-500">
              Montant :{" "}
              <span className="font-black text-slate-700">
                {store.subscription.amount}{" "}
                {store.subscription
                  .currency || ""}
              </span>
            </p>
          )}
        </div>

        {/* SUSPENSION */}

        {suspended &&
          store.suspension_reason && (
            <div className="mt-3 flex items-start gap-2 rounded-2xl bg-red-50 p-3">
              <AlertTriangle
                size={17}
                className="mt-0.5 shrink-0 text-red-600"
              />

              <p className="text-xs font-bold leading-5 text-red-800">
                {store.suspension_reason}
              </p>
            </div>
          )}

        {/* ACTIONS */}

        <div className="mt-4 grid grid-cols-[1fr_auto] gap-2">

          <button
            onClick={() =>
              onOpen(store)
            }
            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-50 px-4 text-xs font-black text-blue-600 transition hover:bg-blue-100"
          >
            <Store size={16} />

            <span>
              Voir la boutique
            </span>

            <ChevronRight size={16} />
          </button>

          <button
            onClick={() =>
              onToggleSuspension(store)
            }
            disabled={changing}
            className={[
              "flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-xs font-black text-white transition disabled:cursor-not-allowed disabled:opacity-60",
              suspended
                ? "bg-green-600 hover:bg-green-700"
                : "bg-red-600 hover:bg-red-700",
            ].join(" ")}
          >
            {changing ? (
              <Loader2
                size={16}
                className="animate-spin"
              />
            ) : suspended ? (
              <RotateCcw size={16} />
            ) : (
              <Ban size={16} />
            )}

            <span>
              {changing
                ? "..."
                : suspended
                  ? "Réactiver"
                  : "Suspendre"}
            </span>
          </button>

        </div>
      </div>
    </article>
  );
}

/*
============================================================
INFO LINE
============================================================
*/

function InfoLine({
  icon,
  iconClass,
  label,
  value,
}: {
  icon: React.ReactNode;
  iconClass: string;
  label: string;
  value: string;
}) {
  return (
    <div className="mt-3 flex items-center gap-3">
      <div
        className={[
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl",
          iconClass,
        ].join(" ")}
      >
        {icon}
      </div>

      <div className="min-w-0">
        <p className="text-[9px] font-black uppercase tracking-[0.08em] text-slate-400">
          {label}
        </p>

        <p className="mt-0.5 truncate text-xs font-bold text-slate-700">
          {value}
        </p>
      </div>
    </div>
  );
}