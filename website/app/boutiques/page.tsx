"use client";

import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, MapPin, Package, RefreshCw, Search, ShieldCheck, Store, X } from "lucide-react";

import { supabase } from "@/lib/supabase";

/* ---------------------------------- Types --------------------------------- */

type StoreRow = {
  id: number | string;
  nom_boutique?: string | null;
  description?: string | null;
  ville?: string | null;
  commune?: string | null;
  quartier?: string | null;
  avenue?: string | null;
  image?: string | null;
  created_at?: string | null;
};

type RankedStore = StoreRow & {
  productCount: number;
  popularityScore: number;
  isPopular: boolean;
};

/* --------------------------------- Helpers -------------------------------- */

function normalizeText(value: unknown): string {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .toLowerCase()
    .trim();
}

// "bukavu", "BUKAVU " et "Bukavu" deviennent "Bukavu"
function formatCity(value?: string | null) {
  return String(value || "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase()
    .replace(/(^|[\s-])(\p{L})/gu, (_, separator, letter) => separator + letter.toUpperCase());
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  let previous = Array.from({ length: a.length + 1 }, (_, i) => i);

  for (let i = 1; i <= b.length; i++) {
    const current = [i];
    for (let j = 1; j <= a.length; j++) {
      current[j] =
        b[i - 1] === a[j - 1]
          ? previous[j - 1]
          : Math.min(previous[j - 1], current[j - 1], previous[j]) + 1;
    }
    previous = current;
  }

  return previous[a.length];
}

function getSearchScore(store: StoreRow, search: string): number {
  const fields: [unknown, number, number][] = [
    [store.nom_boutique, 100, 80],
    [store.ville, 70, 55],
    [store.commune, 65, 50],
    [store.quartier, 60, 45],
    [store.avenue, 55, 40],
    [store.description, 30, 25],
  ];
  const maxDistance = search.length <= 4 ? 1 : 2;
  let best = 0;

  for (const [raw, exactScore, containsScore] of fields) {
    const value = normalizeText(raw);
    if (!value) continue;

    if (value === search) best = Math.max(best, exactScore);
    else if (value.includes(search)) best = Math.max(best, containsScore);
    else if (
      value.split(" ").some((word) => word.length >= 2 && levenshtein(search, word) <= maxDistance)
    ) {
      best = Math.max(best, containsScore - 5);
    }
  }

  return best;
}

/* ------------------------------- Composants ------------------------------- */

const StoreCard = memo(function StoreCard({ store }: { store: RankedStore }) {
  const [failed, setFailed] = useState(false);
  const name = store.nom_boutique || "Boutique";
  const image = store.image
    ? `${store.image}${store.image.includes("?") ? "&" : "?"}v=${store.id}`
    : "";
  const address = [store.commune, store.quartier, store.avenue].filter(Boolean).join(" • ");

  return (
    <Link
      href={`/store/${store.id}`}
      className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white transition hover:-translate-y-1 hover:border-emerald-500 hover:shadow-xl hover:shadow-emerald-900/10"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-emerald-50">
        {image && !failed ? (
          <img
            src={image}
            alt={name}
            loading="lazy"
            decoding="async"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-emerald-700">
            <Store size={40} strokeWidth={1.5} />
          </div>
        )}
        {store.isPopular && (
          <span className="absolute left-3 top-3 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white">
            Populaire
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center gap-1.5">
          <h2 className="truncate text-lg font-extrabold tracking-tight">{name}</h2>
          <ShieldCheck size={17} className="shrink-0 text-emerald-600" />
        </div>

        {store.description?.trim() && (
          <p className="mt-1 line-clamp-2 text-sm leading-5 text-neutral-600">{store.description.trim()}</p>
        )}

        <p className="mt-3 flex items-center gap-1.5 text-sm font-bold">
          <MapPin size={15} className="shrink-0 text-emerald-700" />
          <span className="truncate">{formatCity(store.ville) || "RDC"}</span>
        </p>
        {address && <p className="mt-0.5 line-clamp-1 pl-[21px] text-xs text-neutral-500">{address}</p>}

        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
          <span className="flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-2 text-xs font-bold text-emerald-800">
            <Package size={14} />
            {store.productCount} produit{store.productCount !== 1 ? "s" : ""}
          </span>
          <span className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white group-hover:bg-emerald-700">
            Visiter <ArrowRight size={14} />
          </span>
        </div>
      </div>
    </Link>
  );
});

/* ---------------------------------- Page ---------------------------------- */

export default function StoresPage() {
  const [stores, setStores] = useState<RankedStore[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [city, setCity] = useState(""); // clé normalisée de la ville choisie
  const busy = useRef(false);
  const lastLoad = useRef(0);

  const loadStores = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;

    try {
      const { data: activeStores, error: activeError } = await supabase.rpc("get_active_store_ids");
      if (activeError) throw activeError;

      const ids = (activeStores || [])
        .map((item: { store_id?: number | string | null }) => Number(item.store_id))
        .filter((id: number) => Number.isFinite(id));

      if (!ids.length) {
        setStores([]);
        setError(false);
        return;
      }

      const [storesResult, productsResult] = await Promise.all([
        supabase
          .from("stores")
          .select("id, nom_boutique, description, ville, commune, quartier, avenue, image, created_at")
          .in("id", ids),
        supabase
          .from("products")
          .select("store_id")
          .eq("disponible", true)
          .eq("status", "active")
          .in("store_id", ids),
      ]);

      if (storesResult.error) throw storesResult.error;
      if (productsResult.error) console.log("ERREUR PRODUITS :", productsResult.error);

      const counts: Record<string, number> = {};
      (productsResult.data || []).forEach((product) => {
        const key = String(product.store_id);
        counts[key] = (counts[key] || 0) + 1;
      });

      const time = (value?: string | null) => new Date(value || 0).getTime();

      const ranked = ((storesResult.data || []) as StoreRow[])
        .map((store) => {
          const productCount = counts[String(store.id)] || 0;
          const days = store.created_at ? Math.max(0, (Date.now() - time(store.created_at)) / 86_400_000) : 0;
          return { ...store, productCount, popularityScore: productCount * 10 + Math.min(20, days / 7) };
        })
        .sort((a, b) => b.popularityScore - a.popularityScore || time(b.created_at) - time(a.created_at))
        .map((store, index) => ({ ...store, isPopular: index < 10 }));

      setStores(ranked);
      setError(false);
    } catch (loadError) {
      // Les boutiques déjà affichées sont conservées
      console.log("ERREUR STORES :", loadError);
      setError(true);
    } finally {
      busy.current = false;
      lastLoad.current = Date.now();
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStores();

    // Au retour sur la page : une actualisation toutes les 30 s au maximum
    const onReturn = () => {
      if (document.visibilityState === "visible" && Date.now() - lastLoad.current > 30_000) {
        void loadStores();
      }
    };

    window.addEventListener("focus", onReturn);
    document.addEventListener("visibilitychange", onReturn);
    return () => {
      window.removeEventListener("focus", onReturn);
      document.removeEventListener("visibilitychange", onReturn);
    };
  }, [loadStores]);

  // Une seule entrée par ville, quelle que soit l'écriture
  const cities = useMemo(() => {
    const unique = new Map<string, string>();
    stores.forEach((store) => {
      const key = normalizeText(store.ville);
      if (key && !unique.has(key)) unique.set(key, formatCity(store.ville));
    });
    return Array.from(unique, ([key, label]) => ({ key, label })).sort((a, b) =>
      a.label.localeCompare(b.label, "fr")
    );
  }, [stores]);

  const deferredSearch = useDeferredValue(searchText);

  const filtered = useMemo(() => {
    const list = city ? stores.filter((store) => normalizeText(store.ville) === city) : stores;
    const query = normalizeText(deferredSearch);
    if (!query) return list;

    return list
      .map((store) => ({ store, score: getSearchScore(store, query) }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score || b.store.popularityScore - a.store.popularityScore)
      .map((entry) => entry.store);
  }, [stores, deferredSearch, city]);

  const grid = "grid gap-4 sm:grid-cols-2 lg:grid-cols-3";
  const chip = (active: boolean) =>
    `shrink-0 rounded-lg border px-4 py-2 text-sm font-bold ${
      active ? "border-emerald-600 bg-emerald-600 text-white" : "border-neutral-200 bg-white text-neutral-700"
    }`;

  return (
    <div className="min-h-screen bg-[#f6fbf8] text-neutral-900 [color-scheme:only_light]">
      <header className="rounded-b-3xl bg-emerald-600 px-4 pb-6 pt-8">
        <div className="mx-auto max-w-6xl">
          <Link href="/" className="text-lg font-extrabold text-white">Marchiva</Link>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">Boutiques</h1>
          <p className="mt-1 text-sm text-emerald-50">Trouvez un vendeur près de chez vous.</p>

          <div className="mt-5 flex max-w-2xl items-center gap-2 rounded-xl bg-white px-3.5 shadow-lg">
            <Search size={20} className="shrink-0 text-emerald-700" />
            <input
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Rechercher une boutique, une ville..."
              aria-label="Rechercher une boutique"
              enterKeyHint="search"
              autoCapitalize="none"
              spellCheck={false}
              className="min-w-0 flex-1 bg-transparent py-3.5 text-base outline-none placeholder:text-neutral-400"
            />
            {searchText && (
              <button type="button" aria-label="Effacer la recherche" onClick={() => setSearchText("")} className="p-1 text-neutral-500">
                <X size={18} />
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-12 pt-4">
        {cities.length > 1 && (
          <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
            {[{ key: "", label: "Toutes les villes" }, ...cities].map((item) => (
              <button
                key={item.key || "toutes"}
                type="button"
                onClick={() => setCity(item.key)}
                aria-pressed={city === item.key}
                className={chip(city === item.key)}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}

        {error && (
          <div role="status" className="mb-4 flex items-center justify-between gap-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <span>Chargement impossible. Vérifiez votre connexion.</span>
            <button type="button" onClick={() => void loadStores()} className="flex shrink-0 items-center gap-1.5 font-bold">
              <RefreshCw size={15} /> Réessayer
            </button>
          </div>
        )}

        {loading ? (
          <div className={grid} aria-busy="true" aria-label="Chargement des boutiques">
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <div key={item} className="h-72 animate-pulse rounded-2xl bg-emerald-100/60" />
            ))}
          </div>
        ) : filtered.length ? (
          <>
            <p className="mb-3 text-sm font-bold">
              {filtered.length} boutique{filtered.length !== 1 ? "s" : ""}
              {searchText.trim() ? ` pour « ${searchText.trim()} »` : ""}
            </p>
            <div className={grid}>
              {filtered.map((store) => <StoreCard key={store.id} store={store} />)}
            </div>
          </>
        ) : (
          !error && (
            <div className="rounded-2xl border border-dashed border-emerald-300 bg-white px-6 py-12 text-center">
              <Store size={40} className="mx-auto text-emerald-700" />
              <p className="mt-3 font-extrabold">Aucune boutique trouvée</p>
              <p className="mt-1 text-sm text-neutral-600">
                {searchText.trim() || city
                  ? "Essayez un autre nom, une autre ville ou un autre quartier."
                  : "Aucune boutique avec un abonnement actif pour le moment."}
              </p>
            </div>
          )
        )}
      </main>
    </div>
  );
}