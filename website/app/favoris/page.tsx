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

  // =========================================================
  // CHARGER LES FAVORIS
  // =========================================================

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
      console.log("Erreur chargement favoris:", error);
      setFavorites([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // =========================================================
  // ACTUALISATION AUTOMATIQUE (Ã©quivalent useFocusEffect)
  // =========================================================

  useEffect(() => {
    loadFavorites();

    const onFocus = () => loadFavorites();
    const onVisibility = () => {
      if (document.visibilityState === "visible") loadFavorites();
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === FAVORITES_KEY || e.key === null) loadFavorites();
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

  // =========================================================
  // COMPTEURS
  // =========================================================

  const productFavorites = favorites.filter((item) => item.type === "product");
  const storeFavorites = favorites.filter((item) => item.type === "store");

  // =========================================================
  // FAVORIS AFFICHÃ‰S
  // =========================================================

  const displayedFavorites =
    activeTab === "product"
      ? productFavorites
      : activeTab === "store"
        ? storeFavorites
        : favorites;

  // =========================================================
  // SUPPRIMER UN FAVORI
  // =========================================================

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
      console.log("Erreur suppression favori:", error);
      setErrorMessage("Impossible de supprimer ce favori pour le moment.");
    }
  };

  // =========================================================
  // CONFIRMATION SUPPRESSION
  // =========================================================

  const confirmRemove = (item: FavoriteItem) => {
    setErrorMessage(null);
    setToRemove(item);
  };

  // =========================================================
  // OUVRIR UN FAVORI
  // =========================================================

  const openFavorite = (item: FavoriteItem) => {
    if (item.type === "store") {
      router.push(`/store/${item.id}`);
      return;
    }

    router.push(`/product/${item.id}`);
  };

  // =========================================================
  // FORMAT PRIX
  // =========================================================

  const formatPrice = (item: FavoriteItem) => {
    if (item.prix !== null && item.prix !== undefined) {
      const price = Number(item.prix);

      if (Number.isFinite(price)) {
        return `${price.toLocaleString("fr-FR")} ${String(item.monnaie || "USD").toUpperCase() === "CDF" ? "CDF" : "USD"}`;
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

  // =========================================================
  // ADRESSE BOUTIQUE
  // =========================================================

  const getStoreLocation = (item: FavoriteItem) => {
    const parts = [item.quartier, item.commune, item.ville].filter(
      (value) => value && String(value).trim()
    );

    if (parts.length === 0) {
      return "Localisation non renseignÃ©e";
    }

    return parts.join(", ");
  };

  // =========================================================
  // PROPS D'ACCESSIBILITÃ‰ POUR CARTE CLIQUABLE
  // =========================================================

  const clickableProps = (item: FavoriteItem) => ({
    role: "link" as const,
    tabIndex: 0,
    onClick: () => openFavorite(item),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openFavorite(item);
      }
    },
  });

  // =========================================================
  // BOUTON SUPPRIMER
  // =========================================================

  const DeleteButton = ({ item }: { item: FavoriteItem }) => (
    <button
      type="button"
      aria-label="Retirer des favoris"
      onClick={(e) => {
        e.stopPropagation();
        confirmRemove(item);
      }}
      onKeyDown={(e) => e.stopPropagation()}
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-red-50 hover:text-red-500 dark:text-slate-500 dark:hover:bg-red-500/10"
    >
      <Trash2 size={17} strokeWidth={2} />
    </button>
  );

  // =========================================================
  // CARTE PRODUIT
  // =========================================================

  const renderProductCard = (item: FavoriteItem) => {
    const price = formatPrice(item);

    return (
      <div
        key={`product-${item.id}`}
        {...clickableProps(item)}
        className="group flex cursor-pointer gap-4 rounded-3xl border border-slate-200 bg-white p-3 shadow-sm outline-none transition duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-lg focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-500/50"
      >
        <div className="relative flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-slate-100 dark:bg-slate-800 sm:h-32 sm:w-32">
          {item.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.image}
              alt={item.nom || "Produit"}
              loading="lazy"
              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            />
          ) : (
            <ShoppingBag
              size={30}
              strokeWidth={1.7}
              className="text-slate-400"
            />
          )}

          <span className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/95 shadow dark:bg-slate-900/90">
            <Heart size={14} className="fill-red-500 text-red-500" />
          </span>
        </div>

        <div className="flex min-w-0 flex-1 flex-col py-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-2 text-sm font-extrabold leading-snug text-slate-900 dark:text-slate-100 sm:text-base">
              {item.nom || "Produit"}
            </h3>
            <DeleteButton item={item} />
          </div>

          {price && (
            <p className="mt-1 text-base font-extrabold text-emerald-600 dark:text-emerald-400">
              {price}
            </p>
          )}

          {item.store_id && (
            <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <Store size={13} strokeWidth={2} />
              <span className="truncate">Voir la boutique</span>
            </div>
          )}

          <div className="mt-auto flex items-center gap-1 pt-2 text-xs font-bold text-blue-600 transition group-hover:gap-2 dark:text-blue-400">
            Voir le produit
            <ChevronRight size={16} />
          </div>
        </div>
      </div>
    );
  };

  // =========================================================
  // CARTE BOUTIQUE
  // =========================================================

  const renderStoreCard = (item: FavoriteItem) => {
    return (
      <div
        key={`store-${item.id}`}
        {...clickableProps(item)}
        className="group flex cursor-pointer gap-4 rounded-3xl border border-slate-200 bg-white p-3 shadow-sm outline-none transition duration-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-lg focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-500/50"
      >
        <div className="relative flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-slate-100 dark:bg-slate-800 sm:h-32 sm:w-32">
          {item.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.image}
              alt={item.nom || "Boutique"}
              loading="lazy"
              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            />
          ) : (
            <Store size={32} strokeWidth={1.7} className="text-slate-400" />
          )}

          <span className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/95 shadow dark:bg-slate-900/90">
            <Heart size={14} className="fill-red-500 text-red-500" />
          </span>
        </div>

        <div className="flex min-w-0 flex-1 flex-col py-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-2 text-sm font-extrabold leading-snug text-slate-900 dark:text-slate-100 sm:text-base">
              {item.nom || "Boutique"}
            </h3>
            <DeleteButton item={item} />
          </div>

          <div className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Boutique enregistrÃ©e
          </div>

          <div className="mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            <MapPin size={13} strokeWidth={2} className="mt-0.5 shrink-0" />
            <span className="line-clamp-2">{getStoreLocation(item)}</span>
          </div>

          <div className="mt-auto flex items-center gap-1 pt-2 text-xs font-bold text-emerald-600 transition group-hover:gap-2 dark:text-emerald-400">
            Voir la boutique
            <ChevronRight size={16} />
          </div>
        </div>
      </div>
    );
  };

  // =========================================================
  // SQUELETTE DE CHARGEMENT
  // =========================================================

  const renderSkeleton = () => (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="flex animate-pulse gap-4 rounded-3xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="h-28 w-28 rounded-2xl bg-slate-200 dark:bg-slate-800 sm:h-32 sm:w-32" />
          <div className="flex-1 space-y-3 py-2">
            <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-4 w-1/3 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-3 w-1/2 rounded bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>
      ))}
    </div>
  );

  // =========================================================
  // Ã‰TAT VIDE
  // =========================================================

  const renderEmpty = () => {
    let title = "Aucun favori";
    let description =
      "Ajoutez des produits ou des boutiques Ã  vos favoris pour les retrouver facilement.";

    if (activeTab === "product") {
      title = "Aucun produit favori";
      description =
        "Lorsque vous aimez un produit, ajoutez-le Ã  vos favoris pour le retrouver ici.";
    }

    if (activeTab === "store") {
      title = "Aucune boutique favorite";
      description =
        "Ajoutez vos boutiques prÃ©fÃ©rÃ©es Ã  vos favoris pour les retrouver rapidement.";
    }

    return (
      <div className="flex min-h-[340px] flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
        <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-3xl bg-red-50 dark:bg-red-500/10">
          <Heart size={34} strokeWidth={1.8} className="text-red-500" />
        </div>

        <h2 className="mb-2 text-lg font-extrabold text-slate-900 dark:text-slate-100">
          {title}
        </h2>

        <p className="max-w-sm text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          {description}
        </p>

        <button
          type="button"
          onClick={() => router.push("/search")}
          className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700 active:scale-95"
        >
          <ShoppingBag size={17} strokeWidth={2.1} />
          DÃ©couvrir les produits
        </button>
      </div>
    );
  };

  // =========================================================
  // ONGLETS
  // =========================================================

  const tabs: {
    key: Tab;
    label: string;
    icon: React.ReactNode;
    count: number;
    active: string;
  }[] = [
    {
      key: "all",
      label: "Tout",
      icon: <Heart size={16} />,
      count: favorites.length,
      active: "bg-emerald-600 border-emerald-600",
    },
    {
      key: "product",
      label: "Produits",
      icon: <ShoppingBag size={16} />,
      count: productFavorites.length,
      active: "bg-blue-600 border-blue-600",
    },
    {
      key: "store",
      label: "Boutiques",
      icon: <Store size={16} />,
      count: storeFavorites.length,
      active: "bg-emerald-600 border-emerald-600",
    },
  ];

  // =========================================================
  // RENDU
  // =========================================================

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* HEADER */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/80 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/80">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3 sm:px-6">
          <button
            type="button"
            aria-label="Retour"
            onClick={() => router.back()}
            className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 active:scale-95 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <ArrowLeft size={20} strokeWidth={2.1} />
          </button>

          <div className="min-w-0 flex-1">
            <div className="mb-0.5 flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">
                Marchiva
              </span>
            </div>
            <h1 className="truncate text-xl font-black tracking-tight sm:text-2xl">
              Mes favoris
            </h1>
          </div>

          <div className="flex h-10 items-center gap-2 rounded-2xl bg-red-50 px-3.5 dark:bg-red-500/10">
            <Heart size={17} className="fill-red-500 text-red-500" />
            <span className="text-sm font-black text-red-500">
              {favorites.length}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6">
        {/* INTRO */}
        <section className="mb-6">
          <h2 className="mb-1.5 text-2xl font-black tracking-tight sm:text-3xl">
            Retrouvez vos dÃ©couvertes
          </h2>
          <p className="max-w-xl text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            Vos produits et boutiques favoris sont enregistrÃ©s directement sur
            cet appareil.
          </p>
        </section>

        {/* ERREUR */}
        {errorMessage && (
          <div
            role="alert"
            className="mb-5 flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
          >
            <AlertCircle size={18} />
            {errorMessage}
          </div>
        )}

        {/* STATISTIQUES */}
        <section className="mb-6 grid grid-cols-2 gap-3 sm:gap-4">
          <div className="flex items-center gap-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-500/10">
              <ShoppingBag size={20} strokeWidth={2} className="text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-black leading-none">
                {productFavorites.length}
              </p>
              <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                Produits
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 dark:bg-emerald-500/10">
              <Store size={20} strokeWidth={2} className="text-emerald-600" />
            </div>
            <div>
              <p className="text-2xl font-black leading-none">
                {storeFavorites.length}
              </p>
              <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                Boutiques
              </p>
            </div>
          </div>
        </section>

        {/* FILTRES */}
        <nav
          aria-label="Filtres"
          className="mb-6 flex gap-2 overflow-x-auto pb-1 sm:gap-3"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.key;

            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                aria-pressed={isActive}
                className={`flex min-h-[44px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-2xl border px-4 text-sm font-bold transition active:scale-95 sm:flex-none sm:px-6 ${
                  isActive
                    ? `${tab.active} text-white shadow-md`
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                {tab.icon}
                {tab.label}
                <span
                  className={`flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-black ${
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </nav>

        {/* CONTENU */}
        {loading ? (
          renderSkeleton()
        ) : displayedFavorites.length === 0 ? (
          renderEmpty()
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {displayedFavorites.map((item) =>
              item.type === "store"
                ? renderStoreCard(item)
                : renderProductCard(item)
            )}
          </div>
        )}

        {/* CONSEIL */}
        {favorites.length > 0 && (
          <div className="mt-8 flex items-center gap-4 rounded-3xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900 dark:bg-emerald-950/40">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white dark:bg-emerald-500/10">
              <Heart size={20} className="text-emerald-600" />
            </div>
            <div>
              <p className="text-sm font-extrabold">Vos favoris sont privÃ©s</p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Ils sont conservÃ©s sur votre appareil et ne sont pas visibles
                par les autres utilisateurs.
              </p>
            </div>
          </div>
        )}
      </main>

      {/* MODALE DE CONFIRMATION */}
      {toRemove && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-4 backdrop-blur-sm sm:items-center"
          onClick={() => setToRemove(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl dark:bg-slate-900"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 dark:bg-red-500/10">
              <Trash2 size={22} className="text-red-500" />
            </div>

            <h3 className="text-lg font-black">Retirer des favoris</h3>

            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              Voulez-vous retirer{" "}
              {toRemove.type === "store" ? "cette boutique" : "ce produit"} de
              vos favoris ?
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setToRemove(null)}
                className="rounded-2xl border border-slate-200 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => {
                  removeFavorite(toRemove);
                  setToRemove(null);
                }}
                className="rounded-2xl bg-red-500 py-3 text-sm font-bold text-white transition hover:bg-red-600 active:scale-95"
              >
                Retirer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}