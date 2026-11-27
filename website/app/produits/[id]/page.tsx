"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Heart,
  MessageCircle,
  Phone,
  Store as StoreIcon,
  MapPin,
  Share2,
  ChevronRight,
  X,
  Package,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Loader2,
  CheckCircle2,
} from "lucide-react";

import { supabase } from "@/lib/supabase";

// =======================================================
// FAVORIS
// =======================================================

const FAVORITES_KEY = "marketsev_favorites";

// =======================================================
// TYPES
// =======================================================

type FavoriteItem = {
  id: string;
  type: "product" | "store";
  nom: string;
  image?: string | null;
  prix?: number | null;
  prix_cdf?: number | null;
  monnaie?: string | null;
  shop_name?: string | null;
  store_id?: number | string | null;
  ville?: string | null;
  commune?: string | null;
  quartier?: string | null;
  avenue?: string | null;
};

type Product = {
  id: string;
  nom: string;
  prix: number;
  prix_cdf?: number | null;
  monnaie?: string | null;
  image1?: string | null;
  disponible?: boolean | null;
  description?: string | null;
  categorie?: string | null;
  shop_name?: string | null;
  city?: string | null;
  commune?: string | null;
  quartier?: string | null;
  avenue?: string | null;
  building_name?: string | null;
  store_number?: string | null;
  merchant_phone?: string | null;
  whatsapp?: string | null;
  store_id?: number | string | null;
  status?: string | null;
};

type StoreData = {
  id: number | string;
  nom_boutique?: string | null;
  image?: string | null;
  ville?: string | null;
  commune?: string | null;
  quartier?: string | null;
  avenue?: string | null;
  numero_magasin?: string | null;
  whatsapp?: string | null;
};

// =======================================================
// TEXTE NORMALISÉ + SIMILARITÉ (logique inchangée)
// =======================================================

function normalizeText(value?: string | null): string {
  if (!value) return "";

  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const STOP_WORDS = new Set([
  "avec", "pour", "dans", "sur", "les", "des", "une", "un", "est", "en",
  "et", "ou", "du", "de", "la", "le", "a", "au", "aux", "tres", "bon",
  "bonne", "etat", "neuf", "nouveau", "nouvelle", "disponible", "produit",
  "qualite",
]);

function getImportantWords(value?: string | null): string[] {
  const text = normalizeText(value);

  if (!text) return [];

  return Array.from(
    new Set(
      text
        .split(/\s+/)
        .filter((word) => word.length >= 3 && !STOP_WORDS.has(word))
    )
  );
}

function wordSimilarity(wordA: string, wordB: string): number {
  if (!wordA || !wordB) return 0;

  if (wordA === wordB) return 1;

  if (
    wordA.length >= 4 &&
    wordB.length >= 4 &&
    (wordA.includes(wordB) || wordB.includes(wordA))
  ) {
    return 0.85;
  }

  const minLength = Math.min(wordA.length, wordB.length);
  let common = 0;

  for (let i = 0; i < minLength; i++) {
    if (wordA[i] === wordB[i]) {
      common++;
    } else {
      break;
    }
  }

  const prefixRatio = common / Math.max(wordA.length, wordB.length);

  if (prefixRatio >= 0.65) return 0.7;

  return 0;
}

function textSimilarity(textA?: string | null, textB?: string | null): number {
  const wordsA = getImportantWords(textA);
  const wordsB = getImportantWords(textB);

  if (wordsA.length === 0 || wordsB.length === 0) return 0;

  let matchedScore = 0;
  const usedIndexes = new Set<number>();

  for (const wordA of wordsA) {
    let bestScore = 0;
    let bestIndex = -1;

    wordsB.forEach((wordB, index) => {
      if (usedIndexes.has(index)) return;

      const similarity = wordSimilarity(wordA, wordB);

      if (similarity > bestScore) {
        bestScore = similarity;
        bestIndex = index;
      }
    });

    if (bestScore >= 0.7 && bestIndex >= 0) {
      matchedScore += bestScore;
      usedIndexes.add(bestIndex);
    }
  }

  const denominator = Math.max(wordsA.length, wordsB.length);

  return Math.min(1, matchedScore / denominator);
}

function nameSimilarity(nameA?: string | null, nameB?: string | null): number {
  const a = normalizeText(nameA);
  const b = normalizeText(nameB);

  if (!a || !b) return 0;
  if (a === b) return 1;
  if (a.includes(b) || b.includes(a)) return 0.9;

  return textSimilarity(a, b);
}

function categorySimilarity(
  categoryA?: string | null,
  categoryB?: string | null
): number {
  const a = normalizeText(categoryA);
  const b = normalizeText(categoryB);

  if (!a || !b) return 0;
  if (a === b) return 1;

  return textSimilarity(a, b);
}

function descriptionSimilarity(
  descriptionA?: string | null,
  descriptionB?: string | null
): number {
  const a = normalizeText(descriptionA);
  const b = normalizeText(descriptionB);

  if (!a || !b) return 0;
  if (a === b) return 1;

  return textSimilarity(a, b);
}

// =======================================================
// FORMAT NOMBRE
// =======================================================

function formatNumber(value?: number | null): string {
  if (
    value === undefined ||
    value === null ||
    !Number.isFinite(Number(value))
  ) {
    return "";
  }

  return new Intl.NumberFormat("fr-FR", {
    maximumFractionDigits: 0,
  }).format(Number(value));
}

// =======================================================
// CARTE PRODUIT SIMILAIRE
// (remplace-la par ton ProductCard web si tu en as un)
// =======================================================

function SimilarProductCard({ item }: { item: Product }) {
  const router = useRouter();

  const usd = Number(item.prix) > 0 ? Number(item.prix) : null;
  const cdf =
    item.prix_cdf !== undefined &&
    item.prix_cdf !== null &&
    Number(item.prix_cdf) > 0
      ? Number(item.prix_cdf)
      : null;

  return (
    <button
      type="button"
      onClick={() => router.push(`/product/${item.id}`)}
      className="group w-44 shrink-0 snap-start overflow-hidden rounded-3xl border border-slate-200 bg-white text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-xl dark:border-slate-800 dark:bg-slate-900 sm:w-52"
    >
      <div className="relative flex aspect-square items-center justify-center overflow-hidden bg-slate-100 dark:bg-slate-800">
        {item.image1 ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.image1}
            alt={item.nom}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <Package size={32} className="text-slate-400" />
        )}

        {!item.disponible && (
          <span className="absolute left-2 top-2 rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-bold text-white">
            Indisponible
          </span>
        )}
      </div>

      <div className="p-3">
        <h4 className="line-clamp-2 min-h-[2.5rem] text-sm font-bold leading-snug text-slate-900 dark:text-slate-100">
          {item.nom}
        </h4>

        <p className="mt-1 text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
          {usd !== null && `${formatNumber(usd)} $`}
          {usd !== null && cdf !== null && " • "}
          {cdf !== null && `${formatNumber(cdf)} FC`}
        </p>

        {(item.shop_name || item.city) && (
          <p className="mt-1 flex items-center gap-1 truncate text-[11px] text-slate-500 dark:text-slate-400">
            <MapPin size={11} className="shrink-0" />
            <span className="truncate">
              {[item.shop_name, item.city].filter(Boolean).join(" · ")}
            </span>
          </p>
        )}
      </div>
    </button>
  );
}

// =======================================================
// PAGE PRODUIT
// =======================================================

export default function ProductDetailsPage() {
  const router = useRouter();
  const params = useParams();

  const id = Array.isArray(params?.id)
    ? params.id[0]
    : (params?.id as string | undefined);

  // =====================================================
  // ÉTATS
  // =====================================================

  const [product, setProduct] = useState<Product | null>(null);
  const [store, setStore] = useState<StoreData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingSimilar, setLoadingSimilar] = useState(false);
  const [similarProducts, setSimilarProducts] = useState<Product[]>([]);
  const [imageModalVisible, setImageModalVisible] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [showFullDescription, setShowFullDescription] = useState(false);

  // FAVORIS
  const [isFavorite, setIsFavorite] = useState(false);
  const [favoriteLoading, setFavoriteLoading] = useState(false);

  // MESSAGE TEMPORAIRE (remplace Alert.alert)
  const [toast, setToast] = useState<{
    title: string;
    message: string;
    type: "success" | "error";
  } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback(
    (title: string, message: string, type: "success" | "error" = "success") => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
      setToast({ title, message, type });
      toastTimer.current = setTimeout(() => setToast(null), 3200);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  // =====================================================
  // ZOOM (pincer, glisser, molette, boutons)
  // =====================================================

  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const currentScale = useRef(1);
  const lastDistance = useRef<number | null>(null);
  const dragStart = useRef<{ x: number; y: number } | null>(null);
  const offsetRef = useRef({ x: 0, y: 0 });

  const applyScale = (next: number) => {
    const clamped = Math.max(1, Math.min(4, next));
    currentScale.current = clamped;
    setZoom(clamped);

    if (clamped === 1) {
      offsetRef.current = { x: 0, y: 0 };
      setOffset({ x: 0, y: 0 });
    }
  };

  function resetZoom() {
    currentScale.current = 1;
    lastDistance.current = null;
    dragStart.current = null;
    offsetRef.current = { x: 0, y: 0 };
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  }

  function openImageZoom() {
    if (!product?.image1) return;

    resetZoom();
    setImageModalVisible(true);
  }

  function closeImageZoom() {
    resetZoom();
    setImageModalVisible(false);
  }

  const touchDistance = (touches: React.TouchList) => {
    const dx = touches[0].pageX - touches[1].pageX;
    const dy = touches[0].pageY - touches[1].pageY;
    return Math.sqrt(dx * dx + dy * dy);
  };

  const onZoomTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      lastDistance.current = touchDistance(e.touches);
      dragStart.current = null;
    } else if (e.touches.length === 1 && currentScale.current > 1) {
      dragStart.current = {
        x: e.touches[0].clientX - offsetRef.current.x,
        y: e.touches[0].clientY - offsetRef.current.y,
      };
    }
  };

  const onZoomTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const distance = touchDistance(e.touches);

      if (lastDistance.current !== null) {
        const difference = distance - lastDistance.current;
        applyScale(currentScale.current + difference / 250);
      }

      lastDistance.current = distance;
      return;
    }

    if (e.touches.length === 1 && dragStart.current && currentScale.current > 1) {
      const next = {
        x: e.touches[0].clientX - dragStart.current.x,
        y: e.touches[0].clientY - dragStart.current.y,
      };
      offsetRef.current = next;
      setOffset(next);
    }
  };

  const onZoomTouchEnd = () => {
    lastDistance.current = null;
    dragStart.current = null;
  };

  const onZoomMouseDown = (e: React.MouseEvent) => {
    if (currentScale.current <= 1) return;

    dragStart.current = {
      x: e.clientX - offsetRef.current.x,
      y: e.clientY - offsetRef.current.y,
    };
  };

  const onZoomMouseMove = (e: React.MouseEvent) => {
    if (!dragStart.current || currentScale.current <= 1) return;

    const next = {
      x: e.clientX - dragStart.current.x,
      y: e.clientY - dragStart.current.y,
    };
    offsetRef.current = next;
    setOffset(next);
  };

  const onZoomMouseUp = () => {
    dragStart.current = null;
  };

  const onZoomWheel = (e: React.WheelEvent) => {
    applyScale(currentScale.current - e.deltaY / 400);
  };

  const onZoomDoubleClick = () => {
    applyScale(currentScale.current > 1 ? 1 : 2.5);
  };

  // Fermer avec Échap + bloquer le scroll de la page
  useEffect(() => {
    if (!imageModalVisible) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeImageZoom();
    };

    window.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageModalVisible]);

  // =====================================================
  // CHARGEMENT DU PRODUIT
  // =====================================================

  useEffect(() => {
    if (id) {
      loadProduct();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // =====================================================
  // CHARGEMENT DU FAVORI
  // =====================================================

  useEffect(() => {
    if (product?.id) {
      loadFavoriteStatus(String(product.id));
    }
  }, [product?.id]);

  function loadFavoriteStatus(productId: string) {
    try {
      const storedFavorites = localStorage.getItem(FAVORITES_KEY);

      if (!storedFavorites) {
        setIsFavorite(false);
        return;
      }

      const favorites: FavoriteItem[] = JSON.parse(storedFavorites);

      const exists = favorites.some(
        (favorite) =>
          favorite.type === "product" &&
          String(favorite.id) === String(productId)
      );

      setIsFavorite(exists);
    } catch (error) {
      console.log("ERREUR LECTURE FAVORIS :", error);
      setIsFavorite(false);
    }
  }

  // =====================================================
  // AJOUT / RETRAIT FAVORI
  // =====================================================

  function toggleProductFavorite() {
    if (!product || favoriteLoading) return;

    try {
      setFavoriteLoading(true);

      const storedFavorites = localStorage.getItem(FAVORITES_KEY);

      const favorites: FavoriteItem[] = storedFavorites
        ? JSON.parse(storedFavorites)
        : [];

      const existingIndex = favorites.findIndex(
        (favorite) =>
          favorite.type === "product" &&
          String(favorite.id) === String(product.id)
      );

      if (existingIndex >= 0) {
        favorites.splice(existingIndex, 1);
        localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
        setIsFavorite(false);
        showToast("Favoris", "Produit retiré de vos favoris.");
        return;
      }

      const favoriteProduct: FavoriteItem = {
        id: String(product.id),
        type: "product",
        nom: product.nom,
        image: product.image1 ?? null,
        prix: product.prix ?? null,
        prix_cdf: product.prix_cdf ?? null,
        monnaie: product.monnaie ?? null,
        shop_name: store?.nom_boutique || product.shop_name || null,
        store_id: product.store_id ?? null,
        ville: store?.ville || product.city || null,
        commune: store?.commune || product.commune || null,
        quartier: store?.quartier || product.quartier || null,
        avenue: store?.avenue || product.avenue || null,
      };

      favorites.unshift(favoriteProduct);
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
      setIsFavorite(true);
      showToast("Favoris", "Produit ajouté à vos favoris.");
    } catch (error) {
      console.log("ERREUR FAVORIS :", error);
      showToast(
        "Erreur",
        "Impossible de modifier vos favoris pour le moment.",
        "error"
      );
    } finally {
      setFavoriteLoading(false);
    }
  }

  // =====================================================
  // CHARGER PRODUIT
  // =====================================================

  async function loadProduct() {
    try {
      setLoading(true);
      setProduct(null);
      setStore(null);
      setSimilarProducts([]);
      setImageError(false);
      setIsFavorite(false);
      setShowFullDescription(false);

      if (!id) return;

      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("id", id)
        .single();

      if (error) {
        console.log("ERREUR PRODUIT :", error);
        return;
      }

      if (!data) return;

      const productData: Product = {
        ...data,
        id: String(data.id),
      };

      setProduct(productData);

      // BOUTIQUE

      if (productData.store_id !== undefined && productData.store_id !== null) {
        const { data: storeData, error: storeError } = await supabase
          .from("stores")
          .select(
            `
            id,
            nom_boutique,
            image,
            ville,
            commune,
            quartier,
            avenue,
            numero_magasin,
            whatsapp
          `
          )
          .eq("id", productData.store_id)
          .maybeSingle();

        if (storeError) {
          console.log("ERREUR BOUTIQUE :", storeError);
        }

        if (!storeError && storeData) {
          setStore(storeData);
        }
      }

      await loadSimilarProducts(productData);
    } catch (error) {
      console.log("ERREUR CHARGEMENT :", error);
    } finally {
      setLoading(false);
    }
  }

  // =====================================================
  // BOUTIQUES ACTIVES
  // =====================================================

  async function getActiveStoreIds(): Promise<string[]> {
    try {
      const { data, error } = await supabase.rpc("get_active_store_ids");

      if (error) {
        console.log("ERREUR BOUTIQUES ACTIVES :", error);
        return [];
      }

      if (!data) return [];

      return data
        .map((item: any) => {
          if (typeof item === "object" && item !== null) {
            return String(item.store_id);
          }

          return String(item);
        })
        .filter((value: string) => value !== "undefined" && value !== "null");
    } catch (error) {
      console.log("ERREUR ACTIVE STORES :", error);
      return [];
    }
  }

  // =====================================================
  // PRODUITS SIMILAIRES
  // =====================================================

  async function loadSimilarProducts(currentProduct: Product) {
    try {
      setLoadingSimilar(true);
      setSimilarProducts([]);

      const currentId = String(currentProduct.id);
      const activeStoreIds = await getActiveStoreIds();

      if (activeStoreIds.length === 0) {
        setSimilarProducts([]);
        return;
      }

      const { data, error } = await supabase
        .from("products")
        .select(
          `
          id,
          nom,
          prix,
          prix_cdf,
          monnaie,
          image1,
          disponible,
          description,
          categorie,
          shop_name,
          city,
          commune,
          quartier,
          avenue,
          building_name,
          store_number,
          merchant_phone,
          whatsapp,
          store_id,
          status
        `
        )
        .in("store_id", activeStoreIds)
        .eq("status", "active")
        .eq("disponible", true)
        .neq("id", currentId)
        .limit(100);

      if (error) {
        console.log("ERREUR PRODUITS SIMILAIRES :", error);
        setSimilarProducts([]);
        return;
      }

      if (!data || data.length === 0) {
        setSimilarProducts([]);
        return;
      }

      const products: Product[] = data.map((item: any) => ({
        ...item,
        id: String(item.id),
      }));

      const scoredProducts = products.map((item: Product) => {
        const nameScore = nameSimilarity(currentProduct.nom, item.nom);

        const categoryScore = categorySimilarity(
          currentProduct.categorie,
          item.categorie
        );

        const descriptionScore = descriptionSimilarity(
          currentProduct.description,
          item.description
        );

        let score = 0;

        if (nameScore >= 0.9) {
          score += 60;
        } else if (nameScore >= 0.7) {
          score += 45;
        } else if (nameScore >= 0.5) {
          score += 30;
        }

        if (descriptionScore >= 0.8) {
          score += 35;
        } else if (descriptionScore >= 0.6) {
          score += 25;
        } else if (descriptionScore >= 0.4) {
          score += 15;
        }

        if (categoryScore >= 0.9) {
          score += 15;
        } else if (categoryScore >= 0.7) {
          score += 10;
        }

        const hasStrongName = nameScore >= 0.5;
        const hasStrongDescription = descriptionScore >= 0.4;
        const sameCategory = categoryScore >= 0.9;

        if (sameCategory && nameScore < 0.35 && descriptionScore < 0.25) {
          score = 0;
        }

        if (!hasStrongName && !hasStrongDescription) {
          score = 0;
        }

        if (nameScore >= 0.8) {
          score += 25;
        }

        if (nameScore >= 0.5 && categoryScore >= 0.9) {
          score += 20;
        }

        if (nameScore >= 0.5 && descriptionScore >= 0.4) {
          score += 20;
        }

        return {
          product: item,
          score,
          nameScore,
          categoryScore,
          descriptionScore,
        };
      });

      const filteredProducts = scoredProducts.filter((item) => {
        const { score, nameScore, categoryScore, descriptionScore } = item;

        if (nameScore >= 0.7) return true;
        if (nameScore >= 0.5 && categoryScore >= 0.9) return true;
        if (descriptionScore >= 0.6 && categoryScore >= 0.7) return true;
        if (nameScore >= 0.4 && descriptionScore >= 0.4) return true;
        if (score >= 65) return true;

        return false;
      });

      const sortedProducts = filteredProducts
        .sort((a, b) => {
          if (b.nameScore !== a.nameScore) {
            return b.nameScore - a.nameScore;
          }

          if (b.descriptionScore !== a.descriptionScore) {
            return b.descriptionScore - a.descriptionScore;
          }

          if (b.categoryScore !== a.categoryScore) {
            return b.categoryScore - a.categoryScore;
          }

          return b.score - a.score;
        })
        .slice(0, 10)
        .map((item) => item.product);

      setSimilarProducts(sortedProducts);
    } catch (error) {
      console.log("ERREUR SIMILAIRES :", error);
      setSimilarProducts([]);
    } finally {
      setLoadingSimilar(false);
    }
  }

  // =====================================================
  // PRIX
  // =====================================================

  function getPrices() {
    if (!product) return { usd: null, cdf: null };

    const usd = Number(product.prix) > 0 ? Number(product.prix) : null;

    const cdf =
      product.prix_cdf !== undefined &&
      product.prix_cdf !== null &&
      Number(product.prix_cdf) > 0
        ? Number(product.prix_cdf)
        : null;

    return { usd, cdf };
  }

  function renderPrice() {
    const { usd, cdf } = getPrices();

    if (usd !== null && cdf !== null) {
      return (
        <div className="mt-4 flex flex-wrap items-baseline gap-x-2">
          <span className="text-4xl font-black tracking-tight text-emerald-600 dark:text-emerald-400">
            {formatNumber(usd)}
          </span>
          <span className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
            $
          </span>
          <span className="mx-1 font-black text-slate-300 dark:text-slate-600">
            •
          </span>
          <span className="text-2xl font-extrabold text-slate-800 dark:text-slate-100">
            {formatNumber(cdf)}
          </span>
          <span className="text-base font-extrabold text-slate-500 dark:text-slate-400">
            FC
          </span>
        </div>
      );
    }

    if (usd !== null) {
      return (
        <div className="mt-4 flex items-baseline gap-1.5">
          <span className="text-4xl font-black tracking-tight text-emerald-600 dark:text-emerald-400">
            {formatNumber(usd)}
          </span>
          <span className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
            $
          </span>
        </div>
      );
    }

    if (cdf !== null) {
      return (
        <div className="mt-4 flex items-baseline gap-1.5">
          <span className="text-4xl font-black tracking-tight text-emerald-600 dark:text-emerald-400">
            {formatNumber(cdf)}
          </span>
          <span className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
            FC
          </span>
        </div>
      );
    }

    return null;
  }

  // =====================================================
  // PRIX POUR PARTAGE
  // =====================================================

  function getSharePrice(): string {
    if (!product) return "";

    const { usd, cdf } = getPrices();

    if (usd !== null && cdf !== null) {
      return `${formatNumber(usd)} $ • ${formatNumber(cdf)} FC`;
    }

    if (usd !== null) return `${formatNumber(usd)} $`;
    if (cdf !== null) return `${formatNumber(cdf)} FC`;

    return "";
  }

  // =====================================================
  // ADRESSE
  // =====================================================

  function getAddressParts() {
    if (!product) return [];

    const parts: { label: string; value: string }[] = [];

    const ville = store?.ville || product.city;
    const commune = store?.commune || product.commune;
    const quartier = store?.quartier || product.quartier;
    const avenue = store?.avenue || product.avenue;
    const meuble = product.building_name;
    const magasin = store?.numero_magasin || product.store_number;

    if (ville) parts.push({ label: "Ville", value: ville });
    if (commune) parts.push({ label: "Commune", value: commune });
    if (quartier) parts.push({ label: "Quartier", value: quartier });
    if (avenue) parts.push({ label: "Avenue", value: avenue });
    if (meuble) parts.push({ label: "Meuble", value: meuble });
    if (magasin) parts.push({ label: "Magasin N°", value: magasin });

    return parts;
  }

  function getShareAddress(): string {
    const parts = getAddressParts();

    if (parts.length === 0) return "Adresse non renseignée";

    return parts.map((part) => `${part.label} : ${part.value}`).join(", ");
  }

  // =====================================================
  // WHATSAPP
  // =====================================================

  function openWhatsApp() {
    const whatsappNumber = product?.whatsapp || store?.whatsapp;

    if (!whatsappNumber) {
      showToast(
        "WhatsApp",
        "Ce commerçant n'a pas renseigné son numéro WhatsApp.",
        "error"
      );
      return;
    }

    let phone = String(whatsappNumber).replace(/\D/g, "");

    if (phone.startsWith("0")) {
      phone = "243" + phone.substring(1);
    }

    if (!phone.startsWith("243") && phone.length <= 9) {
      phone = "243" + phone;
    }

    if (!phone) {
      showToast("WhatsApp", "Numéro WhatsApp invalide.", "error");
      return;
    }

    try {
      window.open(`https://wa.me/${phone}`, "_blank", "noopener,noreferrer");
    } catch (error) {
      console.log("ERREUR WHATSAPP :", error);
      showToast("Erreur", "Impossible d'ouvrir WhatsApp.", "error");
    }
  }

  // =====================================================
  // APPEL
  // =====================================================

  function callMerchant() {
    if (!product?.merchant_phone) {
      showToast("Téléphone", "Numéro indisponible.", "error");
      return;
    }

    try {
      window.location.href = `tel:${product.merchant_phone}`;
    } catch (error) {
      console.log("ERREUR APPEL :", error);
      showToast("Erreur", "Impossible de lancer l'appel.", "error");
    }
  }

  // =====================================================
  // PARTAGE
  // =====================================================

  async function shareProduct() {
    if (!product) return;

    try {
      const storeName =
        store?.nom_boutique || product.shop_name || "Boutique Marchiva";

      const address = getShareAddress();
      const price = getSharePrice();

      const productUrl = `https://marchivapp.com/produits/${product.id}`;

      const message =
        `${product.nom}\n\n` +
        `Prix : ${price}\n\n` +
        `Boutique : ${storeName}\n\n` +
        `Adresse : ${address}\n\n` +
        `Trouvé sur Marchiva\n\n` +
        `${productUrl}`;

      if (typeof navigator !== "undefined" && navigator.share) {
        // Partage avec l'image du produit quand le navigateur le permet
        if (product.image1) {
          try {
            const response = await fetch(product.image1);
            const blob = await response.blob();
            const file = new File([blob], `marchiva-${product.id}.jpg`, {
              type: blob.type || "image/jpeg",
            });

            if (navigator.canShare && navigator.canShare({ files: [file] })) {
              await navigator.share({
                title: product.nom,
                text: message,
                files: [file],
              });
              return;
            }
          } catch {
            // si l'image ne peut pas être récupérée (CORS...), on partage le texte
          }
        }

        await navigator.share({
          title: product.nom,
          text: message,
        });

        return;
      }

      // Ordinateur sans partage natif : copie du message
      await navigator.clipboard.writeText(message);
      showToast("Partage", "Lien et informations copiés dans le presse-papiers.");
    } catch (error: any) {
      if (error?.name === "AbortError") return;

      console.log("ERREUR PARTAGE :", error);
      showToast(
        "Partage",
        "Impossible de partager ce produit pour le moment.",
        "error"
      );
    }
  }

  // =====================================================
  // OUVRIR BOUTIQUE
  // =====================================================

  function openStore() {
    if (!store?.id) {
      showToast("Boutique", "Cette boutique n'est pas disponible.", "error");
      return;
    }

    router.push(`/store/${String(store.id)}`);
  }

  // =====================================================
  // CHARGEMENT
  // =====================================================

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 dark:bg-slate-950">
        <Loader2 size={36} className="animate-spin text-emerald-600" />
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Chargement du produit...
        </p>
      </div>
    );
  }

  // =====================================================
  // INTROUVABLE
  // =====================================================

  if (!product) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 px-6 text-center dark:bg-slate-950">
        <div className="flex h-24 w-24 items-center justify-center rounded-3xl bg-slate-100 dark:bg-slate-900">
          <Package size={44} className="text-slate-400" />
        </div>

        <h1 className="text-2xl font-black text-slate-900 dark:text-slate-100">
          Produit introuvable
        </h1>

        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-2xl bg-emerald-600 px-8 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700 active:scale-95"
        >
          Retour
        </button>
      </div>
    );
  }

  // =====================================================
  // DONNÉES
  // =====================================================

  const productImage = product.image1 || "";

  const storeName =
    store?.nom_boutique || product.shop_name || "Boutique Marchiva";

  const storeImage = store?.image || "";
  const addressParts = getAddressParts();

  const description = product.description || "";
  const isLongDescription = description.length > 220;

  // =====================================================
  // BOUTONS DE CONTACT
  // =====================================================

  const contactButtons = (
    <>
      <button
        type="button"
        onClick={openWhatsApp}
        className="flex min-h-[54px] flex-1 items-center justify-center gap-2 rounded-2xl bg-green-500 text-sm font-extrabold text-white shadow-lg shadow-green-500/25 transition hover:bg-green-600 active:scale-95"
      >
        <MessageCircle size={20} strokeWidth={2.2} />
        WhatsApp
      </button>

      <button
        type="button"
        onClick={callMerchant}
        className="flex min-h-[54px] flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-blue-500 bg-white text-sm font-extrabold text-blue-600 transition hover:bg-blue-50 active:scale-95 dark:bg-slate-900 dark:text-blue-400 dark:hover:bg-blue-500/10"
      >
        <Phone size={19} strokeWidth={2.2} />
        Appeler
      </button>
    </>
  );

  // =====================================================
  // INTERFACE
  // =====================================================

  return (
    <div className="min-h-screen bg-slate-50 pb-28 text-slate-900 dark:bg-slate-950 dark:text-slate-100 lg:pb-0">
      {/* HEADER */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/80 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/80">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            aria-label="Retour"
            onClick={() => router.back()}
            className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 active:scale-95 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <ArrowLeft size={20} strokeWidth={2.3} />
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">
                Marchiva
              </span>
            </div>
            <p className="truncate text-sm font-bold text-slate-600 dark:text-slate-300">
              {product.nom}
            </p>
          </div>

          <button
            type="button"
            aria-label={isFavorite ? "Retirer des favoris" : "Ajouter aux favoris"}
            aria-pressed={isFavorite}
            onClick={toggleProductFavorite}
            disabled={favoriteLoading}
            className={`flex h-11 w-11 items-center justify-center rounded-2xl border transition active:scale-95 ${
              isFavorite
                ? "border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-500/10"
                : "border-slate-200 bg-white hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800"
            }`}
          >
            {favoriteLoading ? (
              <Loader2 size={18} className="animate-spin text-red-500" />
            ) : (
              <Heart
                size={20}
                strokeWidth={2.2}
                className={
                  isFavorite
                    ? "fill-red-500 text-red-500"
                    : "text-slate-700 dark:text-slate-200"
                }
              />
            )}
          </button>

          <button
            type="button"
            aria-label="Partager"
            onClick={shareProduct}
            className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 active:scale-95 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Share2 size={20} strokeWidth={2.2} />
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 lg:pt-10">
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
          {/* IMAGE PRODUIT */}
          <div className="lg:sticky lg:top-24 lg:self-start">
            <button
              type="button"
              onClick={openImageZoom}
              disabled={!productImage || imageError}
              className="group relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              {productImage && !imageError ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={productImage}
                    alt={product.nom}
                    onError={() => setImageError(true)}
                    className="h-full w-full object-contain transition duration-500 group-hover:scale-105"
                  />

                  <span className="absolute bottom-4 right-4 flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1.5 text-xs font-bold text-white opacity-90 backdrop-blur transition group-hover:opacity-100">
                    <Maximize2 size={13} />
                    Agrandir
                  </span>
                </>
              ) : (
                <div className="flex flex-col items-center gap-3 text-slate-400">
                  <Package size={56} strokeWidth={1.6} />
                  <span className="text-sm font-semibold">
                    Image indisponible
                  </span>
                </div>
              )}
            </button>
          </div>

          {/* INFORMATIONS PRODUIT */}
          <div className="min-w-0">
            {product.categorie && (
              <span className="inline-block rounded-full bg-blue-50 px-3 py-1 text-[11px] font-black uppercase tracking-[0.15em] text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                {product.categorie}
              </span>
            )}

            <h1 className="mt-3 text-3xl font-black leading-tight tracking-tight sm:text-4xl">
              {product.nom}
            </h1>

            {description && (
              <div className="mt-3">
                <p
                  className={`whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-400 sm:text-base ${
                    showFullDescription ? "" : "line-clamp-5"
                  }`}
                >
                  {description}
                </p>

                {isLongDescription && (
                  <button
                    type="button"
                    onClick={() => setShowFullDescription((v) => !v)}
                    className="mt-1 text-sm font-bold text-emerald-600 hover:underline dark:text-emerald-400"
                  >
                    {showFullDescription ? "Voir moins" : "Voir plus"}
                  </button>
                )}
              </div>
            )}

            {renderPrice()}

            {/* DISPONIBILITÉ */}
            <div
              className={`mt-4 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-extrabold ${
                product.disponible
                  ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
                  : "bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  product.disponible ? "bg-emerald-500" : "bg-red-500"
                }`}
              />
              {product.disponible ? "Disponible" : "Indisponible"}
            </div>

            <hr className="my-6 border-slate-200 dark:border-slate-800" />

            {/* VENDEUR */}
            <p className="mb-2.5 text-[11px] font-black uppercase tracking-[0.15em] text-slate-400">
              Vendeur
            </p>

            <button
              type="button"
              onClick={openStore}
              disabled={!store?.id}
              className="group flex w-full items-center gap-3.5 rounded-3xl border border-slate-200 bg-white p-3.5 text-left shadow-sm transition hover:border-emerald-300 hover:shadow-md disabled:cursor-default disabled:hover:border-slate-200 disabled:hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-500/50"
            >
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-emerald-50 dark:bg-slate-800">
                {storeImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={storeImage}
                    alt={storeName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <StoreIcon
                    size={26}
                    strokeWidth={2.1}
                    className="text-emerald-600"
                  />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-black uppercase tracking-[0.12em] text-slate-400">
                  Boutique
                </p>
                <p className="truncate text-base font-extrabold">{storeName}</p>
                <p className="mt-1 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                  <MapPin size={13} />
                  <span className="truncate">
                    {store?.ville || product.city || "RDC"}
                  </span>
                </p>
              </div>

              {store?.id && (
                <span className="flex items-center gap-0.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-extrabold text-white transition group-hover:bg-emerald-700">
                  Voir
                  <ChevronRight size={16} strokeWidth={2.5} />
                </span>
              )}
            </button>

            {/* ADRESSE */}
            <div className="mt-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-500/10">
                  <MapPin size={19} strokeWidth={2.2} className="text-blue-500" />
                </div>

                <div>
                  <h3 className="text-base font-extrabold">
                    Adresse de la boutique
                  </h3>
                  <p className="text-xs text-slate-400">
                    Où retrouver ce produit
                  </p>
                </div>
              </div>

              {addressParts.length > 0 ? (
                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  {addressParts.map((part, index) => (
                    <div
                      key={`${part.label}-${index}`}
                      className="rounded-2xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/50"
                    >
                      <p className="text-[10px] font-extrabold uppercase tracking-wide text-slate-400">
                        {part.label}
                      </p>
                      <p className="mt-1 line-clamp-2 text-sm font-bold">
                        {part.value}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-4 rounded-2xl bg-slate-50 p-3.5 text-sm text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
                  Adresse non renseignée
                </div>
              )}
            </div>

            {/* CONTACT (ordinateur) */}
            <div className="mt-6 hidden gap-3 lg:flex">{contactButtons}</div>
          </div>
        </div>

        {/* PRODUITS SIMILAIRES */}
        {(loadingSimilar || similarProducts.length > 0) && (
          <section className="mt-14 rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
            <p className="text-[11px] font-black uppercase tracking-[0.15em] text-slate-400">
              À découvrir
            </p>

            <h2 className="mt-1 text-2xl font-black tracking-tight">
              Produits similaires
            </h2>

            <p className="mb-5 mt-1 text-sm text-slate-500 dark:text-slate-400">
              Des produits proches de celui-ci
            </p>

            {loadingSimilar ? (
              <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500 dark:text-slate-400">
                <Loader2 size={18} className="animate-spin text-emerald-600" />
                Recherche de produits similaires...
              </div>
            ) : (
              <div className="-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-3 sm:gap-4">
                {similarProducts.map((item) => (
                  <SimilarProductCard key={String(item.id)} item={item} />
                ))}
              </div>
            )}
          </section>
        )}

        <div className="h-10" />
      </main>

      {/* CONTACT (mobile : barre fixe en bas) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/90 p-3 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/90 lg:hidden">
        <div className="mx-auto flex max-w-xl gap-3">{contactButtons}</div>
      </div>

      {/* MODAL IMAGE / ZOOM */}
      {imageModalVisible && productImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black"
          role="dialog"
          aria-modal="true"
        >
          <button
            type="button"
            aria-label="Fermer"
            onClick={closeImageZoom}
            className="absolute right-4 top-4 z-10 flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-white/15 text-white backdrop-blur transition hover:bg-white/25 active:scale-95"
          >
            <X size={24} strokeWidth={2.4} />
          </button>

          <div
            className="flex h-full w-full touch-none select-none items-center justify-center overflow-hidden"
            onClick={(e) => {
              if (e.target === e.currentTarget && zoom === 1) closeImageZoom();
            }}
            onTouchStart={onZoomTouchStart}
            onTouchMove={onZoomTouchMove}
            onTouchEnd={onZoomTouchEnd}
            onTouchCancel={onZoomTouchEnd}
            onMouseDown={onZoomMouseDown}
            onMouseMove={onZoomMouseMove}
            onMouseUp={onZoomMouseUp}
            onMouseLeave={onZoomMouseUp}
            onWheel={onZoomWheel}
            onDoubleClick={onZoomDoubleClick}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={productImage}
              alt={product.nom}
              draggable={false}
              style={{
                transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
                cursor: zoom > 1 ? "grab" : "zoom-in",
              }}
              className="max-h-[85vh] max-w-full object-contain transition-transform duration-75"
            />
          </div>

          {/* Contrôles de zoom */}
          <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/15 bg-white/10 p-1.5 text-white backdrop-blur">
            <button
              type="button"
              aria-label="Réduire"
              onClick={() => applyScale(currentScale.current - 0.5)}
              className="flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-white/15"
            >
              <ZoomOut size={18} />
            </button>

            <span className="min-w-[3.5rem] text-center text-xs font-bold">
              {Math.round(zoom * 100)}%
            </span>

            <button
              type="button"
              aria-label="Agrandir"
              onClick={() => applyScale(currentScale.current + 0.5)}
              className="flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-white/15"
            >
              <ZoomIn size={18} />
            </button>
          </div>
        </div>
      )}

      {/* MESSAGE TEMPORAIRE */}
      {toast && (
        <div
          role="status"
          className="fixed left-1/2 top-20 z-[60] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2"
        >
          <div
            className={`flex items-start gap-3 rounded-2xl border px-4 py-3 shadow-xl backdrop-blur ${
              toast.type === "success"
                ? "border-emerald-200 bg-white text-slate-800 dark:border-emerald-900 dark:bg-slate-900 dark:text-slate-100"
                : "border-red-200 bg-white text-slate-800 dark:border-red-900 dark:bg-slate-900 dark:text-slate-100"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-emerald-500" />
            ) : (
              <X size={20} className="mt-0.5 shrink-0 text-red-500" />
            )}

            <div>
              <p className="text-sm font-extrabold">{toast.title}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {toast.message}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
