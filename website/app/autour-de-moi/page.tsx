
"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

import {
  MapPin,
  Navigation,
  Search,
  Store,
  Smartphone,
  Shirt,
  Home,
  ShoppingBasket,
  Car,
  Laptop,
  Sparkles,
  Wrench,
  Loader2,
  ArrowRight,
  LocateFixed,
  Radar,
  RefreshCw,
  MapPinned,
  X,
} from "lucide-react";

type Category = {
  name: string;
  icon: React.ElementType;
  color: string;
  terms: string[];
};

type NearbyStore = {
  id: string;
  nom_boutique: string;
  image: string | null;
  ville: string | null;
  commune: string | null;
  quartier: string | null;
  avenue: string | null;
  latitude: number | null;
  longitude: number | null;
  description: string | null;
  distance: number | null;
};

type Product = {
  id: string;
  nom: string | null;
  nom_produit: string | null;
  description: string | null;
  categorie: string | null;
  category: string | null;
  store_id: string;
};

const categories: Category[] = [
  {
    name: "Téléphones",
    icon: Smartphone,
    color: "blue",
    terms: ["telephone", "smartphone", "iphone", "samsung", "portable", "mobile"],
  },
  {
    name: "Mode",
    icon: Shirt,
    color: "pink",
    terms: ["mode", "vetement", "habit", "chaussure", "sac", "accessoire"],
  },
  {
    name: "Maison",
    icon: Home,
    color: "orange",
    terms: ["maison", "meuble", "decoration", "cuisine", "literie", "mobilier"],
  },
  {
    name: "Alimentation",
    icon: ShoppingBasket,
    color: "green",
    terms: ["alimentation", "aliment", "nourriture", "boisson", "fruit", "legume", "restaurant", "epicerie"],
  },
  {
    name: "Automobile",
    icon: Car,
    color: "red",
    terms: ["automobile", "voiture", "auto", "moto", "vehicule", "piece", "pneu"],
  },
  {
    name: "Électronique",
    icon: Laptop,
    color: "indigo",
    terms: ["electronique", "ordinateur", "laptop", "informatique", "tablette", "television", "electromenager"],
  },
  {
    name: "Beauté",
    icon: Sparkles,
    color: "purple",
    terms: ["beaute", "cosmetique", "parfum", "maquillage", "soin", "coiffure"],
  },
  {
    name: "Services",
    icon: Wrench,
    color: "amber",
    terms: ["service", "reparation", "formation", "transport", "livraison", "entretien"],
  },
];

function normalizeText(value: unknown): string {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const radius = 6371;
  const radians = (degrees: number) => (degrees * Math.PI) / 180;

  const dLat = radians(lat2 - lat1);
  const dLon = radians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(lat1)) *
      Math.cos(radians(lat2)) *
      Math.sin(dLon / 2) ** 2;

  return radius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getCoordinates(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function formatDistance(distance: number | null): string {
  if (distance === null) return "Distance inconnue";
  if (distance < 1) return `${Math.round(distance * 1000)} m`;
  return `${distance.toFixed(1).replace(".", ",")} km`;
}

function getActiveStoreIds(data: unknown): string[] {
  if (!Array.isArray(data)) return [];

  return data
    .map((item: unknown) => {
      if (typeof item === "string") return item;

      if (item && typeof item === "object") {
        const record = item as Record<string, unknown>;
        return String(
          record.store_id ?? record.id ?? record.active_store_id ?? ""
        );
      }

      return "";
    })
    .filter(Boolean);
}

export default function AutourDeMoiPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchText, setSearchText] = useState("");
  const [nearbyStores, setNearbyStores] = useState<NearbyStore[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [locationFound, setLocationFound] = useState(false);
  const [userCoordinates, setUserCoordinates] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [message, setMessage] = useState(
    "Appuyez sur MOI pour découvrir les boutiques autour de vous."
  );

  const fetchStores = async (
    latitude: number | null,
    longitude: number | null,
    categoryName: string | null,
    searchValue: string
  ) => {
    setLoading(true);
    setShowResults(true);
    setMessage("Recherche des boutiques Marchiva en cours...");

    try {
      const { data: activeData, error: activeError } =
        await supabase.rpc("get_active_store_ids");

      if (activeError) throw activeError;

      const activeIds = getActiveStoreIds(activeData);

      if (activeIds.length === 0) {
        setNearbyStores([]);
        setMessage("Aucune boutique active disponible pour le moment.");
        return;
      }

      const { data: storesData, error: storesError } = await supabase
        .from("stores")
        .select(`
          id,
          nom_boutique,
          image,
          ville,
          commune,
          quartier,
          avenue,
          latitude,
          longitude,
          description
        `)
        .in("id", activeIds);

      if (storesError) throw storesError;

      const stores = storesData ?? [];

      if (stores.length === 0) {
        setNearbyStores([]);
        setMessage("Aucune boutique disponible pour le moment.");
        return;
      }

      const { data: productsData, error: productsError } = await supabase
        .from("products")
        .select(`
          id,
          nom,
          nom_produit,
          description,
          categorie,
          category,
          store_id
        `)
        .in("store_id", activeIds)
        .eq("disponible", true)
        .eq("status", "active");

      if (productsError) {
        console.error("Erreur produits :", productsError);
      }

      const products = (productsData ?? []) as Product[];

      let filteredStores = stores;

      if (categoryName) {
        const category = categories.find(
          (item) => item.name === categoryName
        );

        if (category) {
          const matchingIds = new Set<string>();

          products.forEach((product) => {
            const categoryText = normalizeText(
              `${product.categorie ?? ""} ${product.category ?? ""}`
            );

            const productText = normalizeText(
              `${product.nom ?? ""} ${product.nom_produit ?? ""} ${product.description ?? ""}`
            );

            const matches = category.terms.some((term) => {
              const normalizedTerm = normalizeText(term);
              return (
                categoryText.includes(normalizedTerm) ||
                productText.includes(normalizedTerm)
              );
            });

            if (matches) matchingIds.add(String(product.store_id));
          });

          filteredStores = filteredStores.filter((store) =>
            matchingIds.has(String(store.id))
          );
        }
      }

      const normalizedSearch = normalizeText(searchValue);

      if (normalizedSearch) {
        filteredStores = filteredStores.filter((store) => {
          const storeText = normalizeText(
            [
              store.nom_boutique,
              store.ville,
              store.commune,
              store.quartier,
              store.avenue,
              store.description,
            ].join(" ")
          );

          const productText = products
            .filter((product) => String(product.store_id) === String(store.id))
            .map((product) =>
              normalizeText(
                `${product.nom ?? ""} ${product.nom_produit ?? ""} ${product.description ?? ""}`
              )
            )
            .join(" ");

          return (
            storeText.includes(normalizedSearch) ||
            productText.includes(normalizedSearch)
          );
        });
      }

      const preparedStores: NearbyStore[] = filteredStores.map((store) => {
        const storeLatitude = getCoordinates(store.latitude);
        const storeLongitude = getCoordinates(store.longitude);

        let distance: number | null = null;

        if (
          latitude !== null &&
          longitude !== null &&
          storeLatitude !== null &&
          storeLongitude !== null
        ) {
          distance = calculateDistance(
            latitude,
            longitude,
            storeLatitude,
            storeLongitude
          );
        }

        return {
          ...store,
          id: String(store.id),
          latitude: storeLatitude,
          longitude: storeLongitude,
          distance,
        } as NearbyStore;
      });

      preparedStores.sort((a, b) => {
        if (a.distance === null && b.distance === null) {
          return a.nom_boutique.localeCompare(b.nom_boutique);
        }
        if (a.distance === null) return 1;
        if (b.distance === null) return -1;
        return a.distance - b.distance;
      });

      const results = preparedStores.slice(0, 15);
      setNearbyStores(results);

      if (results.length === 0) {
        setMessage(
          normalizedSearch
            ? "Aucun résultat ne correspond à votre recherche."
            : categoryName
              ? `Aucune boutique trouvée dans la catégorie ${categoryName}.`
              : "Aucune boutique trouvée à proximité."
        );
      } else if (latitude !== null && longitude !== null) {
        setMessage(
          `${results.length} boutique(s) trouvée(s), classées par proximité.`
        );
      } else {
        setMessage(`${results.length} boutique(s) active(s) trouvée(s).`);
      }
    } catch (error) {
      console.error("Erreur radar Marchiva :", error);
      setNearbyStores([]);
      setMessage("Une erreur est survenue pendant la recherche. Réessayez.");
    } finally {
      setLoading(false);
    }
  };

  const detectLocation = (
    categoryName: string | null = selectedCategory,
    searchValue: string = searchText
  ) => {
    if (!navigator.geolocation) {
      setLocationFound(false);
      setUserCoordinates(null);
      setMessage("La géolocalisation n'est pas disponible sur cet appareil.");
      void fetchStores(null, null, categoryName, searchValue);
      return;
    }

    setLoading(true);
    setShowResults(true);
    setMessage("Détection de votre position...");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;

        setLocationFound(true);
        setUserCoordinates({ latitude, longitude });

        void fetchStores(latitude, longitude, categoryName, searchValue);
      },
      (error) => {
        console.error("Erreur géolocalisation :", error);

        setLocationFound(false);
        setUserCoordinates(null);

        const errorMessage =
          error.code === error.PERMISSION_DENIED
            ? "Autorisez la localisation dans votre navigateur pour trouver les boutiques les plus proches."
            : error.code === error.TIMEOUT
              ? "La localisation prend trop de temps. Réessayez."
              : "Impossible de déterminer votre position.";

        setMessage(errorMessage);

        void fetchStores(null, null, categoryName, searchValue);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 60000,
      }
    );
  };

  const handleCategoryClick = (categoryName: string) => {
    const nextCategory =
      selectedCategory === categoryName ? null : categoryName;

    setSelectedCategory(nextCategory);

    if (userCoordinates) {
      void fetchStores(
        userCoordinates.latitude,
        userCoordinates.longitude,
        nextCategory,
        searchText
      );
    } else {
      detectLocation(nextCategory, searchText);
    }
  };

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (userCoordinates) {
      void fetchStores(
        userCoordinates.latitude,
        userCoordinates.longitude,
        selectedCategory,
        searchText
      );
    } else {
      detectLocation(selectedCategory, searchText);
    }
  };

  const clearFilters = () => {
    setSelectedCategory(null);
    setSearchText("");

    if (userCoordinates) {
      void fetchStores(
        userCoordinates.latitude,
        userCoordinates.longitude,
        null,
        ""
      );
    } else {
      detectLocation(null, "");
    }
  };

  const getStoreAddress = (store: NearbyStore) =>
    [store.quartier, store.commune, store.ville]
      .filter(Boolean)
      .join(", ") || "Adresse non renseignée";

  const activeCategory = categories.find(
    (category) => category.name === selectedCategory
  );

  return (
    <main className="min-h-screen overflow-hidden bg-[#f7faf8] text-slate-800">
      <div className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-8 lg:px-10">

        {/* HEADER */}
        <header className="mb-10 flex flex-col items-center text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-green-100 bg-white px-4 py-2 shadow-sm">
            <span className="h-2 w-2 animate-pulse rounded-full bg-green-500" />
            <span className="text-[11px] font-extrabold tracking-[0.2em] text-green-700">
              MARCHIVA DISCOVERY
            </span>
          </div>

          <h1 className="text-3xl font-black tracking-tight text-slate-900 sm:text-5xl">
            Explorez votre{" "}
            <span className="text-green-500">environnement.</span>
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-7 text-slate-500 sm:text-base">
            Découvrez les boutiques, les produits et les bonnes adresses
            qui se trouvent autour de vous.
          </p>
        </header>

        {/* SEARCH */}
        <form
          onSubmit={handleSearch}
          className="mx-auto mb-12 flex max-w-2xl items-center gap-3 rounded-2xl border border-slate-200 bg-white p-2 shadow-[0_8px_30px_rgba(15,23,42,0.04)] transition focus-within:border-green-300 focus-within:ring-4 focus-within:ring-green-100"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-green-50 text-green-600">
            <Search size={20} />
          </div>

          <input
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Rechercher une boutique ou un produit..."
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"
          />

          {searchText && (
            <button
              type="button"
              onClick={() => setSearchText("")}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              aria-label="Effacer la recherche"
            >
              <X size={17} />
            </button>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex h-11 shrink-0 items-center gap-2 rounded-xl bg-green-500 px-5 text-sm font-bold text-white transition hover:bg-green-600 disabled:opacity-60"
          >
            <span className="hidden sm:inline">Rechercher</span>
            <ArrowRight size={18} />
          </button>
        </form>

        {/* RADAR SECTION */}
        <section className="relative mb-14 overflow-hidden rounded-[32px] border border-green-100 bg-white px-4 py-10 shadow-[0_20px_70px_rgba(22,163,74,0.07)] sm:px-10 sm:py-14">

          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-green-100/60 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full bg-blue-100/50 blur-3xl" />

          <div className="relative z-10 mb-8 text-center">
            <div className="mb-3 inline-flex items-center gap-2 text-green-600">
              <Radar size={20} />
              <span className="text-xs font-extrabold tracking-[0.2em]">
                RADAR INTERACTIF
              </span>
            </div>

            <h2 className="text-2xl font-black text-slate-900 sm:text-3xl">
              Qu'y a-t-il près de vous ?
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Lancez le radar ou sélectionnez une catégorie.
            </p>
          </div>

          {/* RADAR VISUAL */}
          <div className="relative z-10 mx-auto flex w-full max-w-[420px] items-center justify-center py-4">
            <div className="relative aspect-square w-full">

              <div className="absolute inset-[3%] rounded-full border border-green-200/80" />
              <div className="absolute inset-[15%] rounded-full border border-green-200/80" />
              <div className="absolute inset-[27%] rounded-full border border-green-200/80" />
              <div className="absolute inset-[39%] rounded-full border border-green-200/80" />

              <div className="absolute left-1/2 top-1/2 h-px w-[94%] -translate-x-1/2 -translate-y-1/2 bg-green-200/70" />
              <div className="absolute left-1/2 top-1/2 h-[94%] w-px -translate-x-1/2 -translate-y-1/2 bg-green-200/70" />

              <div className="absolute left-1/2 top-1/2 h-[70%] w-[70%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-green-300/70" />

              {/* Animated radar sweep */}
              <div className="absolute inset-[3%] animate-[spin_5s_linear_infinite] rounded-full bg-[conic-gradient(from_0deg,transparent_0deg,rgba(34,197,94,0.02)_230deg,rgba(34,197,94,0.22)_360deg)]" />

              {/* Radar signals */}
              <span className="absolute left-[25%] top-[24%] h-3 w-3 rounded-full bg-green-500 shadow-[0_0_0_6px_rgba(34,197,94,0.12)]">
                <span className="absolute inset-0 animate-ping rounded-full bg-green-400 opacity-70" />
              </span>

              <span className="absolute right-[24%] top-[35%] h-2.5 w-2.5 rounded-full bg-blue-500 shadow-[0_0_0_6px_rgba(59,130,246,0.12)]" />

              <span className="absolute bottom-[23%] left-[31%] h-2.5 w-2.5 rounded-full bg-orange-500 shadow-[0_0_0_6px_rgba(249,115,22,0.12)]" />

              <span className="absolute bottom-[28%] right-[25%] h-3 w-3 rounded-full bg-green-500 shadow-[0_0_0_6px_rgba(34,197,94,0.12)]">
                <span className="absolute inset-0 animate-ping rounded-full bg-green-400 opacity-70" />
              </span>

              {/* Central location button */}
              <button
                type="button"
                onClick={() => detectLocation(null, searchText)}
                disabled={loading}
                className="absolute left-1/2 top-1/2 z-20 flex h-28 w-28 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border-[7px] border-white bg-gradient-to-br from-green-400 to-green-600 text-white shadow-[0_12px_35px_rgba(22,163,74,0.35)] transition duration-300 hover:scale-105 hover:shadow-[0_16px_40px_rgba(22,163,74,0.4)] disabled:cursor-wait disabled:opacity-80 sm:h-32 sm:w-32"
              >
                {loading ? (
                  <Loader2 className="mb-1 h-7 w-7 animate-spin" />
                ) : (
                  <LocateFixed className="mb-1 h-7 w-7" />
                )}

                <span className="text-lg font-black tracking-widest">
                  MOI
                </span>

                <span className="mt-0.5 text-[9px] font-bold tracking-[0.18em] text-green-50">
                  {loading ? "RECHERCHE..." : "LOCALISER"}
                </span>
              </button>
            </div>
          </div>

          <div className="relative z-10 mt-5 text-center">
            <div className="inline-flex items-center gap-2 rounded-full bg-slate-50 px-4 py-2 text-xs font-medium text-slate-500">
              <span
                className={`h-2 w-2 rounded-full ${
                  locationFound ? "bg-green-500" : "bg-slate-300"
                }`}
              />
              {locationFound
                ? "Votre position est détectée"
                : "En attente de votre position"}
            </div>
          </div>

          {/* CATEGORIES */}
          <div className="relative z-10 mx-auto mt-12 max-w-5xl">
            <div className="mb-5 flex flex-col items-center justify-between gap-3 sm:flex-row">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  Explorer par catégorie
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Touchez une catégorie pour rechercher les boutiques correspondantes.
                </p>
              </div>

              {selectedCategory && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-2 rounded-full bg-green-50 px-4 py-2 text-xs font-bold text-green-700 transition hover:bg-green-100"
                >
                  <X size={14} />
                  Effacer le filtre
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {categories.map((category) => {
                const Icon = category.icon;
                const active = selectedCategory === category.name;

                const colorClasses: Record<string, string> = {
                  blue: "bg-blue-50 text-blue-600",
                  pink: "bg-pink-50 text-pink-600",
                  orange: "bg-orange-50 text-orange-600",
                  green: "bg-green-50 text-green-600",
                  red: "bg-red-50 text-red-600",
                  indigo: "bg-indigo-50 text-indigo-600",
                  purple: "bg-purple-50 text-purple-600",
                  amber: "bg-amber-50 text-amber-700",
                };

                return (
                  <button
                    key={category.name}
                    type="button"
                    onClick={() => handleCategoryClick(category.name)}
                    disabled={loading}
                    aria-pressed={active}
                    className={`group flex min-h-[86px] items-center gap-3 rounded-2xl border p-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md disabled:cursor-wait disabled:opacity-60 sm:p-4 ${
                      active
                        ? "border-green-500 bg-green-50 shadow-md ring-2 ring-green-100"
                        : "border-slate-100 bg-white hover:border-green-200"
                    }`}
                  >
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                        colorClasses[category.color]
                      }`}
                    >
                      <Icon size={21} strokeWidth={2.2} />
                    </span>

                    <span className="min-w-0">
                      <span className="block text-xs font-extrabold text-slate-800 sm:text-sm">
                        {category.name}
                      </span>
                      <span className="mt-1 block text-[10px] font-medium text-slate-400">
                        {active ? "Sélectionné" : "Explorer"}
                      </span>
                    </span>

                    {active && (
                      <span className="ml-auto h-2 w-2 shrink-0 rounded-full bg-green-500" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* RESULTS */}
        {showResults && (
          <section className="scroll-mt-8" id="radar-results">
            <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <div className="mb-2 flex items-center gap-2 text-xs font-extrabold tracking-widest text-green-600">
                  <MapPinned size={16} />
                  RÉSULTATS DU RADAR
                </div>

                <h2 className="text-2xl font-black text-slate-900">
                  {activeCategory
                    ? `Boutiques : ${activeCategory.name}`
                    : "Boutiques à proximité"}
                </h2>

                <p className="mt-2 text-sm text-slate-500">{message}</p>
              </div>

              <button
                type="button"
                onClick={() =>
                  detectLocation(selectedCategory, searchText)
                }
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-bold text-slate-600 shadow-sm transition hover:border-green-300 hover:text-green-700 disabled:opacity-50"
              >
                <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
                Actualiser
              </button>
            </div>

            {loading ? (
              <div className="flex flex-col items-center justify-center rounded-3xl border border-slate-100 bg-white px-6 py-16 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-green-50 text-green-600">
                  <Loader2 size={30} className="animate-spin" />
                </div>
                <h3 className="font-bold text-slate-800">
                  Le radar recherche...
                </h3>
                <p className="mt-2 text-sm text-slate-500">
                  Nous recherchons les boutiques disponibles.
                </p>
              </div>
            ) : nearbyStores.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {nearbyStores.map((store) => (
                  <button
                    key={store.id}
                    type="button"
                    onClick={() => router.push(`/boutiques/${store.id}`)}
                    className="group overflow-hidden rounded-3xl border border-slate-100 bg-white text-left shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-green-200 hover:shadow-xl"
                  >
                    <div className="relative h-48 overflow-hidden bg-slate-100">
                      {store.image ? (
                        <img
                          src={store.image}
                          alt={store.nom_boutique}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-green-50 to-blue-50">
                          <Store size={48} className="text-green-300" />
                        </div>
                      )}

                      <div className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1.5 text-[10px] font-extrabold text-green-700 shadow-sm backdrop-blur">
                        BOUTIQUE MARCHIVA
                      </div>

                      {store.distance !== null && (
                        <div className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-green-500 px-3 py-2 text-xs font-bold text-white shadow-lg">
                          <Navigation size={13} />
                          {formatDistance(store.distance)}
                        </div>
                      )}
                    </div>

                    <div className="p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="truncate text-lg font-extrabold text-slate-900 transition group-hover:text-green-600">
                            {store.nom_boutique || "Boutique Marchiva"}
                          </h3>
                          <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                            <MapPin size={14} className="shrink-0 text-green-500" />
                            <span className="truncate">
                              {getStoreAddress(store)}
                            </span>
                          </p>
                        </div>

                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-green-50 text-green-600 transition group-hover:bg-green-500 group-hover:text-white">
                          <ArrowRight size={17} />
                        </span>
                      </div>

                      <div className="mt-5 border-t border-slate-100 pt-4">
                        <span className="text-xs font-bold text-green-600">
                          Découvrir la boutique
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="rounded-3xl border border-slate-100 bg-white px-6 py-14 text-center">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-50 text-slate-400">
                  <Store size={30} />
                </div>

                <h3 className="text-lg font-extrabold text-slate-800">
                  Aucune boutique trouvée
                </h3>

                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                  {message}
                </p>

                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-6 rounded-xl bg-green-500 px-5 py-3 text-xs font-bold text-white transition hover:bg-green-600"
                >
                  Voir toutes les boutiques
                </button>
              </div>
            )}
          </section>
        )}

        {/* INITIAL STATE */}
        {!showResults && (
          <div className="mx-auto max-w-2xl rounded-3xl border border-slate-100 bg-white px-6 py-8 text-center shadow-sm">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-green-50 text-green-600">
              <LocateFixed size={24} />
            </div>
            <h3 className="font-extrabold text-slate-900">
              Prêt à explorer ?
            </h3>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Lancez le radar avec le bouton MOI ou choisissez une catégorie
              pour commencer votre découverte.
            </p>
          </div>
        )}

      </div>
    </main>
  );
}
