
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
  ShieldCheck,
  Sparkles,
  MapPinned,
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
// TEXTE NORMALISÉ + SIMILARITÉ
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
    if (wordA[i] === wordB[i]) common++;
    else break;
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
// FORMAT NOMBRE + PRIX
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

function getPriceValues(item: Pick<Product, "prix" | "prix_cdf">) {
  const usd = Number(item.prix) > 0 ? Number(item.prix) : null;

  const cdf =
    item.prix_cdf !== undefined &&
    item.prix_cdf !== null &&
    Number(item.prix_cdf) > 0
      ? Number(item.prix_cdf)
      : null;

  return { usd, cdf };
}

function formatPriceText(usd: number | null, cdf: number | null): string {
  if (usd !== null && cdf !== null) {
    return `${formatNumber(usd)} $ • ${formatNumber(cdf)} FC`;
  }

  if (usd !== null) return `${formatNumber(usd)} $`;
  if (cdf !== null) return `${formatNumber(cdf)} FC`;

  return "";
}

// =======================================================
// CARTE PRODUIT SIMILAIRE
// =======================================================

function SimilarProductCard({ item }: { item: Product }) {
  const router = useRouter();
  const { usd, cdf } = getPriceValues(item);

  return (
    <button
      type="button"
      onClick={() => router.push(`/product/${item.id}`)}
      className="group w-[190px] shrink-0 snap-start overflow-hidden rounded-[25px] bg-white text-left shadow-[0_5px_24px_rgba(30,64,90,0.055)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_14px_35px_rgba(30,64,90,0.11)] sm:w-[220px]"
    >
      <div className="relative aspect-[1/1.08] overflow-hidden bg-[#F4F8F6]">
        {item.image1 ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.image1}
            alt={item.nom}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.06]"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <Package
              size={38}
              strokeWidth={1.3}
              className="text-slate-300"
            />
          </div>
        )}

        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1.5 text-[10px] font-bold tracking-wide text-[#16834A] shadow-sm backdrop-blur">
          Marchiva
        </span>

        {!item.disponible && (
          <span className="absolute bottom-3 left-3 rounded-full bg-slate-900/75 px-3 py-1.5 text-[10px] font-semibold text-white backdrop-blur">
            Indisponible
          </span>
        )}
      </div>

      <div className="p-4">
        <h4 className="line-clamp-2 min-h-[40px] text-[13px] font-bold leading-5 text-[#243449]">
          {item.nom}
        </h4>

        <p className="mt-2 text-[15px] font-extrabold tracking-tight text-[#16834A]">
          {formatPriceText(usd, cdf)}
        </p>

        {(item.shop_name || item.city) && (
          <p className="mt-2.5 flex items-center gap-1.5 truncate text-[11px] font-medium text-slate-400">
            <MapPin size={12} className="shrink-0 text-[#22C55E]" />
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

  const [product, setProduct] = useState<Product | null>(null);
  const [store, setStore] = useState<StoreData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingSimilar, setLoadingSimilar] = useState(false);
  const [similarProducts, setSimilarProducts] = useState<Product[]>([]);
  const [imageModalVisible, setImageModalVisible] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [showFullDescription, setShowFullDescription] = useState(false);

  const [isFavorite, setIsFavorite] = useState(false);
  const [favoriteLoading, setFavoriteLoading] = useState(false);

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
  // ZOOM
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
    if (id) loadProduct();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // =====================================================
  // FAVORIS
  // =====================================================

  useEffect(() => {
    if (product?.id) loadFavoriteStatus(String(product.id));
  }, [product?.id]);

  function loadFavoriteStatus(productId: string) {
    try {
      const storedFavorites = localStorage.getItem(FAVORITES_KEY);

      if (!storedFavorites) {
        setIsFavorite(false);
        return;
      }

      const favorites: FavoriteItem[] = JSON.parse(storedFavorites);

      setIsFavorite(
        favorites.some(
          (favorite) =>
            favorite.type === "product" &&
            String(favorite.id) === String(productId)
        )
      );
    } catch (error) {
      console.log("ERREUR LECTURE FAVORIS :", error);
      setIsFavorite(false);
    }
  }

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
      showToast("Erreur", "Impossible de modifier vos favoris pour le moment.", "error");
    } finally {
      setFavoriteLoading(false);
    }
  }

  // =====================================================
  // CHARGER PRODUIT ET BOUTIQUE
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

      if (productData.store_id !== undefined && productData.store_id !== null) {
        const { data: storeData, error: storeError } = await supabase
          .from("stores")
          .select(`
            id,
            nom_boutique,
            image,
            ville,
            commune,
            quartier,
            avenue,
            numero_magasin,
            whatsapp
          `)
          .eq("id", productData.store_id)
          .maybeSingle();

        if (storeError) {
          console.log("ERREUR BOUTIQUE :", storeError);
        }

        if (!storeError && storeData) setStore(storeData);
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
        .select(`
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
        `)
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

        if (nameScore >= 0.9) score += 60;
        else if (nameScore >= 0.7) score += 45;
        else if (nameScore >= 0.5) score += 30;

        if (descriptionScore >= 0.8) score += 35;
        else if (descriptionScore >= 0.6) score += 25;
        else if (descriptionScore >= 0.4) score += 15;

        if (categoryScore >= 0.9) score += 15;
        else if (categoryScore >= 0.7) score += 10;

        const hasStrongName = nameScore >= 0.5;
        const hasStrongDescription = descriptionScore >= 0.4;
        const sameCategory = categoryScore >= 0.9;

        if (sameCategory && nameScore < 0.35 && descriptionScore < 0.25) {
          score = 0;
        }

        if (!hasStrongName && !hasStrongDescription) score = 0;
        if (nameScore >= 0.8) score += 25;
        if (nameScore >= 0.5 && categoryScore >= 0.9) score += 20;
        if (nameScore >= 0.5 && descriptionScore >= 0.4) score += 20;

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
          if (b.nameScore !== a.nameScore) return b.nameScore - a.nameScore;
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

  function renderPrice() {
    if (!product) return null;

    const { usd, cdf } = getPriceValues(product);

    if (usd !== null && cdf !== null) {
      return (
        <div className="mt-5 flex flex-wrap items-baseline gap-x-2">
          <span className="text-4xl font-black tracking-tight text-[#16834A] sm:text-5xl">
            {formatNumber(usd)}
          </span>
          <span className="text-xl font-extrabold text-[#16834A]">$</span>
          <span className="mx-1 font-bold text-[#C2D4C8]">•</span>
          <span className="text-2xl font-extrabold text-[#304257]">
            {formatNumber(cdf)}
          </span>
          <span className="text-base font-bold text-[#718094]">FC</span>
        </div>
      );
    }

    if (usd !== null) {
      return (
        <div className="mt-5 flex items-baseline gap-2">
          <span className="text-4xl font-black tracking-tight text-[#16834A] sm:text-5xl">
            {formatNumber(usd)}
          </span>
          <span className="text-xl font-extrabold text-[#16834A]">$</span>
        </div>
      );
    }

    if (cdf !== null) {
      return (
        <div className="mt-5 flex items-baseline gap-2">
          <span className="text-4xl font-black tracking-tight text-[#16834A] sm:text-5xl">
            {formatNumber(cdf)}
          </span>
          <span className="text-xl font-extrabold text-[#16834A]">FC</span>
        </div>
      );
    }

    return null;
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

    if (phone.startsWith("0")) phone = "243" + phone.substring(1);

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
      const shareStoreName =
        store?.nom_boutique || product.shop_name || "Boutique Marchiva";

      const { usd, cdf } = getPriceValues(product);
      const address = getShareAddress();
      const price = formatPriceText(usd, cdf);
      const productUrl = `https://marchivapp.com/produits/${product.id}`;

      const message =
        `${product.nom}\n\n` +
        `Prix : ${price}\n\n` +
        `Boutique : ${shareStoreName}\n\n` +
        `Adresse : ${address}\n\n` +
        `Trouvé sur Marchiva\n\n` +
        `${productUrl}`;

      if (typeof navigator !== "undefined" && navigator.share) {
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
            // Partage du texte si l'image ne peut pas être récupérée.
          }
        }

        await navigator.share({
          title: product.nom,
          text: message,
        });

        return;
      }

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
      <div
        style={{ colorScheme: "light" }}
        className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#F7F9F8]"
      >
        <div className="flex h-16 w-16 items-center justify-center rounded-[24px] bg-[#EAF6EE]">
          <Loader2 size={30} className="animate-spin text-[#22A45B]" />
        </div>
        <div className="text-center">
          <p className="font-extrabold text-[#304257]">Marchiva</p>
          <p className="mt-1 text-[12px] text-[#8A98A7]">
            Chargement du produit...
          </p>
        </div>
      </div>
    );
  }

  // =====================================================
  // INTROUVABLE
  // =====================================================

  if (!product) {
    return (
      <div
        style={{ colorScheme: "light" }}
        className="flex min-h-screen flex-col items-center justify-center gap-5 bg-[#F7F9F8] px-6 text-center"
      >
        <div className="flex h-24 w-24 items-center justify-center rounded-[30px] bg-white shadow-[0_8px_30px_rgba(35,60,50,0.06)]">
          <Package size={42} className="text-slate-300" />
        </div>

        <div>
          <h1 className="text-2xl font-extrabold text-[#304257]">
            Produit introuvable
          </h1>
          <p className="mt-2 max-w-sm text-[13px] leading-relaxed text-[#82909F]">
            Ce produit n'est peut-être plus disponible ou le lien est incorrect.
          </p>
        </div>

        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-full bg-[#22C55E] px-8 py-3.5 text-[13px] font-extrabold text-white shadow-[0_5px_15px_rgba(34,197,94,0.18)] transition hover:bg-[#18A84F] active:scale-95"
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
  const storeName = store?.nom_boutique || product.shop_name || "Boutique Marchiva";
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
        className="flex h-[52px] flex-1 items-center justify-center gap-2 rounded-full bg-[#22C55E] px-4 text-[13px] font-extrabold text-white shadow-[0_5px_15px_rgba(34,197,94,0.18)] transition hover:bg-[#18A84F] active:scale-[0.98]"
      >
        <MessageCircle size={18} strokeWidth={2.3} />
        WhatsApp
      </button>

      <button
        type="button"
        onClick={callMerchant}
        className="flex h-[52px] flex-1 items-center justify-center gap-2 rounded-full bg-[#EDF3FA] px-4 text-[13px] font-extrabold text-[#34516D] transition hover:bg-[#E2ECF6] active:scale-[0.98]"
      >
        <Phone size={18} strokeWidth={2.2} />
        Appeler
      </button>
    </>
  );

  // =====================================================
  // INTERFACE MARCHIVA — DESIGN PREMIUM
  // =====================================================

  return (
    <div
      style={{ colorScheme: "light" }}
      className="min-h-screen overflow-x-hidden bg-[#F7F9F8] pb-28 text-[#26364A] lg:pb-12"
    >
      {/* EN-TÊTE */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex h-[68px] max-w-6xl items-center gap-3 px-4 sm:px-6">
          <button
            type="button"
            aria-label="Retour"
            onClick={() => router.back()}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F4F7F5] text-[#34465B] transition hover:bg-[#EAF6EE] hover:text-[#16834A] active:scale-95"
          >
            <ArrowLeft size={19} />
          </button>

          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.19em] text-[#22A45B]">
              Marchiva
            </p>
            <p className="mt-0.5 truncate text-[13px] font-semibold text-[#35465A]">
              {product.nom}
            </p>
          </div>

          <button
            type="button"
            aria-label={isFavorite ? "Retirer des favoris" : "Ajouter aux favoris"}
            aria-pressed={isFavorite}
            onClick={toggleProductFavorite}
            disabled={favoriteLoading}
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition active:scale-95 ${
              isFavorite
                ? "bg-[#FFF0F1] text-[#E34E62]"
                : "bg-[#F4F7F5] text-[#607184] hover:bg-[#FFF0F1] hover:text-[#E34E62]"
            }`}
          >
            {favoriteLoading ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <Heart
                size={19}
                strokeWidth={2}
                className={isFavorite ? "fill-current" : ""}
              />
            )}
          </button>

          <button
            type="button"
            aria-label="Partager"
            onClick={shareProduct}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F4F7F5] text-[#607184] transition hover:bg-[#EAF6EE] hover:text-[#16834A] active:scale-95"
          >
            <Share2 size={18} />
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-10 pt-5 sm:px-6 sm:pt-8 lg:pt-9">
        {/* FIL D'ARIANE */}
        <div className="mb-6 hidden items-center gap-2 text-[12px] font-medium text-slate-400 sm:flex">
          <span>Marchiva</span>
          <ChevronRight size={13} />
          <span className="text-[#16834A]">Détails du produit</span>
        </div>

        <div className="grid items-start gap-7 lg:grid-cols-[1.04fr_0.96fr] lg:gap-12">
          {/* VISUEL DU PRODUIT */}
          <section className="lg:sticky lg:top-24">
            <div className="relative overflow-hidden rounded-[30px] bg-white p-2.5 shadow-[0_8px_35px_rgba(35,60,50,0.055)] sm:rounded-[36px] sm:p-3">
              <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-[24px] bg-[#F2F7F3] sm:rounded-[29px]">
                {productImage && !imageError ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={productImage}
                      alt={product.nom}
                      onError={() => setImageError(true)}
                      className="h-full w-full object-contain p-5 transition-transform duration-500 sm:p-9"
                    />

                    <div className="absolute left-4 top-4 rounded-full bg-white/90 px-3.5 py-2 text-[10px] font-bold text-[#16834A] shadow-sm backdrop-blur-md">
                      Marchiva · Sélection produit
                    </div>

                    <button
                      type="button"
                      onClick={openImageZoom}
                      aria-label="Agrandir l'image"
                      className="absolute bottom-4 right-4 flex h-11 items-center gap-2 rounded-full bg-white px-4 text-[12px] font-bold text-[#34465B] shadow-[0_4px_18px_rgba(20,40,30,0.10)] transition hover:bg-[#EAF6EE] hover:text-[#16834A] active:scale-95"
                    >
                      <Maximize2 size={15} />
                      Agrandir
                    </button>
                  </>
                ) : (
                  <div className="flex flex-col items-center gap-3 text-slate-300">
                    <div className="flex h-20 w-20 items-center justify-center rounded-[25px] bg-white shadow-sm">
                      <Package size={40} strokeWidth={1.3} />
                    </div>
                    <span className="text-[13px] font-medium text-slate-400">
                      Image indisponible
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4 hidden items-center justify-center gap-2 text-[12px] font-medium text-slate-400 sm:flex">
              <ShieldCheck size={15} className="text-[#22A45B]" />
              Explorez les produits des boutiques sur Marchiva
            </div>
          </section>

          {/* INFORMATIONS */}
          <section className="min-w-0 space-y-5">
            <div className="rounded-[28px] bg-white p-5 shadow-[0_7px_30px_rgba(35,60,50,0.045)] sm:rounded-[32px] sm:p-7">
              {/* CATÉGORIE ET DISPONIBILITÉ */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="rounded-full bg-[#EAF6EE] px-3.5 py-2 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#16834A]">
                  {product.categorie || "Produit"}
                </span>

                <span
                  className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[11px] font-bold ${
                    product.disponible
                      ? "bg-[#EFF8F1] text-[#23844B]"
                      : "bg-[#FFF1F1] text-[#D64B57]"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      product.disponible ? "bg-[#22C55E]" : "bg-[#E34E62]"
                    }`}
                  />
                  {product.disponible ? "Disponible" : "Indisponible"}
                </span>
              </div>

              {/* NOM */}
              <h1 className="mt-5 text-[25px] font-extrabold leading-[1.2] tracking-[-0.8px] text-[#26384D] sm:text-[32px] sm:leading-[1.2]">
                {product.nom}
              </h1>

              {/* DESCRIPTION */}
              {description && (
                <div className="mt-4">
                  <p
                    className={`whitespace-pre-line text-[13px] leading-[1.9] text-[#718094] sm:text-[14px] ${
                      showFullDescription ? "" : "line-clamp-5"
                    }`}
                  >
                    {description}
                  </p>

                  {isLongDescription && (
                    <button
                      type="button"
                      onClick={() => setShowFullDescription((v) => !v)}
                      className="mt-2 text-[12px] font-bold text-[#16834A] transition hover:text-[#116B3B]"
                    >
                      {showFullDescription
                        ? "Voir moins ↑"
                        : "Lire toute la description ↓"}
                    </button>
                  )}
                </div>
              )}

              {/* PRIX */}
              <div className="mt-7 rounded-[23px] bg-[#F0F8F2] px-5 py-5 sm:px-6 sm:py-6">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.17em] text-[#57936D]">
                  Prix du produit
                </p>
                {renderPrice()}
                <p className="mt-2 text-[11px] font-medium text-[#8A9B91]">
                  Prix communiqué par le vendeur
                </p>
              </div>

              {/* BOUTIQUE */}
              <div className="mt-7">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#9AA6B2]">
                    Vendu par
                  </p>
                  <span className="flex items-center gap-1.5 text-[10px] font-semibold text-[#27864D]">
                    <ShieldCheck size={13} />
                    Boutique Marchiva
                  </span>
                </div>

                <button
                  type="button"
                  onClick={openStore}
                  disabled={!store?.id}
                  className="group flex w-full items-center gap-3.5 rounded-[21px] bg-[#F7F9F8] p-3.5 text-left transition hover:bg-[#EFF7F1] disabled:cursor-default"
                >
                  <div className="flex h-[58px] w-[58px] shrink-0 items-center justify-center overflow-hidden rounded-[18px] bg-white">
                    {storeImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={storeImage}
                        alt={storeName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <StoreIcon
                        size={25}
                        strokeWidth={1.7}
                        className="text-[#22A45B]"
                      />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-extrabold text-[#304257]">
                      {storeName}
                    </p>
                    <p className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#8A98A7]">
                      <MapPin size={13} className="shrink-0 text-[#22A45B]" />
                      <span className="truncate">
                        {store?.ville || product.city || "RDC"}
                      </span>
                    </p>
                  </div>

                  {store?.id && (
                    <span className="flex h-10 shrink-0 items-center gap-1 rounded-full bg-[#22C55E] px-4 text-[11px] font-extrabold text-white transition group-hover:bg-[#18A84F]">
                      Visiter
                      <ChevronRight size={14} />
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* LOCALISATION */}
            <div className="rounded-[28px] bg-white p-5 shadow-[0_7px_30px_rgba(35,60,50,0.045)] sm:rounded-[30px] sm:p-6">
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[16px] bg-[#EAF6EE] text-[#20934F]">
                  <MapPinned size={19} />
                </div>
                <div>
                  <h3 className="text-[14px] font-extrabold text-[#304257]">
                    Où trouver cette boutique ?
                  </h3>
                  <p className="mt-1 text-[11px] font-medium text-[#9AA6B2]">
                    Adresse communiquée par le vendeur
                  </p>
                </div>
              </div>

              {addressParts.length > 0 ? (
                <div className="mt-5 grid grid-cols-2 gap-x-5 gap-y-4">
                  {addressParts.map((part, index) => (
                    <div key={`${part.label}-${index}`} className="min-w-0">
                      <p className="text-[9px] font-bold uppercase tracking-[0.13em] text-[#A2ADB8]">
                        {part.label}
                      </p>
                      <p className="mt-1.5 break-words text-[13px] font-bold leading-5 text-[#405268]">
                        {part.value}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-4 rounded-[17px] bg-[#F7F9F8] p-4 text-[12px] leading-5 text-[#82909F]">
                  Adresse non renseignée par le vendeur.
                </p>
              )}
            </div>

            {/* CONTACT DESKTOP */}
            <div className="hidden rounded-[28px] bg-white p-5 shadow-[0_7px_30px_rgba(35,60,50,0.045)] lg:block">
              <p className="mb-4 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#9AA6B2]">
                Intéressé par ce produit ?
              </p>
              <div className="flex gap-3">{contactButtons}</div>
            </div>
          </section>
        </div>

        {/* PRODUITS SIMILAIRES */}
        {(loadingSimilar || similarProducts.length > 0) && (
          <section className="mt-12 sm:mt-16">
            <div className="mb-6">
              <div className="mb-2 flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.17em] text-[#239452]">
                <Sparkles size={13} />
                À découvrir également
              </div>
              <h2 className="text-[22px] font-extrabold tracking-[-0.5px] text-[#293B50] sm:text-[26px]">
                Vous aimerez aussi
              </h2>
              <p className="mt-1.5 text-[12px] text-[#91A0AE] sm:text-[13px]">
                D'autres produits qui pourraient vous intéresser.
              </p>
            </div>

            {loadingSimilar ? (
              <div className="flex items-center justify-center gap-3 rounded-[24px] bg-white py-10 text-[12px] font-medium text-[#82909F]">
                <Loader2 size={18} className="animate-spin text-[#22A45B]" />
                Recherche de produits similaires...
              </div>
            ) : (
              <div className="-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-5 sm:gap-4">
                {similarProducts.map((item) => (
                  <SimilarProductCard key={String(item.id)} item={item} />
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {/* BARRE DE CONTACT MOBILE */}
      <div className="fixed inset-x-0 bottom-0 z-30 bg-white/95 px-4 pt-3 pb-[max(0.9rem,env(safe-area-inset-bottom))] shadow-[0_-8px_30px_rgba(35,55,45,0.07)] backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex max-w-xl gap-3">
          {contactButtons}
        </div>
      </div>

      {/* MODAL IMAGE ET ZOOM */}
      {imageModalVisible && productImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#101B29]/95 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Agrandissement de l'image du produit"
        >
          <button
            type="button"
            aria-label="Fermer"
            onClick={closeImageZoom}
            className="absolute right-4 top-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 active:scale-95"
          >
            <X size={21} />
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
              className="max-h-[85vh] max-w-[95vw] object-contain transition-transform duration-75"
            />
          </div>

          <div className="absolute bottom-7 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full bg-white/10 p-1.5 text-white backdrop-blur-xl">
            <button
              type="button"
              aria-label="Réduire"
              onClick={() => applyScale(currentScale.current - 0.5)}
              className="flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-white/15"
            >
              <ZoomOut size={18} />
            </button>

            <span className="min-w-[3.5rem] text-center text-[11px] font-bold">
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

      {/* NOTIFICATION */}
      {toast && (
        <div
          role="status"
          className="fixed left-1/2 top-20 z-[60] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2"
        >
          <div className="flex items-start gap-3 rounded-[20px] bg-white px-4 py-4 text-[#304257] shadow-[0_12px_40px_rgba(20,40,30,0.14)]">
            {toast.type === "success" ? (
              <CheckCircle2
                size={20}
                className="mt-0.5 shrink-0 text-[#22A45B]"
              />
            ) : (
              <X
                size={20}
                className="mt-0.5 shrink-0 text-[#E34E62]"
              />
            )}

            <div>
              <p className="text-[13px] font-extrabold">{toast.title}</p>
              <p className="mt-1 text-[12px] leading-relaxed text-[#82909F]">
                {toast.message}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
