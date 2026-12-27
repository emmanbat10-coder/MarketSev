"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Heart,
  Loader2,
  MapPin,
  Package,
  Phone,
  Search,
  Share2,
  ShieldCheck,
  Store,
  X,
} from "lucide-react";

import { supabase } from "@/lib/supabase";

// Ne pas modifier ces clés : elles sont déjà utilisées par l'application.
const FAVORITES_KEY = "marketsev_favorites";
const FAVORITE_DEVICE_KEY = "marchiva_favorite_device_id";
const WHATSAPP_ICON = "/assets/image/whatsapp-logo-icon-isolated-on-transparent-background-free-png.png";

/* ---------------------------------- Types --------------------------------- */

type StoreData = {
  id: number | string;
  nom_boutique?: string | null;
  description?: string | null;
  image?: string | null;
  ville?: string | null;
  commune?: string | null;
  quartier?: string | null;
  avenue?: string | null;
  meuble?: string | null;
  numero_magasin?: string | null;
  horaires?: string | null;
  whatsapp?: string | null;
  taux_change?: number | string | null;
};

type Product = {
  id: number | string;
  nom?: string | null;
  image1?: string | null;
  prix?: number | string | null;
  prix_cdf?: number | string | null;
  monnaie?: string | null;
  prix_monnaie?: string | null;
  currency?: string | null;
};

type FavoriteItem = {
  id: string;
  type: "product" | "store";
  nom: string;
  image?: string | null;
  prix?: number | null;
  prix_cdf?: number | null;
  monnaie?: string | null;
  store_id?: string | number | null;
  ville?: string | null;
  commune?: string | null;
  quartier?: string | null;
  avenue?: string | null;
  meuble?: string | null;
  numero_magasin?: string | null;
};

type FavoriteStatus = { is_favorite: boolean; favorite_count: number | string };
type Toast = { title: string; message: string; type: "success" | "error" };

/* --------------------------------- Favoris -------------------------------- */

async function getFavoriteDeviceId(): Promise<string> {
  try {
    const { data, error } = await supabase.auth.getSession();
    if (!error && data.session?.user?.id) return `user-${data.session.user.id}`;
  } catch (error) {
    console.log("Session indisponible pour les favoris :", error);
  }

  const savedId = localStorage.getItem(FAVORITE_DEVICE_KEY);
  if (savedId?.trim()) return savedId;

  const random = () => Math.random().toString(36).slice(2);
  const newId = `device-${Date.now().toString(36)}-${random()}-${random()}`;
  localStorage.setItem(FAVORITE_DEVICE_KEY, newId);
  return newId;
}

function getRpcRow(data: unknown): FavoriteStatus | null {
  if (Array.isArray(data)) return (data[0] as FavoriteStatus) ?? null;
  return (data as FavoriteStatus) ?? null;
}

function readLocalFavorites(): FavoriteItem[] {
  const raw = localStorage.getItem(FAVORITES_KEY);
  return raw ? JSON.parse(raw) : [];
}

function writeLocalFavorites(items: FavoriteItem[]) {
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(items));
}

function toFavorite(store: StoreData): FavoriteItem {
  return {
    id: String(store.id),
    type: "store",
    nom: store.nom_boutique || "Boutique",
    image: store.image || null,
    ville: store.ville || null,
    commune: store.commune || null,
    quartier: store.quartier || null,
    avenue: store.avenue || null,
    meuble: store.meuble || null,
    numero_magasin: store.numero_magasin || null,
  };
}

/* --------------------------------- Helpers -------------------------------- */

const formatter = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });

function toNumber(value: unknown) {
  const number = Number(String(value ?? "").replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(number) && number > 0 ? number : 0;
}

// Le taux (francs pour 1 $) est celui fixé par la boutique
function getPrice(product: Product, rate: number) {
  const prix = toNumber(product.prix);
  const prixCdf = toNumber(product.prix_cdf);
  const currency = String(product.monnaie ?? product.prix_monnaie ?? product.currency ?? "USD").toUpperCase();
  const fc = (value: number) => `${formatter.format(Math.round(value))} FC`;
  const usd = (value: number) => `${formatter.format(value)} $`;

  const cdfAmount = currency.includes("CDF") ? prixCdf || prix : prix ? 0 : prixCdf;
  if (cdfAmount) return { main: fc(cdfAmount), secondary: rate ? `≈ ${usd(cdfAmount / rate)}` : "" };

  if (prix) {
    const converted = rate ? prix * rate : prixCdf;
    return converted
      ? { main: fc(converted), secondary: `≈ ${usd(prix)}` }
      : { main: usd(prix), secondary: "" };
  }
  return null;
}

function getProductImage(value?: string | null) {
  const raw = String(value || "").trim();
  if (!raw || /^(https?:|data:|blob:)/i.test(raw) || raw.startsWith("/")) return raw;
  const path = raw.replace(/^products\//i, "");
  return supabase.storage.from("products").getPublicUrl(path).data.publicUrl;
}

function buildAddress(store: StoreData) {
  return [store.commune, store.quartier, store.avenue, store.meuble, store.numero_magasin]
    .map((item) => String(item ?? "").trim())
    .filter(Boolean)
    .join(" • ");
}

function downloadFile(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ------------------------------- Composants ------------------------------- */

const ProductCard = memo(function ProductCard({ product, rate }: { product: Product; rate: number }) {
  const [failed, setFailed] = useState(false);
  const image = getProductImage(product.image1);
  const price = getPrice(product, rate);
  const name = product.nom || "Produit";

  return (
    <Link
      href={`/product/${product.id}`}
      className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white transition hover:-translate-y-1 hover:border-emerald-500 hover:shadow-xl hover:shadow-emerald-900/10"
    >
      <div className="aspect-square overflow-hidden border-b border-neutral-100">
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
          <div className="flex h-full flex-col items-center justify-center gap-2 bg-emerald-50 text-emerald-700">
            <Package size={32} strokeWidth={1.5} />
            <span className="text-xs">Sans image</span>
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col p-3">
        <h3 className="line-clamp-2 min-h-10 text-[15px] font-extrabold leading-5">{name}</h3>
        <div className="mt-auto pt-2">
          <p className={`font-extrabold text-emerald-700 ${price ? "text-lg" : "text-sm"}`}>
            {price ? price.main : "Prix sur demande"}
          </p>
          <p className="min-h-4 text-xs font-semibold text-neutral-500">{price?.secondary}</p>
        </div>
        <span className="mt-2 rounded-lg bg-emerald-50 py-2 text-center text-xs font-bold text-emerald-800 group-hover:bg-emerald-600 group-hover:text-white">
          Voir le produit
        </span>
      </div>
    </Link>
  );
});

function InfoRow({ Icon, label, value }: { Icon: typeof MapPin; label: string; value: string }) {
  return (
    <div className="flex gap-3">
      <span className="flex h-10 w-12 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
        <Icon size={19} />
      </span>
      <div className="min-w-0">
        <p className="text-xs text-neutral-500">{label}</p>
        <p className="whitespace-pre-line text-sm font-semibold">{value}</p>
      </div>
    </div>
  );
}

/* ---------------------------------- Page ---------------------------------- */

export default function PublicStorePage() {
  const router = useRouter();
  const params = useParams();
  const id = Array.isArray(params?.id) ? params.id[0] : (params?.id as string | undefined);

  const [loading, setLoading] = useState(true);
  const [store, setStore] = useState<StoreData | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [query, setQuery] = useState("");
  const [favorite, setFavorite] = useState(false);
  const [favoriteLoading, setFavoriteLoading] = useState(false);
  const [favoriteCount, setFavoriteCount] = useState(0);
  const [toast, setToast] = useState<Toast | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((title: string, message: string, type: Toast["type"] = "success") => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ title, message, type });
    toastTimer.current = setTimeout(() => setToast(null), 3600);
  }, []);

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  const loadStore = useCallback(async () => {
    if (!id) {
      setStore(null);
      setProducts([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      const { data: storeData, error: storeError } = await supabase
        .from("stores")
        .select("*")
        .eq("id", Number(id))
        .maybeSingle();

      if (storeError || !storeData) {
        if (storeError) console.log("Erreur chargement boutique :", storeError);
        setStore(null);
        setProducts([]);
        return;
      }

      setStore(storeData);

      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("store_id", storeData.id)
        .eq("status", "active")
        .eq("disponible", true)
        .order("created_at", { ascending: false });

      if (error) console.log("Erreur chargement produits :", error);
      setProducts(data || []);
    } catch (error) {
      console.log("Erreur générale boutique :", error);
      setStore(null);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadStore();
  }, [loadStore]);

  // Synchronisation des favoris avec Supabase
  useEffect(() => {
    if (!store?.id) return;

    let cancelled = false;
    const storeId = String(store.id);
    const numericStoreId = Number(store.id);

    if (!Number.isSafeInteger(numericStoreId)) {
      console.log("Identifiant de boutique invalide :", store.id);
      return;
    }

    const isLocal = (item: FavoriteItem) => item.type === "store" && String(item.id) === storeId;

    const readRemote = async () => {
      const { data, error } = await supabase.rpc("get_store_favorite_status", {
        p_store_id: numericStoreId,
        p_device_id: await getFavoriteDeviceId(),
      });
      if (error) throw error;
      return getRpcRow(data);
    };

    const synchronize = async () => {
      try {
        const localFavorites = readLocalFavorites();
        const localExists = localFavorites.some(isLocal);
        let status = await readRemote();

        if (localExists && !status?.is_favorite) {
          const { data, error } = await supabase.rpc("set_store_favorite", {
            p_store_id: numericStoreId,
            p_device_id: await getFavoriteDeviceId(),
            p_is_favorite: true,
          });
          if (error) throw error;
          status = getRpcRow(data);
        }

        const serverFavorite = Boolean(status?.is_favorite);
        if (serverFavorite && !localExists) writeLocalFavorites([toFavorite(store), ...localFavorites]);

        if (cancelled) return;
        setFavorite(serverFavorite);
        setFavoriteCount(Number(status?.favorite_count ?? 0));
      } catch (error) {
        console.log("Erreur chargement des favoris globaux :", error);
        try {
          if (!cancelled) setFavorite(readLocalFavorites().some(isLocal));
        } catch (localError) {
          console.log("Erreur lecture des favoris locaux :", localError);
        }
      }
    };

    const refresh = async () => {
      // Aucune requête quand la page est en arrière-plan (économie de data)
      if (document.hidden) return;
      try {
        const status = await readRemote();
        if (!cancelled && status) {
          setFavorite(Boolean(status.is_favorite));
          setFavoriteCount(Number(status.favorite_count ?? 0));
        }
      } catch (error) {
        console.log("Erreur actualisation du compteur global :", error);
      }
    };

    void synchronize();
    const interval = setInterval(() => void refresh(), 5000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store?.id]);

  async function toggleFavorite() {
    if (!store || favoriteLoading) return;

    const numericStoreId = Number(store.id);
    if (!Number.isSafeInteger(numericStoreId)) {
      showToast("Erreur", "L'identifiant de cette boutique est invalide.", "error");
      return;
    }

    try {
      setFavoriteLoading(true);

      const { data, error } = await supabase.rpc("set_store_favorite", {
        p_store_id: numericStoreId,
        p_device_id: await getFavoriteDeviceId(),
        p_is_favorite: !favorite,
      });
      if (error) throw error;

      const status = getRpcRow(data);
      if (!status) throw new Error("Supabase n'a renvoyé aucun résultat pour le favori.");

      const remoteFavorite = Boolean(status.is_favorite);

      try {
        const others = readLocalFavorites().filter(
          (item) => !(item.type === "store" && String(item.id) === String(store.id))
        );
        writeLocalFavorites(remoteFavorite ? [toFavorite(store), ...others] : others);
      } catch (localError) {
        console.log("Favori serveur enregistré, liste locale non actualisée :", localError);
      }

      setFavorite(remoteFavorite);
      setFavoriteCount(Number(status.favorite_count ?? 0));

      if (remoteFavorite) showToast("Boutique ajoutée", "La boutique a été ajoutée à vos favoris.");
      else showToast("Favoris", "Boutique retirée de vos favoris.");
    } catch (error) {
      console.log("Erreur modification des favoris globaux :", error);
      showToast("Erreur", "Impossible de modifier le compteur partagé. Vérifiez la connexion puis réessayez.", "error");
    } finally {
      setFavoriteLoading(false);
    }
  }

  function openWhatsApp() {
    if (!store?.whatsapp) {
      showToast("Information", "WhatsApp n'est pas renseigné pour cette boutique.", "error");
      return;
    }
    const phone = String(store.whatsapp).replace(/\D/g, "");
    if (!phone) {
      showToast("Information", "Le numéro WhatsApp n'est pas valide.", "error");
      return;
    }
    window.open(`https://wa.me/${phone}`, "_blank", "noopener,noreferrer");
  }

  function callStore() {
    if (!store?.whatsapp) {
      showToast("Information", "Le numéro de téléphone n'est pas renseigné.", "error");
      return;
    }
    window.location.href = `tel:${String(store.whatsapp).replace(/[^\d+]/g, "")}`;
  }

  const imageUrl = store?.image
    ? `${store.image}${store.image.includes("?") ? "&" : "?"}v=${store.id}`
    : "";

  async function shareStore() {
    if (!store) return;

    try {
      const storeName = store.nom_boutique || "Boutique Marchiva";
      const address = buildAddress(store);
      const message =
        `${storeName}\n\n` +
        (store.description?.trim() ? `${store.description.trim()}\n\n` : "") +
        `Ville : ${store.ville || "RDC"}\n` +
        (address ? `Adresse : ${address}\n` : "") +
        `WhatsApp : ${store.whatsapp || "Non renseigné"}\n\n` +
        `Découvrez cette boutique sur Marchiva :\nhttps://marchivapp.com/store/${store.id}`;

      let file: File | null = null;

      // Si la photo est inaccessible, on partage quand même le texte
      if (imageUrl) {
        try {
          const response = await fetch(imageUrl);
          const blob = response.ok ? await response.blob() : null;
          if (blob?.size) {
            const mime = blob.type || "image/jpeg";
            const extension = mime.includes("png") ? "png" : "jpg";
            file = new File([blob], `marchiva-boutique-${store.id}.${extension}`, { type: mime });
          }
        } catch (imageError) {
          console.log("Photo non jointe :", imageError);
        }
      }

      if (navigator.share) {
        if (file && navigator.canShare?.({ files: [file] })) {
          await navigator.share({ title: storeName, text: message, files: [file] });
          return;
        }
        await navigator.share({ title: storeName, text: message });
        if (file) downloadFile(file);
        return;
      }

      if (file) downloadFile(file);
      await navigator.clipboard.writeText(message);
      showToast("Partage", file ? "Photo téléchargée et informations copiées." : "Informations copiées.");
    } catch (error) {
      if ((error as Error)?.name === "AbortError") return;
      console.error("Erreur partage boutique :", error);
      showToast("Partage", "Impossible de partager cette boutique.", "error");
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl animate-pulse p-4" aria-label="Chargement de la boutique" aria-busy="true">
        <div className="h-44 rounded-3xl bg-emerald-100" />
        <div className="mx-4 -mt-12 h-40 rounded-3xl border border-neutral-200 bg-white" />
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          {[1, 2, 3, 4].map((item) => <div key={item} className="aspect-[3/4] rounded-2xl bg-neutral-100" />)}
        </div>
      </div>
    );
  }

  if (!store) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-white px-7 text-center">
        <Store size={48} strokeWidth={1.5} className="text-emerald-700" />
        <h1 className="mt-5 text-xl font-extrabold text-neutral-900">Boutique introuvable</h1>
        <p className="mt-2 max-w-xs text-sm text-neutral-600">
          Cette boutique n'est pas disponible ou ne peut pas être affichée.
        </p>
        <button type="button" onClick={() => router.back()} className="mt-6 flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white">
          <ArrowLeft size={18} /> Retour
        </button>
      </div>
    );
  }

  const name = store.nom_boutique || "Boutique";
  const rate = toNumber(store.taux_change);
  const search = query.trim().toLowerCase();
  const visibleProducts = search
    ? products.filter((product) => (product.nom || "").toLowerCase().includes(search))
    : products;

  const iconButton =
    "flex h-11 w-11 items-center justify-center rounded-xl bg-white text-emerald-800 shadow-md transition active:scale-95";

  return (
    <div className="min-h-screen bg-[#f6fbf8] text-neutral-900 [color-scheme:only_light]">
      <div className="mx-auto max-w-6xl px-4 pb-12">
        {/* Couverture */}
        <div className="flex h-44 items-start justify-between rounded-b-3xl bg-emerald-600 p-4 sm:h-52">
          <button type="button" aria-label="Retour" onClick={() => router.back()} className={iconButton}>
            <ArrowLeft size={20} />
          </button>
          <span className="pt-2.5 text-lg font-extrabold text-white">Marchiva</span>
          <button type="button" aria-label="Partager la boutique" onClick={shareStore} className={iconButton}>
            <Share2 size={19} />
          </button>
        </div>

        {/* Carte d'identité */}
        <header className="relative mx-2 -mt-20 rounded-3xl border border-neutral-200 bg-white p-5 shadow-xl shadow-emerald-900/10 sm:mx-6 sm:p-7">
          <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
            <div className="flex h-28 w-36 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-neutral-200 bg-emerald-50">
              {imageUrl ? (
                <img src={imageUrl} alt={name} className="h-full w-full bg-white object-cover" />
              ) : (
                <Store size={44} strokeWidth={1.5} className="text-emerald-700" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{name}</h1>
              <p className="mt-2 flex items-center justify-center gap-1.5 text-sm text-neutral-600 sm:justify-start">
                <MapPin size={15} className="shrink-0 text-emerald-700" />
                {store.ville || "République démocratique du Congo"}
              </p>
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800">
                <ShieldCheck size={14} /> Boutique sur Marchiva
              </p>
            </div>
            <div className="flex gap-3">
              {[
                { value: products.length, label: "Produits" },
                { value: favoriteCount, label: "Favoris" },
              ].map((stat) => (
                <div key={stat.label} className="w-24 rounded-xl bg-emerald-50 py-3 text-center">
                  <p className="text-2xl font-extrabold tabular-nums text-emerald-800">{stat.value}</p>
                  <p className="text-xs text-neutral-600">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <button type="button" onClick={openWhatsApp} className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-sm font-bold text-white hover:bg-emerald-700">
              <span className="rounded-md bg-white p-0.5">
                <img src={WHATSAPP_ICON} alt="" className="h-6 w-6 object-contain" />
              </span>
              WhatsApp
            </button>
            <button type="button" onClick={callStore} className="flex items-center justify-center gap-2 rounded-xl border-2 border-emerald-600 py-3 text-sm font-bold text-emerald-800 hover:bg-emerald-50">
              <Phone size={18} /> Appeler
            </button>
            <button
              type="button"
              onClick={toggleFavorite}
              disabled={favoriteLoading}
              aria-pressed={favorite}
              className={`flex items-center justify-center gap-2 rounded-xl border py-3 text-sm font-bold transition active:scale-95 ${
                favorite ? "border-emerald-600 bg-emerald-50 text-emerald-800" : "border-neutral-200 hover:border-emerald-500"
              }`}
            >
              {favoriteLoading ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Heart size={18} fill={favorite ? "currentColor" : "none"} />
              )}
              {favorite ? "En favori" : "Favori"}
            </button>
            <button type="button" onClick={shareStore} className="flex items-center justify-center gap-2 rounded-xl border border-neutral-200 py-3 text-sm font-bold hover:border-emerald-500">
              <Share2 size={18} /> Partager
            </button>
          </div>
        </header>

        <div className="mt-8 grid gap-8 lg:grid-cols-[300px_1fr] lg:items-start">
          {/* Informations */}
          <aside className="space-y-5 rounded-2xl border border-neutral-200 bg-white p-5 lg:sticky lg:top-4">
            <div>
              <h2 className="font-extrabold">À propos</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-6 text-neutral-600">
                {store.description?.trim() ||
                  "Cette boutique propose des produits sur Marchiva. Contactez le commerçant pour obtenir plus d'informations."}
              </p>
            </div>
            <InfoRow Icon={MapPin} label="Adresse" value={buildAddress(store) || "Adresse non renseignée"} />
            <InfoRow Icon={Clock3} label="Horaires d'ouverture" value={store.horaires?.trim() || "Horaires non renseignés"} />
            {rate > 0 && (
              <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-800">
                Taux de la boutique : 1 $ = {formatter.format(rate)} FC
              </p>
            )}
          </aside>

          {/* Catalogue */}
          <main className="min-w-0">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="border-l-4 border-emerald-600 pl-3 text-2xl font-extrabold">Nos produits</h2>
              {products.length > 0 && (
                <label className="flex items-center gap-2 rounded-xl border-2 border-emerald-600/20 bg-white px-3 focus-within:border-emerald-600">
                  <Search size={17} className="text-emerald-700" />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Chercher dans la boutique"
                    aria-label="Chercher dans la boutique"
                    className="w-full bg-transparent py-2.5 text-base outline-none sm:text-sm"
                  />
                </label>
              )}
            </div>

            {visibleProducts.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
                {visibleProducts.map((product) => (
                  <ProductCard key={product.id} product={product} rate={rate} />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-emerald-300 bg-white px-6 py-10 text-center">
                <Package size={38} className="mx-auto text-emerald-700" />
                <p className="mt-3 font-bold">
                  {products.length ? "Aucun produit ne correspond" : "Aucun produit disponible"}
                </p>
                <button type="button" onClick={openWhatsApp} className="mt-4 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white">
                  Contacter la boutique
                </button>
              </div>
            )}
          </main>
        </div>
      </div>

      {toast && (
        <div role="status" className="fixed left-1/2 top-4 z-50 flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 gap-3 rounded-2xl border border-neutral-200 bg-white p-4 shadow-xl">
          {toast.type === "success" ? (
            <CheckCircle2 size={20} className="shrink-0 text-emerald-600" />
          ) : (
            <X size={20} className="shrink-0 text-red-600" />
          )}
          <div>
            <p className="text-sm font-extrabold">{toast.title}</p>
            <p className="text-xs text-neutral-600">{toast.message}</p>
          </div>
        </div>
      )}
    </div>
  );
}