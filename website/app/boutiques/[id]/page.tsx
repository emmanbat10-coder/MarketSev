"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  MapPin,
  MessageCircle,
  Phone,
  Heart,
  Share2,
  Package,
  Clock3,
  Store,
  ChevronRight,
  ArrowLeft,
  ShieldCheck,
  Loader2,
  CheckCircle2,
  X,
} from "lucide-react";

import { supabase } from '@/lib/supabase';

// Ne pas modifier ces clés : elles sont déjà utilisées par l'application.
const FAVORITES_KEY = "marketsev_favorites";
const FAVORITE_DEVICE_KEY = "marchiva_favorite_device_id";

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

type FavoriteStatus = {
  is_favorite: boolean;
  favorite_count: number | string;
};

// ======================================================
// IDENTITÉ STABLE DU CLIENT POUR LES FAVORIS
// ======================================================

async function getFavoriteDeviceId(): Promise<string> {
  try {
    const { data, error } = await supabase.auth.getSession();

    if (!error && data.session?.user?.id) {
      return `user-${data.session.user.id}`;
    }
  } catch (error) {
    console.log("Session indisponible pour les favoris :", error);
  }

  const savedId = localStorage.getItem(FAVORITE_DEVICE_KEY);

  if (savedId && savedId.trim()) {
    return savedId;
  }

  const newId =
    `device-${Date.now().toString(36)}-` +
    `${Math.random().toString(36).slice(2)}-` +
    Math.random().toString(36).slice(2);

  localStorage.setItem(FAVORITE_DEVICE_KEY, newId);

  return newId;
}

function getRpcRow(data: any): FavoriteStatus | null {
  if (Array.isArray(data)) {
    return data.length > 0 ? data[0] : null;
  }

  return data ?? null;
}

// ======================================================
// FORMATAGE DES PRIX
// ======================================================

function hasPriceValue(value: unknown): boolean {
  return value !== null && value !== undefined && String(value).trim() !== "";
}

function formatMoney(value: unknown): string {
  if (!hasPriceValue(value)) {
    return "";
  }

  const raw = String(value).trim();

  const normalized = Number(raw.replace(/\s/g, "").replace(",", "."));

  if (!Number.isFinite(normalized)) {
    return raw;
  }

  return normalized.toLocaleString("fr-FR", {
    maximumFractionDigits: 2,
  });
}

// ======================================================
// PAGE BOUTIQUE
// ======================================================

export default function PublicStorePage() {
  const router = useRouter();
  const params = useParams();

  const id = Array.isArray(params?.id)
    ? params.id[0]
    : (params?.id as string | undefined);

  const [loading, setLoading] = useState(true);
  const [store, setStore] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);

  const [favorite, setFavorite] = useState(false);
  const [favoriteLoading, setFavoriteLoading] = useState(false);
  const [favoriteCount, setFavoriteCount] = useState(0);

  // ====================================================
  // MESSAGE TEMPORAIRE (remplace Alert.alert)
  // ====================================================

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
      toastTimer.current = setTimeout(() => setToast(null), 3600);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  // ====================================================
  // ANIMATION DU CŒUR
  // ====================================================

  const [favoriteScale, setFavoriteScale] = useState(1);

  const animateFavorite = useCallback(() => {
    setFavoriteScale(0.86);
    setTimeout(() => setFavoriteScale(1.15), 90);
    setTimeout(() => setFavoriteScale(1), 260);
  }, []);

  // ====================================================
  // CHARGEMENT DE LA BOUTIQUE
  // ====================================================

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
      console.log("MARCHIVA DIAGNOSTIC BOUTIQUE", { id, numericId: Number(id), storeData, storeError });

      if (storeError || !storeData) {
        if (storeError) {
          console.log("Erreur chargement boutique :", storeError);
        }

        setStore(null);
        setProducts([]);
        return;
      }

      setStore(storeData);

      const { data: productsData, error: productsError } = await supabase
        .from("products")
        .select("*")
        .eq("store_id", storeData.id)
        .eq("status", "active")
        .eq("disponible", true)
        .order("created_at", {
          ascending: false,
        });

      if (productsError) {
        console.log("Erreur chargement produits :", productsError);
        setProducts([]);
      } else {
        setProducts(productsData || []);
      }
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

  // ====================================================
  // SYNCHRONISATION DES FAVORIS AVEC SUPABASE
  // ====================================================

  useEffect(() => {
    if (!store?.id) {
      return;
    }

    let cancelled = false;

    const storeId = String(store.id);
    const numericStoreId = Number(store.id);

    if (!Number.isSafeInteger(numericStoreId)) {
      console.log("Identifiant de boutique invalide :", store.id);
      return;
    }

    const readRemoteFavorite = async () => {
      const deviceId = await getFavoriteDeviceId();

      const { data, error } = await supabase.rpc("get_store_favorite_status", {
        p_store_id: numericStoreId,
        p_device_id: deviceId,
      });

      if (error) {
        throw error;
      }

      return getRpcRow(data);
    };

    const loadAndSynchronize = async () => {
      try {
        const raw = localStorage.getItem(FAVORITES_KEY);

        const localFavorites: FavoriteItem[] = raw ? JSON.parse(raw) : [];

        const localExists = localFavorites.some(
          (item) => item.type === "store" && String(item.id) === storeId
        );

        let status = await readRemoteFavorite();

        let serverFavorite = Boolean(status?.is_favorite);

        if (localExists && !serverFavorite) {
          const deviceId = await getFavoriteDeviceId();

          const { data: syncData, error: syncError } = await supabase.rpc(
            "set_store_favorite",
            {
              p_store_id: numericStoreId,
              p_device_id: deviceId,
              p_is_favorite: true,
            }
          );

          if (syncError) {
            throw syncError;
          }

          status = getRpcRow(syncData);
          serverFavorite = Boolean(status?.is_favorite);
        }

        if (serverFavorite && !localExists) {
          const restoredFavorite: FavoriteItem = {
            id: storeId,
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

          localStorage.setItem(
            FAVORITES_KEY,
            JSON.stringify([restoredFavorite, ...localFavorites])
          );
        }

        if (cancelled) {
          return;
        }

        setFavorite(serverFavorite);
        setFavoriteCount(Number(status?.favorite_count ?? 0));
      } catch (error) {
        console.log("Erreur chargement des favoris globaux :", error);

        try {
          const raw = localStorage.getItem(FAVORITES_KEY);

          const localFavorites: FavoriteItem[] = raw ? JSON.parse(raw) : [];

          const localExists = localFavorites.some(
            (item) => item.type === "store" && String(item.id) === storeId
          );

          if (!cancelled) {
            setFavorite(localExists);
          }
        } catch (localError) {
          console.log("Erreur lecture des favoris locaux :", localError);
        }
      }
    };

    const refreshFavoriteCount = async () => {
      try {
        const status = await readRemoteFavorite();

        if (!cancelled && status) {
          setFavorite(Boolean(status.is_favorite));
          setFavoriteCount(Number(status.favorite_count ?? 0));
        }
      } catch (error) {
        console.log("Erreur actualisation du compteur global :", error);
      }
    };

    void loadAndSynchronize();

    const interval = setInterval(() => {
      void refreshFavoriteCount();
    }, 5000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store?.id]);

  // ====================================================
  // CONTACT WHATSAPP
  // ====================================================

  function openWhatsApp() {
    if (!store?.whatsapp) {
      showToast(
        "Information",
        "WhatsApp n'est pas renseigné pour cette boutique.",
        "error"
      );
      return;
    }

    const phone = String(store.whatsapp).replace(/\D/g, "");

    if (!phone) {
      showToast("Information", "Le numéro WhatsApp n'est pas valide.", "error");
      return;
    }

    try {
      window.open(`https://wa.me/${phone}`, "_blank", "noopener,noreferrer");
    } catch {
      showToast(
        "Erreur",
        "Impossible d'ouvrir WhatsApp sur cet appareil.",
        "error"
      );
    }
  }

  // ====================================================
  // APPEL TÉLÉPHONIQUE
  // ====================================================

  function callStore() {
    if (!store?.whatsapp) {
      showToast(
        "Information",
        "Le numéro de téléphone n'est pas renseigné.",
        "error"
      );
      return;
    }

    const phone = String(store.whatsapp).replace(/[^\d+]/g, "");

    try {
      window.location.href = `tel:${phone}`;
    } catch {
      showToast(
        "Erreur",
        "Impossible d'ouvrir l'application téléphone.",
        "error"
      );
    }
  }

  // ====================================================
  // ADRESSE
  // ====================================================

  function buildAddress() {
    return [
      store?.commune,
      store?.quartier,
      store?.avenue,
      store?.meuble,
      store?.numero_magasin,
    ]
      .filter((item) => item && String(item).trim())
      .map((item) => String(item).trim())
      .join(" • ");
  }

  // ====================================================
  // PARTAGE
  // ====================================================

  async function shareStore() {
  if (!store) return;

  try {
    const storeName = store.nom_boutique || "Boutique Marchiva";
    const storeUrl = `https://marchivapp.com/store/${store.id}`;
    const address = buildAddress();

    const message =
      `${storeName}\n\n` +
      `${store.description?.trim() ? store.description.trim() + "\n\n" : ""}` +
      `Ville : ${store.ville || "RDC"}\n` +
      `${address ? `Adresse : ${address}\n` : ""}` +
      `WhatsApp : ${store.whatsapp || "Non renseignÃ©"}\n\n` +
      `DÃ©couvrez cette boutique sur Marchiva :\n${storeUrl}`;

    let file: File | null = null;

    if (imageUrl) {
      const response = await fetch(imageUrl);
      if (!response.ok) throw new Error("Image inaccessible");

      const blob = await response.blob();
      if (!blob.size) throw new Error("Image vide");

      const mime = blob.type || "image/jpeg";
      const extension = mime.includes("png") ? "png" : "jpg";

      file = new File(
        [blob],
        `marchiva-boutique-${store.id}.${extension}`,
        { type: mime }
      );
    }

    if (navigator.share) {
      if (file && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: storeName,
          text: message,
          files: [file]
        });
        return;
      }

      await navigator.share({
        title: storeName,
        text: message
      });

      if (file) {
        const objectUrl = URL.createObjectURL(file);
        const link = document.createElement("a");
        link.href = objectUrl;
        link.download = file.name;
        link.click();
        URL.revokeObjectURL(objectUrl);
      }
      return;
    }

    if (file) {
      const objectUrl = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = file.name;
      link.click();
      URL.revokeObjectURL(objectUrl);
    }

    await navigator.clipboard.writeText(message);
    showToast("Partage", "Photo tÃ©lÃ©chargÃ©e et informations copiÃ©es.");
  } catch (error: any) {
    if (error?.name === "AbortError") return;
    console.error("Erreur partage boutique :", error);
    showToast("Partage", "Impossible de partager cette boutique.", "error");
  }
}

  // ====================================================
  // AJOUTER OU RETIRER UN FAVORI
  // ====================================================

  async function toggleFavorite() {
    if (!store || favoriteLoading) {
      return;
    }

    const numericStoreId = Number(store.id);

    if (!Number.isSafeInteger(numericStoreId)) {
      showToast("Erreur", "L'identifiant de cette boutique est invalide.", "error");
      return;
    }

    animateFavorite();

    try {
      setFavoriteLoading(true);

      const deviceId = await getFavoriteDeviceId();
      const nextFavorite = !favorite;

      const { data, error } = await supabase.rpc("set_store_favorite", {
        p_store_id: numericStoreId,
        p_device_id: deviceId,
        p_is_favorite: nextFavorite,
      });

      if (error) {
        throw error;
      }

      const status = getRpcRow(data);

      if (!status) {
        throw new Error("Supabase n'a renvoyé aucun résultat pour le favori.");
      }

      const remoteFavorite = Boolean(status.is_favorite);
      const remoteCount = Number(status.favorite_count ?? 0);

      try {
        const raw = localStorage.getItem(FAVORITES_KEY);

        const localFavorites: FavoriteItem[] = raw ? JSON.parse(raw) : [];

        const otherFavorites = localFavorites.filter(
          (item) =>
            !(item.type === "store" && String(item.id) === String(store.id))
        );

        if (remoteFavorite) {
          const newFavorite: FavoriteItem = {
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

          localStorage.setItem(
            FAVORITES_KEY,
            JSON.stringify([newFavorite, ...otherFavorites])
          );
        } else {
          localStorage.setItem(FAVORITES_KEY, JSON.stringify(otherFavorites));
        }
      } catch (localError) {
        console.log(
          "Favori serveur enregistré, liste locale non actualisée :",
          localError
        );
      }

      setFavorite(remoteFavorite);
      setFavoriteCount(remoteCount);

      if (remoteFavorite) {
        let notificationsEnabled = false;

        try {
          notificationsEnabled = false;
        } catch (notificationError) {
          console.log("Erreur activation suivi boutique :", notificationError);
        }

        showToast(
          "Boutique ajoutée ❤️",
          notificationsEnabled
            ? `${
                store.nom_boutique || "Cette boutique"
              } est maintenant dans vos favoris. Vous pourrez recevoir les notifications disponibles.`
            : "La boutique a été ajoutée à vos favoris."
        );
      } else {
        showToast("Favoris", "Boutique retirée de vos favoris.");
      }
    } catch (error) {
      console.log("Erreur modification des favoris globaux :", error);

      showToast(
        "Erreur",
        "Impossible de modifier le compteur partagé. Vérifiez la connexion puis réessayez.",
        "error"
      );
    } finally {
      setFavoriteLoading(false);
    }
  }

  // ====================================================
  // ÉCRAN DE CHARGEMENT
  // ====================================================

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-6 dark:bg-slate-950">
        <div className="mb-5 flex h-[76px] w-[76px] items-center justify-center rounded-3xl bg-[#E8F5EC] dark:bg-slate-800">
          <Store size={34} strokeWidth={1.8} className="text-emerald-700" />
        </div>

        <Loader2 size={34} className="animate-spin text-emerald-700" />

        <p className="mt-4 text-xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
          Marchiva
        </p>

        <p className="mt-1.5 text-[13px] text-slate-500 dark:text-slate-400">
          Chargement de la boutique...
        </p>
      </div>
    );
  }

  // ====================================================
  // BOUTIQUE INTROUVABLE
  // ====================================================

  if (!store) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-7 dark:bg-slate-950">
        <div className="flex h-[86px] w-[86px] items-center justify-center rounded-[26px] bg-slate-100 dark:bg-slate-800">
          <Store size={42} strokeWidth={1.6} className="text-slate-400" />
        </div>

        <h1 className="mt-5 text-center text-xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
          Boutique introuvable
        </h1>

        <p className="mt-2 max-w-[290px] text-center text-[13px] leading-5 text-slate-500 dark:text-slate-400">
          Cette boutique n'est pas disponible ou ne peut pas être affichée.
        </p>

        <button
          type="button"
          onClick={() => router.back()}
          className="mt-6 flex items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-emerald-800 active:scale-95"
        >
          <ArrowLeft size={18} />
          Retour
        </button>
      </div>
    );
  }

  const imageUrl = store.image
    ? `${store.image}${store.image.includes("?") ? "&" : "?"}v=${store.id}`
    : "";

  const address = buildAddress();

  // ====================================================
  // INTERFACE PRINCIPALE
  // ====================================================

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* EN-TÊTE */}

      <section className="relative overflow-hidden rounded-b-[32px] bg-[#046843] px-4 pb-6 pt-6">
        <div className="pointer-events-none absolute -right-20 -top-[130px] h-60 w-60 rounded-full bg-white/5" />
        <div className="pointer-events-none absolute -left-[110px] top-[150px] h-[180px] w-[180px] rounded-full bg-green-500/10" />

        <div className="relative mx-auto flex max-w-3xl flex-col items-center">
          <div className="z-[2] mb-3.5 flex h-12 w-full items-center justify-between">
            <button
              type="button"
              aria-label="Retour"
              onClick={() => router.back()}
              className="flex h-[42px] w-[42px] items-center justify-center rounded-[14px] border border-white/15 bg-white/10 text-white transition hover:bg-white/20 active:scale-95"
            >
              <ArrowLeft size={21} />
            </button>

            <div className="flex items-center justify-center gap-[7px]">
              <Store size={16} className="text-green-300" />
              <span className="text-xs font-extrabold tracking-[0.18em] text-white">
                MARCHIVA
              </span>
            </div>

            <button
              type="button"
              aria-label="Partager la boutique"
              onClick={shareStore}
              className="flex h-[42px] w-[42px] items-center justify-center rounded-[14px] border border-white/15 bg-white/10 text-white transition hover:bg-white/20 active:scale-95"
            >
              <Share2 size={19} />
            </button>
          </div>

          {/* LOGO */}

          <div className="relative h-[145px] w-[145px] rounded-[63px] border-[3px] border-white/20 bg-white p-1 shadow-[0_6px_12px_rgba(0,0,0,0.22)]">
            <div className="h-full w-full overflow-hidden rounded-[52px] bg-[#E8F5EC]">
              {imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={imageUrl}
                  alt={store.nom_boutique || "Boutique"}
                  className="h-full w-full rounded-[52px] bg-white object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[#E8F5EC]">
                  <Store size={46} strokeWidth={1.6} className="text-emerald-700" />
                </div>
              )}
            </div>

            <div className="absolute -right-0.5 bottom-1 flex h-7 w-7 items-center justify-center rounded-full border-[3px] border-[#046843] bg-emerald-600">
              <ShieldCheck size={15} strokeWidth={2.5} className="text-white" />
            </div>
          </div>

          {/* NOM DE LA BOUTIQUE */}

          <h1 className="mt-4 line-clamp-2 max-w-[94%] text-center text-2xl font-extrabold leading-[30px] tracking-tight text-white">
            {store.nom_boutique || "Boutique"}
          </h1>

          <div className="mt-2.5 flex items-center rounded-full border border-white/15 bg-white/10 px-3 py-1.5">
            <span className="mr-[7px] h-[7px] w-[7px] rounded-full bg-green-400" />
            <span className="text-[11px] font-bold tracking-wide text-emerald-100">
              Boutique sur Marchiva
            </span>
          </div>

          {/* VILLE */}

          <div className="mt-3.5 flex max-w-[95%] items-center justify-center">
            <MapPin size={16} className="shrink-0 text-[#A7D9BC]" />
            <span className="ml-1.5 truncate text-[13px] font-semibold text-[#CDE7D8]">
              {store.ville || "République démocratique du Congo"}
            </span>
          </div>

          {/* INFORMATIONS DE LA BOUTIQUE */}

          <div className="mt-[22px] w-full rounded-[20px] bg-white p-[18px] shadow-[0_6px_14px_rgba(0,0,0,0.12)] dark:border dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
            <div className="mb-4 flex items-center">
              <div className="flex h-[42px] w-[42px] items-center justify-center rounded-[13px] bg-[#E8F5EC] dark:bg-slate-800">
                <Store size={19} className="text-emerald-700" />
              </div>

              <div className="ml-3 flex-1">
                <p className="text-[15px] font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
                  Informations de la boutique
                </p>
                <p className="mt-[3px] text-xs text-slate-500 dark:text-slate-400">
                  Tout ce qu'il faut savoir
                </p>
              </div>
            </div>

            <div className="pb-3.5">
              <p className="mb-1.5 text-[10px] font-extrabold tracking-[0.1em] text-slate-400">
                À PROPOS
              </p>

              <p className="whitespace-pre-line text-[13px] leading-[21px] text-slate-500 dark:text-slate-400">
                {store.description?.trim()
                  ? store.description.trim()
                  : "Cette boutique propose des produits sur Marchiva. Contactez le commerçant pour obtenir plus d'informations."}
              </p>
            </div>

            <div className="my-3 h-px bg-slate-200 dark:bg-slate-800" />

            <div className="flex items-start">
              <div className="mr-3 flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-[#E8F5EC] dark:bg-slate-800">
                <MapPin size={18} className="text-emerald-700" />
              </div>

              <div className="flex-1 pt-px">
                <p className="mb-1.5 text-[10px] font-extrabold tracking-[0.1em] text-slate-400">
                  ADRESSE
                </p>
                <p className="text-[13px] font-semibold leading-5">
                  {address || "Adresse non renseignée"}
                </p>
              </div>
            </div>

            <div className="my-3 h-px bg-slate-200 dark:bg-slate-800" />

            <div className="flex items-start">
              <div className="mr-3 flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-[#E8F5EC] dark:bg-slate-800">
                <Clock3 size={18} className="text-emerald-700" />
              </div>

              <div className="flex-1 pt-px">
                <p className="mb-1.5 text-[10px] font-extrabold tracking-[0.1em] text-slate-400">
                  HORAIRES D'OUVERTURE
                </p>
                <p className="whitespace-pre-line text-[13px] font-semibold leading-5">
                  {store.horaires?.trim()
                    ? store.horaires.trim()
                    : "Horaires non renseignés"}
                </p>
              </div>
            </div>
          </div>

          {/* STATISTIQUES */}

          <div className="mt-3 flex w-full items-center rounded-[20px] bg-white px-3 py-4 shadow-[0_4px_10px_rgba(0,0,0,0.1)] dark:border dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
            <div className="flex min-w-0 flex-1 items-center px-1">
              <div className="mr-2.5 flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[13px] bg-[#E8F5EC] dark:bg-slate-800">
                <Package size={20} className="text-emerald-700" />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold leading-[14px] text-slate-500 dark:text-slate-400">
                  Produits disponibles
                </p>
                <p className="mt-0.5 text-[22px] font-extrabold leading-[27px] tracking-tight tabular-nums">
                  {products.length}
                </p>
                <p className="mt-0.5 text-[10px] text-slate-400">
                  Dans cette boutique
                </p>
              </div>
            </div>

            <div className="mx-1.5 h-[52px] w-px bg-slate-200 dark:bg-slate-800" />

            <div className="flex min-w-0 flex-1 items-center px-1">
              <div className="mr-2.5 flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[13px] bg-[#FFF1F3] dark:bg-slate-800">
                <Heart
                  size={20}
                  className="text-rose-600"
                  fill={favorite ? "#E11D48" : "transparent"}
                />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold leading-[14px] text-slate-500 dark:text-slate-400">
                  Favoris
                </p>
                <p className="mt-0.5 text-[22px] font-extrabold leading-[27px] tracking-tight tabular-nums">
                  {favoriteCount}
                </p>
                <p className="mt-0.5 text-[10px] text-slate-400">
                  {favorite ? "Boutique enregistrée" : "Favoris de la boutique"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-3xl">
        {/* CONTACTER LA BOUTIQUE */}

        <section className="px-4 pb-1 pt-[26px]">
          <p className="mb-3 ml-0.5 text-[11px] font-extrabold leading-[14px] tracking-[0.12em] text-slate-400">
            CONTACTER LA BOUTIQUE
          </p>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={openWhatsApp}
              className="flex min-h-[68px] flex-1 items-center rounded-2xl bg-emerald-600 px-[13px] py-[11px] text-left shadow-[0_4px_8px_rgba(5,150,105,0.28)] transition hover:bg-emerald-700 active:scale-[0.98]"
            >
              <span className="flex h-[42px] w-[42px] items-center justify-center rounded-[13px] bg-white/20">
                <MessageCircle size={21} className="text-white" />
              </span>

              <span className="ml-3 flex-1">
                <span className="block text-[15px] font-extrabold text-white">
                  WhatsApp
                </span>
                <span className="mt-[3px] block text-xs text-white/85">
                  Envoyer un message
                </span>
              </span>

              <ChevronRight size={19} className="text-white" />
            </button>

            <button
              type="button"
              onClick={callStore}
              className="flex min-h-[68px] flex-1 items-center rounded-2xl border-[1.5px] border-[#CFE0FB] bg-white px-[13px] py-[11px] text-left transition hover:bg-blue-50 active:scale-[0.98] dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800"
            >
              <span className="flex h-[42px] w-[42px] items-center justify-center rounded-[13px] bg-[#EAF2FF] dark:bg-slate-800">
                <Phone size={20} className="text-blue-600" />
              </span>

              <span className="ml-3 flex-1">
                <span className="block text-[15px] font-extrabold text-[#1D4F91] dark:text-slate-100">
                  Appeler
                </span>
                <span className="mt-[3px] block text-xs text-slate-500 dark:text-slate-400">
                  Contact direct
                </span>
              </span>

              <ChevronRight size={19} className="text-blue-600" />
            </button>
          </div>

          {/* FAVORIS ET PARTAGE */}

          <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={toggleFavorite}
              disabled={favoriteLoading}
              className={`flex min-h-[68px] flex-1 items-center rounded-2xl border px-3 py-2.5 text-left transition active:scale-[0.98] ${
                favorite
                  ? "border-[#F8D3DA] bg-[#FFF7F8] dark:border-slate-800 dark:bg-slate-800"
                  : "border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800"
              }`}
            >
              <span
                style={{
                  transform: `scale(${favoriteScale})`,
                  transition: "transform 120ms ease-out",
                }}
                className={`flex h-[42px] w-[42px] items-center justify-center rounded-[13px] ${
                  favorite
                    ? "bg-[#FDE7EC] dark:bg-slate-700"
                    : "bg-slate-100 dark:bg-slate-800"
                }`}
              >
                {favoriteLoading ? (
                  <Loader2 size={20} className="animate-spin text-rose-600" />
                ) : (
                  <Heart
                    size={21}
                    className={favorite ? "text-rose-600" : "text-slate-500"}
                    fill={favorite ? "#E11D48" : "transparent"}
                  />
                )}
              </span>

              <span className="ml-3 mr-1.5 flex-1">
                <span className="block text-[13px] font-bold">
                  {favorite ? "Dans vos favoris" : "Ajouter aux favoris"}
                </span>
                <span className="mt-[3px] block text-[11px] leading-[15px] text-slate-500 dark:text-slate-400">
                  {favorite ? "Suivi activé" : "Retrouver facilement"}
                </span>
              </span>

              <ChevronRight size={17} className="text-slate-400" />
            </button>

            <button
              type="button"
              onClick={shareStore}
              className="flex min-h-[68px] flex-1 items-center rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-left transition hover:bg-slate-50 active:scale-[0.98] dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800"
            >
              <span className="flex h-[42px] w-[42px] items-center justify-center rounded-[13px] bg-[#EAF2FF] dark:bg-slate-800">
                <Share2 size={21} className="text-blue-600" />
              </span>

              <span className="ml-3 mr-1.5 flex-1">
                <span className="block text-[13px] font-bold">Partager</span>
                <span className="mt-[3px] block text-[11px] leading-[15px] text-slate-500 dark:text-slate-400">
                  Faire découvrir la boutique
                </span>
              </span>

              <ChevronRight size={17} className="text-slate-400" />
            </button>
          </div>
        </section>

        {/* CATALOGUE DES PRODUITS */}

        <section className="px-4 pb-5 pt-7">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex-1 pr-2.5">
              <h2 className="text-[21px] font-extrabold tracking-tight">
                Nos produits
              </h2>
              <p className="mt-1 text-xs leading-[17px] text-slate-500 dark:text-slate-400">
                Découvrez les articles de cette boutique
              </p>
            </div>

            <div className="flex h-9 min-w-[46px] items-center justify-center rounded-xl bg-[#E8F5EC] px-[11px] dark:bg-slate-800">
              <Package size={16} className="text-emerald-700" />
              <span className="ml-[5px] text-[13px] font-extrabold text-emerald-700">
                {products.length}
              </span>
            </div>
          </div>

          {products.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {products.map((product) => {
                const currency = String(
                  product.monnaie ?? product.prix_monnaie ?? product.currency ?? "USD"
                )
                  .trim()
                  .toUpperCase();

                const mainPriceExists = hasPriceValue(product.prix);
                const cdfPriceExists = hasPriceValue(product.prix_cdf);
                const isCdfOnly = currency === "CDF";

                const usdPriceExists = !isCdfOnly && mainPriceExists;

                const cdfPriceValue = cdfPriceExists
                  ? product.prix_cdf
                  : isCdfOnly && mainPriceExists
                    ? product.prix
                    : null;

                const cdfPriceVisible = hasPriceValue(cdfPriceValue);

                const hasAnyPrice = usdPriceExists || cdfPriceVisible;

                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => router.push(`/product/${product.id}`)}
                    className="group overflow-hidden rounded-[18px] border border-slate-200 bg-white p-2 text-left shadow-[0_2px_8px_rgba(0,0,0,0.05)] transition duration-200 hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.98] dark:border-slate-800 dark:bg-slate-900 dark:shadow-none"
                  >
                    <div className="relative h-[150px] w-full overflow-hidden rounded-[13px] bg-[#E8F5EC] dark:bg-slate-800">
                      {product.image1 ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={product.image1}
                          alt={product.nom || "Produit"}
                          loading="lazy"
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center">
                          <Package size={35} className="text-emerald-700" />
                          <span className="mt-[7px] text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                            Sans image
                          </span>
                        </div>
                      )}

                      <div className="absolute bottom-[7px] left-[7px] flex items-center rounded-lg bg-white/95 px-2 py-[5px] dark:bg-slate-800">
                        <span className="mr-[5px] h-1.5 w-1.5 rounded-full bg-emerald-600" />
                        <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                          Disponible
                        </span>
                      </div>
                    </div>

                    <div className="px-1 pb-0.5 pt-0.5">
                      <p className="mt-2.5 line-clamp-2 min-h-[36px] text-[13px] font-bold leading-[18px]">
                        {product.nom || "Produit"}
                      </p>

                      <div className="mt-1.5 flex min-h-[42px] flex-col justify-center">
                        {usdPriceExists && (
                          <p className="truncate text-[15px] font-extrabold tracking-tight text-emerald-700 dark:text-emerald-400">
                            {formatMoney(product.prix)} USD
                          </p>
                        )}

                        {cdfPriceVisible && (
                          <p className="mt-[3px] truncate text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                            {formatMoney(cdfPriceValue)} CDF
                          </p>
                        )}

                        {!hasAnyPrice && (
                          <p className="text-xs font-semibold italic text-slate-500 dark:text-slate-400">
                            Prix sur demande
                          </p>
                        )}
                      </div>

                      <div className="mt-2 flex items-center justify-between border-t border-slate-200 pt-[9px] dark:border-slate-800">
                        <span className="flex-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          Voir le produit
                        </span>

                        <span className="flex h-[26px] w-[26px] items-center justify-center rounded-[9px] bg-[#E8F5EC] dark:bg-slate-800">
                          <ChevronRight size={16} className="text-emerald-700" />
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex w-full flex-col items-center justify-center rounded-[20px] border border-slate-200 bg-white px-[22px] py-8 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex h-[72px] w-[72px] items-center justify-center rounded-[22px] bg-slate-100 dark:bg-slate-800">
                <Package size={37} className="text-slate-400" />
              </div>

              <p className="mt-4 text-center text-base font-bold">
                Aucun produit disponible
              </p>

              <p className="mt-2 text-center text-[13px] leading-5 text-slate-500 dark:text-slate-400">
                Cette boutique n'a pas encore ajouté de produits disponibles.
              </p>

              <button
                type="button"
                onClick={openWhatsApp}
                className="mt-[18px] flex items-center justify-center gap-2 rounded-[13px] bg-emerald-600 px-5 py-[13px] text-[13px] font-bold text-white transition hover:bg-emerald-700 active:scale-95"
              >
                <MessageCircle size={17} />
                Contacter la boutique
              </button>
            </div>
          )}
        </section>

        {/* PIED DE PAGE */}

        <footer className="mx-4 mt-1 flex items-center rounded-[18px] border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-10 w-10 items-center justify-center rounded-[13px] bg-[#E8F5EC] dark:bg-slate-800">
            <Store size={19} className="text-emerald-700" />
          </div>

          <div className="ml-3 flex-1">
            <p className="text-[13px] font-extrabold text-emerald-700 dark:text-emerald-400">
              Marchiva
            </p>
            <p className="mt-[3px] text-[11px] leading-4 text-slate-500 dark:text-slate-400">
              Découvrez les boutiques et comparez les produits.
            </p>
          </div>
        </footer>

        <div className="h-10" />
      </main>

      {/* MESSAGE TEMPORAIRE */}
      {toast && (
        <div
          role="status"
          className="fixed left-1/2 top-5 z-[60] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2"
        >
          <div
            className={`flex items-start gap-3 rounded-2xl border bg-white px-4 py-3 shadow-xl dark:bg-slate-900 ${
              toast.type === "success"
                ? "border-emerald-200 dark:border-emerald-900"
                : "border-red-200 dark:border-red-900"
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