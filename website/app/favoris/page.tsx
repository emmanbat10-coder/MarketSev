
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Heart,
  Store,
  ShoppingBag,
  Trash2,
  ChevronRight,
  MapPin,
  ArrowLeft,
  AlertCircle,
  Sparkles,
} from "lucide-react";

const FAVORITES_KEY = "marketsev_favorites";

type FavoriteItem = {
  id: string;
  type: "product" | "store";
  nom: string;
  image?: string | null;
  prix?: number | null;
  prix_cdf?: number | null;
  monnaie?: string | null;
  store_id?: number | string | null;
  ville?: string | null;
  commune?: string | null;
  quartier?: string | null;
  whatsapp?: string | null;
};

type Tab = "all" | "product" | "store";

export default function FavoritesPage() {
  const router = useRouter();

  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [activeTab, setActiveTab] = useState<Tab>("all");
  const [loading, setLoading] = useState(true);
  const [toRemove, setToRemove] = useState<FavoriteItem | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadFavorites = useCallback(() => {
    try {
      setLoading(true);

      const raw = localStorage.getItem(FAVORITES_KEY);

      if (!raw) {
        setFavorites([]);
        return;
      }

      const parsed = JSON.parse(raw);

      if (!Array.isArray(parsed)) {
        setFavorites([]);
        return;
      }

      setFavorites(parsed);
    } catch (error) {
      console.error("Erreur chargement favoris:", error);
      setFavorites([]);
      setErrorMessage("Impossible de charger vos favoris.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFavorites();

    const onFocus = () => loadFavorites();

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        loadFavorites();
      }
    };

    const onStorage = (e: StorageEvent) => {
      if (e.key === FAVORITES_KEY || e.key === null) {
        loadFavorites();
      }
    };

    window.addEventListener("focus", onFocus);
    window.addEventListener("storage", onStorage);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("storage", onStorage);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [loadFavorites]);

  const productFavorites = favorites.filter(
    (item) => item.type === "product"
  );

  const storeFavorites = favorites.filter(
    (item) => item.type === "store"
  );

  const displayedFavorites =
    activeTab === "product"
      ? productFavorites
      : activeTab === "store"
        ? storeFavorites
        : favorites;

  const removeFavorite = (item: FavoriteItem) => {
    try {
      const nextFavorites = favorites.filter(
        (favorite) =>
          !(
            favorite.type === item.type &&
            String(favorite.id) === String(item.id)
          )
      );

      localStorage.setItem(FAVORITES_KEY, JSON.stringify(nextFavorites));
      setFavorites(nextFavorites);
    } catch (error) {
      console.error("Erreur suppression favori:", error);
      setErrorMessage(
        "Impossible de supprimer ce favori pour le moment."
      );
    }
  };

  const confirmRemove = (item: FavoriteItem) => {
    setErrorMessage(null);
    setToRemove(item);
  };

  const openFavorite = (item: FavoriteItem) => {
    if (item.type === "store") {
      router.push(`/store/${item.id}`);
      return;
    }

    router.push(`/product/${item.id}`);
  };

  const formatPrice = (item: FavoriteItem) => {
    if (item.prix !== null && item.prix !== undefined) {
      const price = Number(item.prix);

      if (Number.isFinite(price)) {
        const currency =
          String(item.monnaie || "USD").toUpperCase() === "CDF"
            ? "CDF"
            : "USD";

        return `${price.toLocaleString("fr-FR")} ${currency}`;
      }
    }

    if (item.prix_cdf !== null && item.prix_cdf !== undefined) {
      const priceCDF = Number(item.prix_cdf);

      if (Number.isFinite(priceCDF)) {
        return `${priceCDF.toLocaleString("fr-FR")} CDF`;
      }
    }

    return null;
  };

  const getStoreLocation = (item: FavoriteItem) => {
    const parts = [
      item.quartier,
      item.commune,
      item.ville,
    ].filter((value) => value && String(value).trim());

    if (parts.length === 0) {
      return "Localisation non renseignée";
    }

    return parts.join(", ");
  };

  const DeleteButton = ({ item }: { item: FavoriteItem }) => (
    <button
      type="button"
      aria-label={`Retirer ${item.nom} des favoris`}
      onClick={(e) => {
        e.stopPropagation();
        confirmRemove(item);
      }}
      onKeyDown={(e) => e.stopPropagation()}
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-red-50 hover:text-red-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
    >
      <Trash2 size={18} strokeWidth={1.9} />
    </button>
  );

  const renderProductCard = (item: FavoriteItem) => {
    const price = formatPrice(item);

    return (
      <article
        key={`product-${item.id}`}
        role="link"
        tabIndex={0}
        aria-label={`Voir le produit ${item.nom || ""}`}
        onClick={() => openFavorite(item)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openFavorite(item);
          }
        }}
        className="group flex min-w-0 cursor-pointer gap-3 rounded-[24px] border border-slate-100 bg-white p-3 shadow-[0_4px_20px_rgba(15,23,42,0.035)] outline-none transition-all duration-200 hover:-translate-y-1 hover:border-emerald-100 hover:shadow-[0_12px_30px_rgba(15,23,42,0.08)] focus-visible:ring-2 focus-visible:ring-emerald-500 sm:gap-4 sm:p-4"
      >
        <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-[19px] bg-slate-100 sm:h-32 sm:w-32">
          {item.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.image}
              alt={item.nom || "Produit"}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <ShoppingBag
                size={30}
                strokeWidth={1.5}
                className="text-slate-300"
              />
            </div>
          )}

          <span className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-sm">
            <Heart size={15} className="fill-red-500 text-red-500" />
          </span>
        </div>

        <div className="flex min-w-0 flex-1 flex-col py-0.5">
          <div className="flex items-start justify-between gap-1">
            <h3 className="line-clamp-2 text-sm font-extrabold leading-snug text-slate-900 sm:text-base">
              {item.nom || "Produit"}
            </h3>
            <DeleteButton item={item} />
          </div>

          {price && (
            <p className="mt-1.5 text-base font-black text-emerald-600 sm:text-lg">
              {price}
            </p>
          )}

          {item.store_id && (
            <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
              <Store size={13} />
              <span className="truncate">Produit en boutique</span>
            </div>
          )}

          <div className="mt-auto flex items-center gap-1 pt-2 text-xs font-bold text-blue-600 transition-all group-hover:gap-2">
            Voir le produit
            <ChevronRight size={15} />
          </div>
        </div>
      </article>
    );
  };

  const renderStoreCard = (item: FavoriteItem) => (
    <article
      key={`store-${item.id}`}
      role="link"
      tabIndex={0}
      aria-label={`Voir la boutique ${item.nom || ""}`}
      onClick={() => openFavorite(item)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openFavorite(item);
        }
      }}
      className="group flex min-w-0 cursor-pointer gap-3 rounded-[24px] border border-slate-100 bg-white p-3 shadow-[0_4px_20px_rgba(15,23,42,0.035)] outline-none transition-all duration-200 hover:-translate-y-1 hover:border-emerald-100 hover:shadow-[0_12px_30px_rgba(15,23,42,0.08)] focus-visible:ring-2 focus-visible:ring-emerald-500 sm:gap-4 sm:p-4"
    >
      <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-[19px] bg-emerald-50 sm:h-32 sm:w-32">
        {item.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.image}
            alt={item.nom || "Boutique"}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Store
              size={32}
              strokeWidth={1.5}
              className="text-emerald-300"
            />
          </div>
        )}

        <span className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-sm">
          <Heart size={15} className="fill-red-500 text-red-500" />
        </span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col py-0.5">
        <div className="flex items-start justify-between gap-1">
          <h3 className="line-clamp-2 text-sm font-extrabold leading-snug text-slate-900 sm:text-base">
            {item.nom || "Boutique"}
          </h3>
          <DeleteButton item={item} />
        </div>

        <div className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          Boutique enregistrée
        </div>

        <div className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-slate-500">
          <MapPin
            size={14}
            strokeWidth={2}
            className="mt-0.5 shrink-0 text-slate-400"
          />
          <span className="line-clamp-2">{getStoreLocation(item)}</span>
        </div>

        <div className="mt-auto flex items-center gap-1 pt-2 text-xs font-bold text-emerald-600 transition-all group-hover:gap-2">
          Voir la boutique
          <ChevronRight size={15} />
        </div>
      </div>
    </article>
  );

  const renderSkeleton = () => (
    <div
      className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
      aria-label="Chargement des favoris"
    >
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="flex animate-pulse gap-4 rounded-[24px] border border-slate-100 bg-white p-3"
        >
          <div className="h-28 w-28 shrink-0 rounded-[19px] bg-slate-100 sm:h-32 sm:w-32" />
          <div className="flex-1 space-y-3 py-2">
            <div className="h-4 w-3/4 rounded-full bg-slate-100" />
            <div className="h-4 w-1/3 rounded-full bg-slate-100" />
            <div className="h-3 w-1/2 rounded-full bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  );

  const renderEmpty = () => {
    let title = "Votre espace favoris est vide";
    let description =
      "Enregistrez les produits et les boutiques qui vous intéressent pour les retrouver facilement.";

    if (activeTab === "product") {
      title = "Aucun produit favori";
      description =
        "Ajoutez vos produits préférés à vos favoris pour les retrouver ici.";
    }

    if (activeTab === "store") {
      title = "Aucune boutique favorite";
      description =
        "Enregistrez vos boutiques préférées pour les retrouver rapidement.";
    }

    return (
      <div className="flex min-h-[340px] flex-col items-center justify-center rounded-[28px] border border-slate-100 bg-white px-6 py-12 text-center shadow-sm sm:min-h-[390px]">
        <div className="relative mb-5 flex h-24 w-24 items-center justify-center rounded-[30px] bg-gradient-to-br from-red-50 to-rose-100">
          <Heart
            size={39}
            strokeWidth={1.6}
            className="text-red-400"
          />
          <span className="absolute -right-1 -top-1 flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-md">
            <Sparkles size={15} className="text-amber-500" />
          </span>
        </div>

        <h2 className="mb-2 text-lg font-black tracking-tight text-slate-900 sm:text-xl">
          {title}
        </h2>

        <p className="max-w-sm text-sm leading-relaxed text-slate-500">
          {description}
        </p>

        <button
          type="button"
          onClick={() => router.push("/search")}
          className="mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-6 text-sm font-bold text-white shadow-lg shadow-emerald-600/15 transition-colors hover:bg-emerald-700 active:scale-[0.98]"
        >
          <ShoppingBag size={17} />
          Découvrir les produits
          <ChevronRight size={16} />
        </button>
      </div>
    );
  };

  const tabs: {
    key: Tab;
    label: string;
    icon: React.ReactNode;
    count: number;
  }[] = [
    {
      key: "all",
      label: "Tout",
      icon: <Heart size={16} />,
      count: favorites.length,
    },
    {
      key: "product",
      label: "Produits",
      icon: <ShoppingBag size={16} />,
      count: productFavorites.length,
    },
    {
      key: "store",
      label: "Boutiques",
      icon: <Store size={16} />,
      count: storeFavorites.length,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-slate-900">
      {/* HEADER */}
      <header className="sticky top-0 z-30 border-b border-slate-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3.5 sm:gap-5 sm:px-6 lg:px-8">
          <button
            type="button"
            aria-label="Retour"
            onClick={() => router.back()}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <ArrowLeft size={20} strokeWidth={2.1} />
          </button>

          <div className="min-w-0 flex-1">
            <div className="mb-0.5 flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-600">
                Marchiva
              </span>
            </div>
            <h1 className="truncate text-xl font-black tracking-tight text-slate-900 sm:text-2xl">
              Mes favoris
            </h1>
          </div>

          <div className="flex h-10 shrink-0 items-center gap-2 rounded-2xl bg-red-50 px-3.5">
            <Heart size={17} className="fill-red-500 text-red-500" />
            <span className="text-sm font-black tabular-nums text-red-500">
              {favorites.length}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pb-16 pt-7 sm:px-6 sm:pt-9 lg:px-8">
        {/* INTRODUCTION */}
        <section className="mb-7">
          <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5">
            <Heart size={13} className="fill-emerald-600 text-emerald-600" />
            <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-emerald-700">
              Votre sélection personnelle
            </span>
          </div>

          <h2 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl lg:text-[34px]">
            Retrouvez vos découvertes
          </h2>

          <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-500 sm:text-base">
            Tous les produits et les boutiques que vous avez enregistrés,
            réunis dans un seul espace.
          </p>
        </section>

        {/* ERREUR */}
        {errorMessage && (
          <div
            role="alert"
            className="mb-5 flex items-center gap-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
          >
            <AlertCircle size={18} className="shrink-0" />
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="ml-auto text-xs font-bold text-red-600"
            >
              Fermer
            </button>
          </div>
        )}

        {/* STATISTIQUES */}
        <section className="mb-7 grid grid-cols-2 gap-3 sm:gap-4">
          <div className="flex min-w-0 items-center gap-3 rounded-[24px] border border-slate-100 bg-white p-4 shadow-[0_4px_18px_rgba(15,23,42,0.035)] sm:p-5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 sm:h-14 sm:w-14">
              <ShoppingBag size={22} strokeWidth={1.9} />
            </div>
            <div className="min-w-0">
              <p className="text-2xl font-black leading-none tracking-tight text-slate-900 sm:text-3xl">
                {productFavorites.length}
              </p>
              <p className="mt-1.5 text-xs font-semibold text-slate-500 sm:text-sm">
                Produits
              </p>
            </div>
          </div>

          <div className="flex min-w-0 items-center gap-3 rounded-[24px] border border-slate-100 bg-white p-4 shadow-[0_4px_18px_rgba(15,23,42,0.035)] sm:p-5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 sm:h-14 sm:w-14">
              <Store size={22} strokeWidth={1.9} />
            </div>
            <div className="min-w-0">
              <p className="text-2xl font-black leading-none tracking-tight text-slate-900 sm:text-3xl">
                {storeFavorites.length}
              </p>
              <p className="mt-1.5 text-xs font-semibold text-slate-500 sm:text-sm">
                Boutiques
              </p>
            </div>
          </div>
        </section>

        {/* FILTRES */}
        <section className="mb-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-slate-800">
              Votre collection
            </h2>
            <span className="text-xs font-medium text-slate-400">
              {displayedFavorites.length} élément(s)
            </span>
          </div>

          <nav
            aria-label="Filtres des favoris"
            className="flex w-full gap-2 overflow-x-auto pb-1"
          >
            {tabs.map((tab) => {
              const isActive = activeTab === tab.key;

              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  aria-pressed={isActive}
                  className={`flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-2xl border px-4 text-sm font-bold transition-colors sm:px-5 ${
                    isActive
                      ? "border-emerald-600 bg-emerald-600 text-white shadow-md shadow-emerald-600/15"
                      : "border-slate-100 bg-white text-slate-600 hover:border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                  <span
                    className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-black ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </nav>
        </section>

        {/* CONTENU */}
        {loading ? (
          renderSkeleton()
        ) : displayedFavorites.length === 0 ? (
          renderEmpty()
        ) : (
          <div className="grid grid-cols-1 gap-3.5 sm:gap-4 md:grid-cols-2 xl:grid-cols-3">
            {displayedFavorites.map((item) =>
              item.type === "store"
                ? renderStoreCard(item)
                : renderProductCard(item)
            )}
          </div>
        )}

        {/* CONFIDENTIALITÉ */}
        {favorites.length > 0 && (
          <div className="mt-8 flex items-start gap-3 rounded-[24px] border border-emerald-100 bg-gradient-to-r from-emerald-50 to-white p-4 sm:items-center sm:p-5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-sm">
              <Heart size={20} />
            </div>

            <div className="min-w-0">
              <p className="text-sm font-extrabold text-slate-900">
                Vos favoris restent privés
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm">
                Votre sélection est conservée sur cet appareil et n'est pas
                visible par les autres utilisateurs.
              </p>
            </div>
          </div>
        )}
      </main>

      {/* MODALE DE CONFIRMATION */}
      {toRemove && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 p-3 sm:items-center sm:p-5"
          onClick={() => setToRemove(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="remove-favorite-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-[28px] bg-white p-6 shadow-2xl sm:rounded-[28px] sm:p-7"
          >
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-500">
              <Trash2 size={24} strokeWidth={1.8} />
            </div>

            <h3
              id="remove-favorite-title"
              className="text-xl font-black tracking-tight text-slate-900"
            >
              Retirer des favoris ?
            </h3>

            <p className="mt-2 text-sm leading-relaxed text-slate-500">
              Voulez-vous vraiment retirer{" "}
              <strong className="font-bold text-slate-800">
                {toRemove.nom ||
                  (toRemove.type === "store" ? "cette boutique" : "ce produit")}
              </strong>{" "}
              de votre sélection ?
            </p>

            <div className="mt-7 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setToRemove(null)}
                className="min-h-12 rounded-2xl border border-slate-200 bg-white text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50"
              >
                Annuler
              </button>

              <button
                type="button"
                onClick={() => {
                  removeFavorite(toRemove);
                  setToRemove(null);
                }}
                className="min-h-12 rounded-2xl bg-red-500 text-sm font-bold text-white transition-colors hover:bg-red-600 active:scale-[0.98]"
              >
                Oui, retirer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
