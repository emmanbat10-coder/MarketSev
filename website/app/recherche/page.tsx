"use client";

import React, {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

import {
  Search,
  Clock3,
  Flame,
  Eye,
  SlidersHorizontal,
  X,
  Package,
  Camera,
  MapPin,
  Mic,
  MicOff,
} from "lucide-react";

import { supabase } from "../../lib/supabase";

type Product = {
  id: number | string;
  nom?: string | null;
  description?: string | null;
  image1?: string | null;
  image2?: string | null;
  image3?: string | null;
  prix?: number | string | null;
  prix_cdf?: number | string | null;
  devise?: string | null;
  categorie?: string | null;
  category?: string | null;
  sous_categorie?: string | null;
  created_at?: string | null;
  store_id?: number | string | null;

  shop_name?: string | null;
  city?: string | null;
  commune?: string | null;
  quartier?: string | null;

  store_info?: {
    id?: number;
    nom_boutique?: string;
    image?: string | null;
    ville?: string;
    commune?: string;
    quartier?: string;
  } | null;

  [key: string]: any;
};

/*
============================================================
RECONNAISSANCE VOCALE DU NAVIGATEUR
============================================================
*/

type SpeechRecognitionEventLike = Event & {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
    };
  };
};

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart:
    | (() => void)
    | null;
  onend:
    | (() => void)
    | null;
  onerror:
    | ((event: any) => void)
    | null;
  onresult:
    | ((event: SpeechRecognitionEventLike) => void)
    | null;
};

type SpeechRecognitionConstructor =
  new () => SpeechRecognitionLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

const HISTORY_KEY = "search_history";
const RECENT_KEY = "recent_products";

const frequentSearches = [
  "Téléphones",
  "Samsung",
  "iPhone",
  "Ordinateurs",
  "Télévisions",
  "Chaussures",
  "Mode",
  "Alimentation",
];

/*
============================================================
OUTILS
============================================================
*/

function getProductName(product: Product) {
  return String(product.nom || "Produit");
}

function getProductImage(product: Product) {
  return (
    product.image1 ||
    product.image2 ||
    product.image3 ||
    ""
  );
}

function getStoreName(product: Product) {
  return (
    product.shop_name ||
    product.store_info?.nom_boutique ||
    "Boutique"
  );
}

function getCity(product: Product) {
  return (
    product.city ||
    product.store_info?.ville ||
    "RDC"
  );
}

function normalizeText(value: unknown) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function getSearchText(product: Product) {
  return normalizeText(
    [
      product.nom,
      product.description,
      product.categorie,
      product.category,
      product.sous_categorie,
      product.shop_name,
      product.city,
      product.commune,
      product.quartier,
    ].join(" ")
  );
}

/*
============================================================
RECHERCHE INTELLIGENTE
============================================================
*/

function intelligentSearch(
  products: Product[],
  query: string
) {
  const cleanQuery =
    normalizeText(query);

  if (!cleanQuery) {
    return [];
  }

  const terms = cleanQuery
    .split(/\s+/)
    .filter(Boolean);

  const categoryAliases: Record<
    string,
    string[]
  > = {
    telephone: [
      "telephone",
      "telephones",
      "smartphone",
      "phone",
      "iphone",
      "samsung",
      "tecno",
      "infinix",
      "xiaomi",
      "android",
    ],

    ordinateur: [
      "ordinateur",
      "ordinateurs",
      "laptop",
      "pc",
      "computer",
      "macbook",
    ],

    mode: [
      "mode",
      "vetement",
      "vetements",
      "habit",
      "habits",
      "chemise",
      "pantalon",
      "robe",
      "tshirt",
      "t-shirt",
    ],

    chaussure: [
      "chaussure",
      "chaussures",
      "basket",
      "baskets",
      "sandale",
      "sandales",
    ],

    alimentation: [
      "alimentation",
      "nourriture",
      "restaurant",
      "patisserie",
      "gateau",
      "pain",
      "boisson",
    ],

    television: [
      "television",
      "televisions",
      "tv",
      "smart tv",
    ],

    maison: [
      "maison",
      "meuble",
      "meubles",
      "frigo",
      "refrigerateur",
      "canape",
      "table",
      "chaise",
    ],

    electronique: [
      "electronique",
      "ecouteur",
      "ecouteurs",
      "casque",
      "chargeur",
      "ordinateur",
    ],

    sac: [
      "sac",
      "sacs",
      "sacoche",
      "sacoches",
    ],

    beaute: [
      "beaute",
      "parfum",
      "cosmetique",
      "maquillage",
    ],
  };

  const expandedTerms =
    new Set<string>(terms);

  for (const term of terms) {
    Object.values(
      categoryAliases
    ).forEach((aliases) => {
      if (aliases.includes(term)) {
        aliases.forEach((alias) =>
          expandedTerms.add(alias)
        );
      }
    });
  }

  return products
    .map((product) => {
      const text =
        getSearchText(product);

      let score = 0;

      const name =
        normalizeText(product.nom);

      const category =
        normalizeText(
          product.categorie ||
            product.category ||
            product.sous_categorie
        );

      const shop =
        normalizeText(
          getStoreName(product)
        );

      terms.forEach((term) => {
        if (!term) return;

        if (name === term) {
          score += 100;
        } else if (
          name.startsWith(term)
        ) {
          score += 70;
        } else if (
          name.includes(term)
        ) {
          score += 50;
        }

        if (
          category.includes(term)
        ) {
          score += 35;
        }

        if (
          shop.includes(term)
        ) {
          score += 20;
        }

        if (
          text.includes(term)
        ) {
          score += 10;
        }
      });

      expandedTerms.forEach(
        (term) => {
          if (text.includes(term)) {
            score += 2;
          }
        }
      );

      const allTermsMatch =
        terms.every((term) =>
          text.includes(term)
        );

      if (
        allTermsMatch &&
        terms.length > 1
      ) {
        score += 60;
      }

      return {
        product,
        score,
      };
    })
    .filter(
      (item) => item.score > 0
    )
    .sort((a, b) => {
      if (b.score !== a.score) {
        return b.score - a.score;
      }

      const dateA = new Date(
        a.product.created_at || 0
      ).getTime();

      const dateB = new Date(
        b.product.created_at || 0
      ).getTime();

      return dateB - dateA;
    })
    .map(
      (item) => item.product
    );
}

/*
============================================================
PRIX
============================================================
*/

function formatNumber(
  value: unknown
) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "";
  }

  return new Intl.NumberFormat(
    "fr-FR"
  ).format(number);
}

function formatPrice(
  product: Product
) {
  const usd = Number(
    product.prix
  );

  const cdf = Number(
    product.prix_cdf
  );

  if (
    Number.isFinite(usd) &&
    usd > 0
  ) {
    return `$${formatNumber(
      usd
    )}`;
  }

  if (
    Number.isFinite(cdf) &&
    cdf > 0
  ) {
    return `${formatNumber(
      cdf
    )} FC`;
  }

  return "Prix non indiqué";
}

/*
============================================================
IMAGE PRODUIT
============================================================
*/

function ProductImage({
  product,
  className = "",
}: {
  product: Product;
  className?: string;
}) {
  const src =
    getProductImage(product);

  if (!src) {
    return (
      <div
        className={`flex items-center justify-center bg-slate-100 ${className}`}
      >
        <Package
          size={30}
          className="text-slate-400"
        />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={getProductName(
        product
      )}
      className={`object-cover ${className}`}
    />
  );
}

/*
============================================================
CARTE PRODUIT
============================================================
*/

function ProductCard({
  product,
}: {
  product: Product;
}) {
  return (
    <Link
      href={`/produits/${product.id}`}
      className="block overflow-hidden rounded-[18px] border border-slate-200 bg-white transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <ProductImage
        product={product}
        className="h-40 w-full"
      />

      <div className="p-3">
        <h3 className="truncate text-[14px] font-bold text-slate-900">
          {getProductName(
            product
          )}
        </h3>

        <p className="mt-1 truncate text-[11px] text-slate-500">
          {getStoreName(product)}
        </p>

        <p className="mt-2 text-[14px] font-extrabold text-green-500">
          {formatPrice(product)}
        </p>
      </div>
    </Link>
  );
}

/*
============================================================
PAGE RECHERCHE
============================================================
*/

function RecherchePageContent() {
  const searchParams =
    useSearchParams();

  const [loading, setLoading] =
    useState(true);

  const [searchText, setSearchText] =
    useState("");

  const [products, setProducts] =
    useState<Product[]>([]);

  const [history, setHistory] =
    useState<string[]>([]);

  const [
    recentProducts,
    setRecentProducts,
  ] = useState<Product[]>([]);

  const [
    showResults,
    setShowResults,
  ] = useState(false);

  /*
  ==========================================================
  RECHERCHE VOCALE
  ==========================================================
  */

  const [
    isListening,
    setIsListening,
  ] = useState(false);

  const [
    voiceSupported,
    setVoiceSupported,
  ] = useState(true);

  const [
    voiceError,
    setVoiceError,
  ] = useState("");

  const recognitionRef =
    useRef<SpeechRecognitionLike | null>(
      null
    );

  /*
  ==========================================================
  CHARGEMENT INITIAL
  ==========================================================
  */

  useEffect(() => {
    loadProducts();
    loadHistory();
    loadRecentProducts();
  }, []);

  /*
  ==========================================================
  VÉRIFIER LA RECHERCHE VOCALE
  ==========================================================
  */

  useEffect(() => {
    if (
      typeof window ===
      "undefined"
    ) {
      return;
    }

    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setVoiceSupported(false);
      return;
    }

    setVoiceSupported(true);

    const recognition =
      new SpeechRecognition();

    recognition.lang =
      "fr-FR";

    recognition.continuous =
      false;

    recognition.interimResults =
      false;

    recognition.onstart = () => {
      setIsListening(true);
      setVoiceError("");
    };

    recognition.onresult = (
      event
    ) => {
      const result =
        event.results?.[0]?.[0]
          ?.transcript || "";

      const value =
        result.trim();

      if (!value) {
        return;
      }

      setSearchText(value);
      setShowResults(true);
      saveSearchFromVoice(value);
    };

    recognition.onerror = (
      event
    ) => {
      console.error(
        "ERREUR RECHERCHE VOCALE :",
        event
      );

      setIsListening(false);

      if (
        event?.error ===
        "not-allowed"
      ) {
        setVoiceError(
          "L'accès au microphone a été refusé."
        );
      } else if (
        event?.error ===
        "no-speech"
      ) {
        setVoiceError(
          "Aucune voix détectée. Réessayez."
        );
      } else {
        setVoiceError(
          "La recherche vocale n'a pas pu démarrer."
        );
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current =
      recognition;

    return () => {
      try {
        recognition.abort();
      } catch {
        // Rien à faire
      }

      recognitionRef.current =
        null;
    };
  }, []);

  /*
  ==========================================================
  PARAMÈTRES URL
  ==========================================================
  */

  useEffect(() => {
    const q =
      searchParams.get("q") ||
      "";

    const category =
      searchParams.get(
        "category"
      ) || "";

    const value =
      q.trim() ||
      category.trim();

    if (!value) {
      return;
    }

    setSearchText(value);
    setShowResults(true);
  }, [searchParams]);

  /*
  ==========================================================
  CHARGER LES PRODUITS
  ==========================================================
  */

  async function loadProducts() {
    const diagnosticStart = performance.now();
console.time("MARCHIVA - boutiques actives");
    setLoading(true);

    try {
      const {
        data: activeStores,
        error:
          activeStoresError,
      } = await supabase.rpc(
        "get_active_store_ids"
      );
      console.timeEnd("MARCHIVA - boutiques actives");
      console.log(
        "DURÉE BOUTIQUES ACTIVES :",
        Math.round(performance.now() - diagnosticStart),
        "ms"
      );

      console.log(
        "BOUTIQUES ACTIVES RECHERCHE :",
        activeStores
      );

      if (
        activeStoresError
      ) {
        console.error(
          "ERREUR BOUTIQUES ACTIVES :",
          activeStoresError
        );

        setProducts([]);
        return;
      }

      const activeStoreIds =
        (activeStores || [])
          .map((item: any) =>
            Number(item.store_id)
          )
          .filter((id: number) =>
            Number.isFinite(id)
          );

      if (
        activeStoreIds.length === 0
      ) {
        setProducts([]);
        return;
      }

      console.time("MARCHIVA - chargement produits");
      const {
        data,
        error,
      } = await supabase
        .from("products")
        .select(`
          *,
          stores (
            id,
            nom_boutique,
            image,
            ville,
            commune,
            quartier
          )
        `)
        .eq(
          "disponible",
          true
        )
        .eq(
          "status",
          "active"
        )
        .in(
          "store_id",
          activeStoreIds
        )
        .order(
          "created_at",
          {
            ascending: false,
          }
        );
      console.timeEnd("MARCHIVA - chargement produits");
      console.log(
        "DURÉE TOTALE RECHERCHE :",
        Math.round(performance.now() - diagnosticStart),
        "ms"
      );

      if (error) {
        console.error(
          "ERREUR PRODUITS RECHERCHE :",
          error
        );

        setProducts([]);
        return;
      }

      const normalized =
        (data || []).map(
          (item: any) => {
            const store =
              Array.isArray(
                item.stores
              )
                ? item.stores[0] ||
                  null
                : item.stores ||
                  null;

            return {
              ...item,

              shop_name:
                store?.nom_boutique ||
                item.shop_name ||
                "",

              city:
                store?.ville ||
                item.city ||
                "",

              commune:
                store?.commune ||
                item.commune ||
                "",

              quartier:
                store?.quartier ||
                item.quartier ||
                "",

              store_info:
                store,
            };
          }
        );

      setProducts(
        normalized
      );
    } catch (error) {
      console.error(
        "ERREUR GÉNÉRALE RECHERCHE :",
        error
      );

      setProducts([]);
    } finally {
      setLoading(false);
    }
  }

  /*
  ==========================================================
  HISTORIQUE
  ==========================================================
  */

  function loadHistory() {
    try {
      const saved =
        window.localStorage.getItem(
          HISTORY_KEY
        );

      if (!saved) return;

      const parsed =
        JSON.parse(saved);

      if (
        Array.isArray(parsed)
      ) {
        setHistory(parsed);
      }
    } catch (error) {
      console.error(
        "Erreur historique :",
        error
      );
    }
  }

  /*
  ==========================================================
  PRODUITS RÉCENTS
  ==========================================================
  */

  function loadRecentProducts() {
    try {
      const saved =
        window.localStorage.getItem(
          RECENT_KEY
        );

      if (!saved) return;

      const parsed =
        JSON.parse(saved);

      if (
        Array.isArray(parsed)
      ) {
        setRecentProducts(
          parsed
        );
      }
    } catch (error) {
      console.error(
        "Erreur produits récents :",
        error
      );
    }
  }

  /*
  ==========================================================
  RÉSULTATS
  ==========================================================
  */

  const searchResults =
    useMemo(() => {
      const value =
        searchText.trim();

      if (!value) {
        return [];
      }

      return intelligentSearch(
        products,
        value
      );
    }, [
      products,
      searchText,
    ]);

  /*
  ==========================================================
  SUGGESTIONS
  ==========================================================
  */

  const suggestions =
    useMemo(() => {
      if (
        !searchText.trim()
      ) {
        return [];
      }

      return searchResults.slice(
        0,
        5
      );
    }, [
      searchResults,
      searchText,
    ]);

  /*
  ==========================================================
  SAUVEGARDER RECHERCHE
  ==========================================================
  */

  function saveSearch(
    value: string
  ) {
    const cleanValue =
      value.trim();

    if (!cleanValue) {
      return;
    }

    const updated = [
      cleanValue,

      ...history.filter(
        (item) =>
          item.toLowerCase() !==
          cleanValue.toLowerCase()
      ),
    ].slice(0, 10);

    setHistory(updated);

    try {
      window.localStorage.setItem(
        HISTORY_KEY,
        JSON.stringify(updated)
      );
    } catch (error) {
      console.error(
        "Erreur sauvegarde recherche :",
        error
      );
    }
  }

  /*
  ==========================================================
  SAUVEGARDE VOCALE
  ==========================================================
  */

  function saveSearchFromVoice(
    value: string
  ) {
    const cleanValue =
      value.trim();

    if (!cleanValue) {
      return;
    }

    const updated = [
      cleanValue,

      ...history.filter(
        (item) =>
          item.toLowerCase() !==
          cleanValue.toLowerCase()
      ),
    ].slice(0, 10);

    setHistory(updated);

    try {
      window.localStorage.setItem(
        HISTORY_KEY,
        JSON.stringify(updated)
      );
    } catch (error) {
      console.error(
        "Erreur sauvegarde recherche vocale :",
        error
      );
    }
  }

  /*
  ==========================================================
  DÉMARRER / ARRÊTER LA RECHERCHE VOCALE
  ==========================================================
  */

  function toggleVoiceSearch() {
    if (!voiceSupported) {
      setVoiceError(
        "La recherche vocale n'est pas supportée par ce navigateur. Utilisez Chrome ou Edge."
      );

      return;
    }

    const recognition =
      recognitionRef.current;

    if (!recognition) {
      setVoiceError(
        "La recherche vocale n'est pas disponible."
      );

      return;
    }

    if (isListening) {
      try {
        recognition.stop();
      } catch {
        // Rien à faire
      }

      setIsListening(false);
      return;
    }

    setVoiceError("");

    try {
      recognition.start();
    } catch (error) {
      console.error(
        "ERREUR DÉMARRAGE MICRO :",
        error
      );

      setVoiceError(
        "Impossible de démarrer le microphone. Réessayez."
      );

      setIsListening(false);
    }
  }

  /*
  ==========================================================
  EFFACER HISTORIQUE
  ==========================================================
  */

  function clearHistory() {
    setHistory([]);

    try {
      window.localStorage.removeItem(
        HISTORY_KEY
      );
    } catch (error) {
      console.error(
        "Erreur suppression historique :",
        error
      );
    }
  }

  /*
  ==========================================================
  PRODUIT RÉCENT
  ==========================================================
  */

  function openProduct(
    product: Product
  ) {
    const updated = [
      product,

      ...recentProducts.filter(
        (item) =>
          String(item.id) !==
          String(product.id)
      ),
    ].slice(0, 10);

    setRecentProducts(
      updated
    );

    try {
      window.localStorage.setItem(
        RECENT_KEY,
        JSON.stringify(updated)
      );
    } catch (error) {
      console.error(
        "Erreur produit récent :",
        error
      );
    }
  }

  /*
  ==========================================================
  RECHERCHE
  ==========================================================
  */

  function handleSearch(
    value: string
  ) {
    setSearchText(value);
    setShowResults(false);

    if (voiceError) {
      setVoiceError("");
    }
  }

  function validateSearch() {
    const value =
      searchText.trim();

    if (!value) {
      return;
    }

    saveSearch(value);
    setShowResults(true);
  }

  function selectFrequentSearch(
    value: string
  ) {
    setSearchText(value);
    setShowResults(true);
    saveSearch(value);
  }

  function selectHistorySearch(
    value: string
  ) {
    setSearchText(value);
    setShowResults(true);
  }

  function selectSuggestion(
    product: Product
  ) {
    const value =
      getProductName(product);

    setSearchText(value);
    setShowResults(true);
    saveSearch(value);
  }

  /*
  ==========================================================
  RECHERCHE IMAGE
  ==========================================================
  */

  function openImageSearch() {
    window.location.href =
      "/recherche-image";
  }

  /*
  ==========================================================
  LOADING
  ==========================================================
  */

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F8FAFC]">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-green-500" />

          <p className="mt-4 text-sm text-slate-500">
            Chargement des produits...
          </p>
        </div>
      </main>
    );
  }

  /*
  ==========================================================
  INTERFACE
  ==========================================================
  */

  return (
    <main className="min-h-screen bg-[#F8FAFC] px-[15px] pb-28 pt-8 md:px-8 md:pt-10 lg:px-12">
      <div className="mx-auto max-w-6xl">

        {/* ==================================================
            BARRE DE RECHERCHE
            ================================================== */}

        <div className="mb-[15px] flex items-center gap-[10px]">

          <div
            className={`flex h-[55px] min-w-0 flex-1 items-center rounded-[18px] border bg-white px-[15px] transition ${
              isListening
                ? "border-green-400 ring-2 ring-green-100"
                : "border-slate-200"
            }`}
          >

            <Search
              size={22}
              className="shrink-0 text-slate-500"
            />

            <input
              type="text"
              value={searchText}
              onChange={(event) =>
                handleSearch(
                  event.target.value
                )
              }
              onKeyDown={(event) => {
                if (
                  event.key ===
                  "Enter"
                ) {
                  validateSearch();
                }
              }}
              placeholder={
                isListening
                  ? "Je vous écoute..."
                  : "Rechercher un produit..."
              }
              className="min-w-0 flex-1 bg-transparent px-[10px] text-[15px] text-slate-900 outline-none placeholder:text-slate-400"
              autoCorrect="off"
            />

            {searchText.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSearchText("");
                  setShowResults(false);
                }}
                className="flex h-10 w-8 shrink-0 items-center justify-center text-slate-500"
                title="Effacer"
              >
                <X size={19} />
              </button>
            )}

            {/* SÉPARATEUR */}

            <div className="mx-[5px] h-[30px] w-px bg-slate-200" />

            {/* MICROPHONE */}

            <button
              type="button"
              onClick={
                toggleVoiceSearch
              }
              className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] transition ${
                isListening
                  ? "bg-green-500 text-white shadow-md"
                  : "bg-emerald-50 text-green-500 hover:bg-emerald-100"
              }`}
              title={
                isListening
                  ? "Arrêter la recherche vocale"
                  : "Recherche vocale"
              }
              aria-label={
                isListening
                  ? "Arrêter la recherche vocale"
                  : "Recherche vocale"
              }
            >
              {isListening ? (
                <>
                  <span className="absolute inset-0 animate-ping rounded-[13px] bg-green-400 opacity-30" />

                  <MicOff
                    size={20}
                    strokeWidth={2.3}
                    className="relative z-10"
                  />
                </>
              ) : (
                <Mic
                  size={21}
                  strokeWidth={2.2}
                />
              )}
            </button>

            {/* SÉPARATEUR */}

            <div className="mx-[5px] h-[30px] w-px bg-slate-200" />

            {/* RECHERCHE PAR IMAGE */}

            <button
              type="button"
              onClick={
                openImageSearch
              }
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-emerald-50 text-green-500 transition hover:bg-emerald-100"
              title="Rechercher par image"
              aria-label="Rechercher par image"
            >
              <Camera
                size={21}
                strokeWidth={2.2}
              />
            </button>

          </div>

          {/* FILTRES */}

          <button
            type="button"
            className="flex h-[55px] w-[55px] shrink-0 items-center justify-center rounded-[18px] border border-slate-200 bg-white text-green-500"
            title="Filtres"
            aria-label="Filtres"
          >
            <SlidersHorizontal
              size={22}
            />
          </button>

        </div>

        {/* ==================================================
            MESSAGE RECHERCHE VOCALE
            ================================================== */}

        {(isListening ||
          voiceError) && (
          <div className="mb-4">

            {isListening && (
              <div className="flex items-center gap-2 rounded-[14px] border border-green-100 bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
                <span className="flex h-2.5 w-2.5 animate-pulse rounded-full bg-green-500" />

                Parlez maintenant...
              </div>
            )}

            {!isListening &&
              voiceError && (
                <div className="rounded-[14px] border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
                  {voiceError}
                </div>
              )}

          </div>
        )}

        {/* ==================================================
            ACCUEIL RECHERCHE
            ================================================== */}

        {!searchText.trim() &&
          !showResults && (
            <div className="space-y-7">

              {/* RECHERCHES FRÉQUENTES */}

              <section>

                <div className="mb-3 flex items-center gap-2">

                  <Flame
                    size={22}
                    className="text-red-500"
                  />

                  <h2 className="text-[18px] font-bold text-slate-900">
                    Recherches fréquentes
                  </h2>

                </div>

                <div className="flex gap-2.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">

                  {frequentSearches.map(
                    (item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() =>
                          selectFrequentSearch(
                            item
                          )
                        }
                        className="shrink-0 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-green-300 hover:text-green-500"
                      >
                        {item}
                      </button>
                    )
                  )}

                </div>

              </section>

              {/* HISTORIQUE */}

              {history.length > 0 && (
                <section>

                  <div className="mb-3 flex items-center gap-2">

                    <Clock3
                      size={22}
                      className="text-blue-500"
                    />

                    <h2 className="flex-1 text-[18px] font-bold text-slate-900">
                      Historique
                    </h2>

                    <button
                      type="button"
                      onClick={
                        clearHistory
                      }
                      className="text-sm font-bold text-red-500"
                    >
                      Effacer
                    </button>

                  </div>

                  <div className="space-y-2.5">

                    {history.map(
                      (
                        item,
                        index
                      ) => (
                        <button
                          key={`${item}-${index}`}
                          type="button"
                          onClick={() =>
                            selectHistorySearch(
                              item
                            )
                          }
                          className="flex w-full items-center rounded-[14px] border border-slate-100 bg-white p-3.5 text-left transition hover:border-slate-200"
                        >
                          <Clock3
                            size={18}
                            className="shrink-0 text-slate-500"
                          />

                          <span className="ml-2.5 flex-1 truncate text-sm text-slate-600">
                            {item}
                          </span>
                        </button>
                      )
                    )}

                  </div>

                </section>
              )}

              {/* PRODUITS RÉCENTS */}

              {recentProducts.length >
                0 && (
                <section>

                  <div className="mb-3 flex items-center gap-2">

                    <Eye
                      size={22}
                      className="text-green-500"
                    />

                    <h2 className="text-[18px] font-bold text-slate-900">
                      Produits récemment consultés
                    </h2>

                  </div>

                  <div className="flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">

                    {recentProducts.map(
                      (item) => (
                        <Link
                          key={String(
                            item.id
                          )}
                          href={`/produits/${item.id}`}
                          onClick={() =>
                            openProduct(
                              item
                            )
                          }
                          className="w-[130px] shrink-0 overflow-hidden rounded-[15px] border border-slate-100 bg-white p-2"
                        >

                          <ProductImage
                            product={
                              item
                            }
                            className="h-[90px] w-full rounded-[12px]"
                          />

                          <p className="mt-2 truncate text-sm font-semibold text-slate-900">
                            {getProductName(
                              item
                            )}
                          </p>

                        </Link>
                      )
                    )}

                  </div>

                </section>
              )}

            </div>
          )}

        {/* ==================================================
            SUGGESTIONS
            ================================================== */}

        {searchText.trim() &&
          !showResults && (
            <section className="mt-5">

              <h2 className="mb-3 text-[18px] font-bold text-slate-900">
                Suggestions
              </h2>

              {suggestions.length ===
              0 ? (
                <EmptyState
                  title="Aucun produit correspondant"
                  text="Essayez un autre mot ou une autre façon de rechercher."
                />
              ) : (
                <div className="space-y-2.5">

                  {suggestions.map(
                    (item) => (
                      <button
                        key={String(
                          item.id
                        )}
                        type="button"
                        onClick={() =>
                          selectSuggestion(
                            item
                          )
                        }
                        className="flex w-full items-center rounded-[15px] border border-slate-100 bg-white p-3 text-left transition hover:border-slate-200"
                      >

                        <ProductImage
                          product={
                            item
                          }
                          className="h-[60px] w-[60px] shrink-0 rounded-[12px]"
                        />

                        <div className="ml-3 min-w-0">

                          <p className="truncate text-base font-bold text-slate-900">
                            {getProductName(
                              item
                            )}
                          </p>

                          <p className="mt-1 truncate text-xs text-slate-500">
                            {getStoreName(
                              item
                            )}
                          </p>

                          <p className="mt-1 flex items-center gap-1 truncate text-xs text-slate-500">
                            <MapPin
                              size={12}
                            />
                            {getCity(
                              item
                            )}
                          </p>

                        </div>

                      </button>
                    )
                  )}

                </div>
              )}

            </section>
          )}

        {/* ==================================================
            RÉSULTATS
            ================================================== */}

        {showResults && (
          <section className="mt-1">

            <div className="mb-3 flex items-center gap-2">

              <Search
                size={21}
                className="text-green-500"
              />

              <h2 className="text-[17px] font-bold text-slate-900">
                {searchResults.length}{" "}
                produit(s) trouvé(s)
              </h2>

            </div>

            {searchResults.length ===
            0 ? (
              <EmptyState
                title="Aucun produit trouvé"
                text="Aucun produit actif ne correspond à votre recherche. Essayez un autre terme."
              />
            ) : (
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">

                {searchResults.map(
                  (item) => (
                    <div
                      key={String(
                        item.id
                      )}
                      onClick={() =>
                        openProduct(
                          item
                        )
                      }
                    >
                      <ProductCard
                        product={
                          item
                        }
                      />
                    </div>
                  )
                )}

              </div>
            )}

          </section>
        )}

      </div>
    </main>
  );
}

/*
============================================================
EMPTY STATE
============================================================
*/

function EmptyState({
  title,
  text,
}: {
  title: string;
  text: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 pt-14 text-center">

      <Search
        size={45}
        className="text-slate-300"
      />

      <h3 className="mt-4 text-[18px] font-bold text-slate-900">
        {title}
      </h3>

      <p className="mt-2 max-w-md text-sm leading-5 text-slate-500">
        {text}
      </p>

    </div>
  );
}

export default function RecherchePage() {
  return (
    <Suspense fallback={<div style={{ padding: 40, textAlign: 'center' }}>Chargement...</div>}>
      <RecherchePageContent />
    </Suspense>
  );
}
