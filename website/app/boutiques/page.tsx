"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Store,
  MapPin,
  Package,
  X,
  ShieldCheck,
  ChevronRight,
  Loader2,
} from "lucide-react";

import { supabase } from "@/lib/supabase";

// =======================================================
// NORMALISER LE TEXTE
// =======================================================

function normalizeText(value: any): string {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

// =======================================================
// DISTANCE DE LEVENSHTEIN
// =======================================================

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const matrix: number[][] = [];

  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }

  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }

  return matrix[b.length][a.length];
}

// =======================================================
// SCORE DE RECHERCHE
// =======================================================

function getSearchScore(store: any, query: string): number {
  const search = normalizeText(query);

  if (!search) return 0;

  const fields = [
    { value: normalizeText(store.nom_boutique), exactScore: 100, containsScore: 80 },
    { value: normalizeText(store.ville), exactScore: 70, containsScore: 55 },
    { value: normalizeText(store.commune), exactScore: 65, containsScore: 50 },
    { value: normalizeText(store.quartier), exactScore: 60, containsScore: 45 },
    { value: normalizeText(store.avenue), exactScore: 55, containsScore: 40 },
    { value: normalizeText(store.description), exactScore: 30, containsScore: 25 },
  ];

  let bestScore = 0;

  for (const field of fields) {
    const value = field.value;

    if (!value) continue;

    if (value === search) {
      bestScore = Math.max(bestScore, field.exactScore);
      continue;
    }

    if (value.includes(search)) {
      bestScore = Math.max(bestScore, field.containsScore);
      continue;
    }

    const words = value.split(/\s+/);

    for (const word of words) {
      if (!word || word.length < 2) continue;

      const distance = levenshtein(search, word);
      const maxDistance = search.length <= 4 ? 1 : 2;

      if (distance <= maxDistance) {
        bestScore = Math.max(bestScore, field.containsScore - 5);
      }
    }
  }

  return bestScore;
}

// =======================================================
// ÉCRAN BOUTIQUES - MARCHIVA
// =======================================================

export default function StoresPage() {
  const router = useRouter();

  // =====================================================
  // ÉTATS
  // =====================================================

  const [stores, setStores] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState("");

  const firstLoad = useRef(true);

  // =====================================================
  // CHARGER LES BOUTIQUES
  // =====================================================

  const loadStores = useCallback(async () => {
    try {
      // Le chargeur plein écran s'affiche à la première ouverture,
      // les rechargements suivants se font sans clignotement.
      if (firstLoad.current) {
        setLoading(true);
      }

      const { data: activeStores, error: activeStoresError } =
        await supabase.rpc("get_active_store_ids");

      if (activeStoresError) {
        console.log("ERREUR get_active_store_ids :", activeStoresError);

        setStores([]);
        setProducts([]);
        return;
      }

      const activeStoreIds = (activeStores || [])
        .map((item: any) => Number(item.store_id))
        .filter((id: number) => Number.isFinite(id));

      if (activeStoreIds.length === 0) {
        setStores([]);
        setProducts([]);
        return;
      }

      const { data: storesData, error: storesError } = await supabase
        .from("stores")
        .select(
          `
          id,
          user_id,
          nom_boutique,
          description,
          ville,
          commune,
          quartier,
          avenue,
          meuble,
          numero_magasin,
          whatsapp,
          horaires,
          image,
          created_at
        `
        )
        .in("id", activeStoreIds);

      if (storesError) {
        console.log("ERREUR STORES :", storesError);

        setStores([]);
        setProducts([]);
        return;
      }

      const { data: productsData, error: productsError } = await supabase
        .from("products")
        .select("id, store_id, disponible, status, created_at")
        .in("store_id", activeStoreIds);

      if (productsError) {
        console.log("ERREUR PRODUITS :", productsError);
      }

      const allProducts = productsData || [];

      const productCounts: Record<string, number> = {};

      allProducts.forEach((product: any) => {
        const storeId = String(product.store_id);

        if (product.disponible === true && product.status === "active") {
          productCounts[storeId] = (productCounts[storeId] || 0) + 1;
        }
      });

      const storesWithScore = (storesData || []).map((store: any) => {
        const productCount = productCounts[String(store.id)] || 0;

        const productScore = productCount * 10;

        let ageScore = 0;

        if (store.created_at) {
          const created = new Date(store.created_at).getTime();

          const now = Date.now();

          const days = Math.max(0, (now - created) / (1000 * 60 * 60 * 24));

          ageScore = Math.min(20, days / 7);
        }

        const popularityScore = productScore + ageScore;

        return {
          ...store,
          productCount,
          popularityScore,
        };
      });

      storesWithScore.sort((a: any, b: any) => {
        if (b.popularityScore !== a.popularityScore) {
          return b.popularityScore - a.popularityScore;
        }

        return (
          new Date(b.created_at || 0).getTime() -
          new Date(a.created_at || 0).getTime()
        );
      });

      const finalStores = storesWithScore.map((store: any, index: number) => ({
        ...store,
        isPopular: index < 10,
        popularityRank: index < 10 ? index + 1 : null,
      }));

      setStores(finalStores);
      setProducts(allProducts);
    } catch (error) {
      console.log("ERREUR GÉNÉRALE STORES :", error);

      setStores([]);
      setProducts([]);
    } finally {
      firstLoad.current = false;
      setLoading(false);
    }
  }, []);

  // =====================================================
  // RECHARGEMENT À CHAQUE OUVERTURE (équivalent useFocusEffect)
  // =====================================================

  useEffect(() => {
    void loadStores();

    const onFocus = () => void loadStores();
    const onVisibility = () => {
      if (document.visibilityState === "visible") void loadStores();
    };

    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [loadStores]);

  // =====================================================
  // RECHERCHE INTELLIGENTE
  // =====================================================

  const filteredStores = useMemo(() => {
    const query = normalizeText(searchText);

    if (!query) return stores;

    const results = stores
      .map((store: any) => ({
        ...store,
        searchScore: getSearchScore(store, query),
      }))
      .filter((store: any) => store.searchScore > 0);

    results.sort((a: any, b: any) => {
      if (b.searchScore !== a.searchScore) {
        return b.searchScore - a.searchScore;
      }

      return b.popularityScore - a.popularityScore;
    });

    return results;
  }, [stores, searchText]);

  // =====================================================
  // NOMBRE DE PRODUITS
  // =====================================================

  function getProductCount(storeId: number): number {
    return products.filter(
      (product: any) =>
        Number(product.store_id) === Number(storeId) &&
        product.disponible === true &&
        product.status === "active"
    ).length;
  }

  // =====================================================
  // OUVRIR BOUTIQUE
  // =====================================================

  function openStore(store: any) {
    router.push(`/store/${String(store.id)}`);
  }

  // =====================================================
  // EFFACER RECHERCHE
  // =====================================================

  function clearSearch() {
    setSearchText("");
  }

  // =====================================================
  // CHARGEMENT
  // =====================================================

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="mb-4 flex h-[68px] w-[68px] items-center justify-center rounded-[18px] bg-slate-100 dark:bg-slate-800">
          <Store size={30} strokeWidth={1.8} className="text-emerald-600" />
        </div>

        <Loader2 size={34} className="animate-spin text-emerald-600" />

        <p className="mt-3.5 text-sm font-medium text-slate-500 dark:text-slate-400">
          Chargement des boutiques...
        </p>
      </div>
    );
  }

  // =====================================================
  // AFFICHAGE
  // =====================================================

  const hasSearch = searchText.trim().length > 0;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* BANDEAU SUPÉRIEUR */}

      <header className="rounded-b-[24px] bg-[#15803D] px-3.5 pb-4 pt-8 sm:pt-10">
        <div className="mx-auto max-w-3xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] bg-[#16A34A]">
                <Store size={18} className="text-white" />
              </div>

              <span className="ml-[9px] text-[13px] font-extrabold tracking-[0.15em] text-white">
                MARCHIVA
              </span>
            </div>

            <span className="text-[11px] font-semibold text-[#A7D9BC]">
              Boutiques vérifiées
            </span>
          </div>

          <h1 className="mb-3 mt-3.5 text-2xl font-extrabold tracking-tight text-white">
            Boutiques
          </h1>

          {/* RECHERCHE */}

          <div className="flex h-12 items-center rounded-[10px] border border-slate-200 bg-white px-3.5 dark:border-slate-700 dark:bg-slate-900">
            <Search size={20} className="shrink-0 text-slate-400" />

            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Rechercher une boutique, une ville..."
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="search"
              className="ml-2.5 min-w-0 flex-1 bg-transparent text-sm font-medium text-slate-900 outline-none placeholder:text-slate-400 dark:text-slate-100"
            />

            {searchText.length > 0 && (
              <button
                type="button"
                aria-label="Effacer la recherche"
                onClick={clearSearch}
                className="flex h-[26px] w-[26px] items-center justify-center rounded-full bg-slate-100 transition hover:bg-slate-200 active:scale-95 dark:bg-slate-800 dark:hover:bg-slate-700"
              >
                <X size={15} className="text-slate-500 dark:text-slate-400" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* BARRE DE RÉSULTATS */}

      <div className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-3.5 py-[11px]">
          <span className="text-[13px] font-extrabold">
            {filteredStores.length}{" "}
            {hasSearch
              ? filteredStores.length !== 1
                ? "résultats"
                : "résultat"
              : filteredStores.length !== 1
                ? "boutiques"
                : "boutique"}
          </span>

          {hasSearch ? (
            <span className="ml-2 flex-1 truncate text-right text-xs font-medium text-slate-500 dark:text-slate-400">
              pour « {searchText.trim()} »
            </span>
          ) : (
            <span className="ml-2 flex-1 text-right text-xs font-medium text-slate-500 dark:text-slate-400">
              Boutiques actif
            </span>
          )}
        </div>
      </div>

      {/* LISTE */}

      <main className="mx-auto max-w-3xl px-2.5 pb-10 pt-3">
        {filteredStores.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-[26px] pt-[60px]">
            <div className="flex h-20 w-20 items-center justify-center rounded-[22px] bg-slate-100 dark:bg-slate-800">
              <Store size={38} strokeWidth={1.6} className="text-slate-400" />
            </div>

            <p className="mt-[18px] text-center text-[17px] font-bold">
              Aucune boutique trouvée
            </p>

            <p className="mt-2 text-center text-[13px] leading-5 text-slate-500 dark:text-slate-400">
              {searchText.trim()
                ? "Essayez un autre nom, une autre ville ou un autre quartier."
                : "Aucune boutique avec un abonnement actif pour le moment."}
            </p>
          </div>
        ) : (
          filteredStores.map((item: any) => {
            const imageUrl = item.image
              ? `${item.image}${item.image.includes("?") ? "&" : "?"}v=${item.id}`
              : "";

            const productCount = getProductCount(item.id);

            return (
              <div
                key={String(item.id)}
                role="link"
                tabIndex={0}
                onClick={() => openStore(item)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openStore(item);
                  }
                }}
                className="mb-[18px] cursor-pointer overflow-hidden rounded-[14px] border border-slate-200 bg-white shadow-[0_6px_9px_rgba(0,0,0,0.18)] outline-none transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_18px_rgba(0,0,0,0.22)] focus-visible:ring-2 focus-visible:ring-emerald-500 active:scale-[0.995] dark:border-slate-800 dark:bg-slate-900 dark:shadow-none"
              >
                {/* PARTIE HAUTE */}

                <div className="flex p-3">
                  <div className="flex h-[92px] w-[92px] shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-800">
                    {imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={imageUrl}
                        alt={item.nom_boutique || "Boutique"}
                        loading="lazy"
                        className="h-[92px] w-[92px] object-cover"
                      />
                    ) : (
                      <Store size={32} strokeWidth={1.6} className="text-emerald-600" />
                    )}
                  </div>

                  <div className="ml-3 min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <h2 className="truncate text-base font-extrabold tracking-tight">
                        {item.nom_boutique || "Boutique"}
                      </h2>

                      <ShieldCheck
                        size={16}
                        strokeWidth={2.2}
                        className="shrink-0 text-emerald-600"
                      />
                    </div>

                    {/* DESCRIPTION DE LA BOUTIQUE */}

                    {item.description?.trim() ? (
                      <p className="mb-0.5 mt-[5px] line-clamp-2 text-xs leading-[17px] text-slate-500 dark:text-slate-400">
                        {item.description.trim()}
                      </p>
                    ) : null}

                    <div className="mt-[5px] flex w-fit items-center rounded-md bg-slate-100 px-2 py-[3px] dark:bg-slate-800">
                      <span className="mr-[5px] h-1.5 w-1.5 rounded-full bg-green-600" />

                      <span className="text-[10px] font-bold text-green-600">
                        Boutique active
                      </span>
                    </div>

                    <div className="mt-2 flex items-center">
                      <MapPin size={13} className="shrink-0 text-slate-400" />

                      <span className="ml-[5px] flex-1 truncate text-[13px] font-semibold text-slate-500 dark:text-slate-400">
                        {item.ville || "RDC"}
                      </span>
                    </div>

                    {(item.commune || item.quartier || item.avenue) && (
                      <p className="mt-[3px] line-clamp-2 text-xs leading-[17px] text-slate-400">
                        {item.commune || ""}
                        {item.commune && item.quartier ? " • " : ""}
                        {item.quartier || ""}
                        {(item.commune || item.quartier) && item.avenue ? " • " : ""}
                        {item.avenue || ""}
                      </p>
                    )}
                  </div>
                </div>

                {/* PARTIE BASSE */}

                <div className="flex items-center justify-between border-t border-slate-200 bg-slate-100 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-800/60">
                  <div className="flex items-center">
                    <Package size={15} className="text-emerald-600" />

                    <span className="ml-1.5 text-[13px] font-bold text-emerald-600">
                      {productCount} produit
                      {productCount !== 1 ? "s" : ""}
                    </span>
                  </div>

                  <div className="flex items-center rounded-lg bg-emerald-600 py-2 pl-[13px] pr-[9px] transition group-hover:bg-emerald-700">
                    <span className="mr-0.5 text-xs font-bold text-white">
                      Visiter la boutique
                    </span>

                    <ChevronRight size={15} className="text-white" />
                  </div>
                </div>
              </div>
            );
          })
        )}
      </main>
    </div>
  );
}