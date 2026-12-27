
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  LogOut,
  ChevronRight,
  AlertTriangle,
  Calendar,
  ShieldAlert,
  MapPin,
  Navigation,
  Loader2,
  CheckCircle2,
  X,
} from "lucide-react";

import { supabase } from "@/lib/supabase";
import { shareWithImage, useShareImage } from "@/lib/shareWithImage";
import ProfileHeader from "./ProfileHeader";
import StatisticsCard from "./StatisticsCard";
import QuickActions from "./QuickActions";
import SubscriptionCard from "./SubscriptionCard";
import SettingsSection from "./SettingsSection";

type MerchantProfileViewProps = {
  onLoggedOut?: () => Promise<void> | void;
};

type DialogState = {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm?: () => void;
} | null;

export default function MerchantProfileView({
  onLoggedOut,
}: MerchantProfileViewProps) {
  const router = useRouter();

  // ÉTATS
  const [loading, setLoading] = useState(true);
  const [store, setStore] = useState<any>(null);
  const [productsCount, setProductsCount] = useState(0);
  const [favoritesCount, setFavoritesCount] = useState(0);
  const [subscription, setSubscription] = useState<any>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);

  const firstLoad = useRef(true);

  // IMAGE DE PARTAGE
  const storeImage =
    store?.image ||
    store?.image_url ||
    store?.logo ||
    store?.photo ||
    null;

  const {
    fileRef: shareFileRef,
    promiseRef: sharePromiseRef,
  } = useShareImage(
    storeImage,
    `marchiva-boutique-${store?.id ?? "boutique"}.jpg`
  );

  // NOTIFICATIONS TEMPORAIRES
  const [toast, setToast] = useState<{
    title: string;
    message: string;
    type: "success" | "error";
  } | null>(null);

  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback(
    (
      title: string,
      message: string,
      type: "success" | "error" = "success"
    ) => {
      if (toastTimer.current) {
        clearTimeout(toastTimer.current);
      }

      setToast({ title, message, type });

      toastTimer.current = setTimeout(() => {
        setToast(null);
      }, 4200);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimer.current) {
        clearTimeout(toastTimer.current);
      }
    };
  }, []);

  const [dialog, setDialog] = useState<DialogState>(null);

  // CHARGEMENT DES DONNÉES
  const loadData = useCallback(async () => {
    try {
      if (firstLoad.current) {
        setLoading(true);
      }

      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) {
        console.log("Erreur session :", sessionError);
        return;
      }

      if (!session) {
        setStore(null);
        setProductsCount(0);
        setFavoritesCount(0);
        setSubscription(null);
        return;
      }

      const userId = session.user.id;

      // BOUTIQUE
      const { data: storeData, error: storeError } = await supabase
        .from("stores")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();

      if (storeError) {
        console.log("Erreur boutique :", storeError);
      }

      if (storeData) {
        setStore(storeData);
      } else {
        setStore(null);
      }

      // PRODUITS
      const { count: productCount, error: productError } = await supabase
        .from("products")
        .select("*", { count: "exact", head: true })
        .eq("merchant_id", userId);

      if (productError) {
        console.log("Erreur produits :", productError);
      }

      setProductsCount(productCount || 0);

      // FAVORIS / ABONNÉS À LA BOUTIQUE
      if (storeData?.id) {
        const { count: favoriteCount, error: favoriteError } =
          await supabase
            .from("store_notification_subscriptions")
            .select("*", { count: "exact", head: true })
            .eq("store_id", storeData.id)
            .eq("enabled", true);

        if (favoriteError) {
          console.log("Erreur favoris :", favoriteError);
          setFavoritesCount(0);
        } else {
          setFavoritesCount(favoriteCount || 0);
        }
      } else {
        setFavoritesCount(0);
      }

      // ABONNEMENT
      if (storeData?.id) {
        const {
          data: subscriptionData,
          error: subscriptionError,
        } = await supabase
          .from("subscriptions")
          .select("*")
          .eq("store_id", storeData.id)
          .maybeSingle();

        if (subscriptionError) {
          console.log("Erreur abonnement :", subscriptionError);
          setSubscription(null);
        } else {
          setSubscription(subscriptionData);
        }
      } else {
        setSubscription(null);
      }
    } catch (error) {
      console.log("Erreur chargement profil :", error);
    } finally {
      firstLoad.current = false;
      setLoading(false);
    }
  }, []);

  // RECHARGEMENT AU RETOUR SUR LA PAGE
  useEffect(() => {
    void loadData();

    const onFocus = () => {
      void loadData();
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void loadData();
      }
    };

    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [loadData]);

  // LOCALISATION DE LA BOUTIQUE
  function getCurrentPosition(): Promise<GeolocationPosition> {
    return new Promise((resolve, reject) => {
      if (
        typeof navigator === "undefined" ||
        !navigator.geolocation
      ) {
        reject({ code: 0 });
        return;
      }

      navigator.geolocation.getCurrentPosition(
        resolve,
        reject,
        {
          enableHighAccuracy: true,
          timeout: 20000,
          maximumAge: 0,
        }
      );
    });
  }

  async function localiserBoutique() {
    if (locationLoading) return;

    if (!store?.id) {
      showToast(
        "Boutique introuvable",
        "Impossible de trouver votre boutique.",
        "error"
      );
      return;
    }

    try {
      setLocationLoading(true);

      let position: GeolocationPosition;

      try {
        position = await getCurrentPosition();
      } catch (geoError: any) {
        if (geoError?.code === 1) {
          setDialog({
            title: "Autorisation nécessaire",
            message:
              "Marchiva a besoin de votre position pour enregistrer l'emplacement de votre boutique. Autorisez la localisation dans votre navigateur puis réessayez.",
            confirmLabel: "Compris",
          });
        } else if (
          geoError?.code === 2 ||
          geoError?.code === 0
        ) {
          setDialog({
            title: "Localisation désactivée",
            message:
              "Activez la localisation de votre appareil puis réessayez.",
            confirmLabel: "Compris",
          });
        } else {
          setDialog({
            title: "Erreur",
            message:
              "Impossible de récupérer votre position. Vérifiez que la localisation de votre appareil fonctionne correctement.",
            confirmLabel: "Compris",
          });
        }

        return;
      }

      const latitude = position.coords.latitude;
      const longitude = position.coords.longitude;

      // ENREGISTREMENT DANS SUPABASE
      const { error } = await supabase
        .from("stores")
        .update({ latitude, longitude })
        .eq("id", store.id);

      if (error) {
        console.log(
          "Erreur enregistrement localisation :",
          error
        );

        showToast(
          "Erreur",
          "Impossible d'enregistrer la position de votre boutique. Veuillez réessayer.",
          "error"
        );

        return;
      }

      // MISE À JOUR LOCALE
      setStore((currentStore: any) => {
        if (!currentStore) return currentStore;

        return {
          ...currentStore,
          latitude,
          longitude,
        };
      });

      showToast(
        "Boutique localisée",
        "La position actuelle a été enregistrée comme emplacement de votre boutique."
      );
    } catch (error) {
      console.log("Erreur localisation :", error);

      showToast(
        "Erreur",
        "Impossible de récupérer votre position. Vérifiez que la localisation de votre appareil fonctionne correctement.",
        "error"
      );
    } finally {
      setLocationLoading(false);
    }
  }

  // VÉRIFICATIONS
  const hasLocation =
    typeof store?.latitude === "number" &&
    typeof store?.longitude === "number";

  const isSuspended = store?.is_suspended === true;

  // ABONNEMENT EXPIRÉ
  const isSubscriptionExpired = (() => {
    if (!subscription) return true;

    const subscriptionStatus = String(
      subscription?.status || subscription?.statut || ""
    )
      .toLowerCase()
      .trim();

    if (
      [
        "expired",
        "expire",
        "expiré",
        "expiree",
        "inactive",
        "inactif",
        "terminated",
        "canceled",
        "cancelled",
      ].includes(subscriptionStatus)
    ) {
      return true;
    }

    const expirationDate =
      subscription?.expires_at ||
      subscription?.expiration_date ||
      subscription?.expiry_date ||
      subscription?.end_date ||
      subscription?.ends_at ||
      subscription?.date_fin ||
      subscription?.date_expiration;

    if (!expirationDate) return false;

    const expiration = new Date(expirationDate);

    if (Number.isNaN(expiration.getTime())) {
      return false;
    }

    return expiration.getTime() < Date.now();
  })();

  // DATE DE SUSPENSION
  function formatSuspensionDate(date?: string) {
    if (!date) return null;

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) {
      return null;
    }

    return parsed.toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  }

  // NAVIGATION
  function openEditProfile() {
    router.push("/merchant/edit-profile");
  }

  function openLanguage() {
    showToast(
      "Langue",
      "Le choix de la langue sera disponible prochainement."
    );
  }

  function openDarkMode() {
    showToast(
      "Mode sombre",
      "Le mode sombre sera disponible prochainement."
    );
  }

  function openNotifications() {
    showToast(
      "Notifications",
      "La gestion des notifications sera disponible prochainement."
    );
  }

  function openHelp() {
    router.push("/merchant/help");
  }

  function openTerms() {
    router.push("/merchant/terms");
  }

  function openPrivacy() {
    router.push("/merchant/privacy");
  }

  function openAbout() {
    router.push("/merchant/about");
  }

  function openSubscription() {
    router.push("/marchand/abonnement");
  }

  function openMyStore() {
    if (!store?.id) {
      showToast(
        "Ma boutique",
        "Votre boutique est introuvable.",
        "error"
      );
      return;
    }

    if (store.is_suspended === true) {
      setDialog({
        title: "Boutique suspendue",
        message:
          "Votre boutique est actuellement suspendue. Elle ne peut pas être consultée publiquement tant qu'elle n'a pas été réactivée par l'administration.",
        confirmLabel: "Compris",
      });
      return;
    }

    router.push(`/store/${String(store.id)}`);
  }

  function openAddProduct() {
    if (isSuspended) {
      setDialog({
        title: "Boutique suspendue",
        message:
          "Vous ne pouvez pas ajouter de produit pendant la suspension de votre boutique.",
        confirmLabel: "Compris",
      });
      return;
    }

    router.push("/marchand/produits/nouveau");
  }

  function openProducts() {
    if (isSuspended) {
      setDialog({
        title: "Boutique suspendue",
        message:
          "La gestion de vos produits est temporairement désactivée pendant la suspension.",
        confirmLabel: "Compris",
      });
      return;
    }

    router.push("/marchand/produits");
  }

  // PRÉSENTATION DE LA BOUTIQUE
  function buildStoreMessage() {
    const storeName =
      store?.nom_boutique || "Boutique Marchiva";

    const description =
      store?.description?.trim() ||
      "Découvrez nos produits sur Marchiva.";

    const storeUrl =
      `https://marchivapp.com/boutiques/${store?.id}`;

    return {
      storeName,
      message:
        `🏪 ${storeName}\n\n` +
        `${description}\n\n` +
        `Découvrez notre boutique sur Marchiva :\n` +
        `${storeUrl}`,
    };
  }

  async function copyStoreLink() {
    if (!store?.id) {
      showToast(
        "Boutique introuvable",
        "Impossible de récupérer le lien de votre boutique.",
        "error"
      );
      return;
    }

    const { message } = buildStoreMessage();

    try {
      await navigator.clipboard.writeText(message);

      showToast(
        "Présentation copiée",
        "Le nom, la description et le lien de votre boutique ont été copiés. Vous pouvez maintenant les coller dans WhatsApp."
      );
    } catch (error) {
      console.log("Erreur copie boutique :", error);

      showToast(
        "Erreur",
        "Impossible de copier la présentation de votre boutique.",
        "error"
      );
    }
  }

  // PARTAGE DE LA BOUTIQUE
  async function shareMyStore() {
    if (!store?.id) {
      showToast(
        "Boutique introuvable",
        "Impossible de récupérer votre boutique.",
        "error"
      );
      return;
    }

    try {
      const { storeName, message } = buildStoreMessage();

      const file =
        shareFileRef.current ??
        (await sharePromiseRef.current);

      const result = await shareWithImage({
        title: storeName,
        text: message,
        file,
      });

      if (result === "copied") {
        showToast(
          "Partage",
          "Présentation de la boutique copiée."
        );
      } else if (result === "text" && storeImage) {
        showToast(
          "Partage",
          "Le logo n'a pas pu être joint, le texte a été partagé.",
          "error"
        );
      }
    } catch (error: any) {
      if (error?.name === "AbortError") return;

      console.log("Erreur partage boutique :", error);

      showToast(
        "Partage",
        "Impossible de partager votre boutique pour le moment.",
        "error"
      );
    }
  }

  // DÉCONNEXION
  function confirmLogout() {
    if (loggingOut) return;

    setDialog({
      title: "Se déconnecter",
      message:
        "Voulez-vous vraiment vous déconnecter de votre compte commerçant ?",
      confirmLabel: "Se déconnecter",
      cancelLabel: "Annuler",
      destructive: true,
      onConfirm: () => void logout(),
    });
  }

  async function logout() {
    if (loggingOut) return;

    try {
      setLoggingOut(true);

      const { error } = await supabase.auth.signOut();

      if (error) {
        console.log("Erreur déconnexion :", error);

        setLoggingOut(false);

        showToast(
          "Erreur",
          "Impossible de se déconnecter. Veuillez réessayer.",
          "error"
        );

        return;
      }

      if (onLoggedOut) {
        await onLoggedOut();
      } else {
        router.replace("/");
      }
    } catch (error) {
      console.log("Erreur déconnexion :", error);

      setLoggingOut(false);

      showToast(
        "Erreur",
        "Une erreur est survenue pendant la déconnexion.",
        "error"
      );
    }
  }

  // CHARGEMENT
  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-white">
        <Loader2
          size={34}
          className="animate-spin text-emerald-600"
        />

        <p className="mt-3 text-sm text-slate-500">
          Chargement de votre profil...
        </p>
      </div>
    );
  }

  // ÉCRAN PRINCIPAL
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <div className="mx-auto max-w-2xl p-4 pb-10 sm:p-6">

        {/* EN-TÊTE PROFIL */}
        <ProfileHeader
          store={store}
          onEdit={openEditProfile}
          onCopyLink={copyStoreLink}
          onShare={shareMyStore}
        />

        {/* ABONNEMENT EXPIRÉ */}
        {isSubscriptionExpired && store && (
          <div className="mb-1 mt-[18px] w-full overflow-hidden rounded-[20px] border border-red-200 bg-white shadow-[0_5px_12px_rgba(127,29,29,0.08)]">
            <div className="h-[5px] w-full bg-red-500" />

            <div className="flex items-center px-4 pb-[13px] pt-[17px]">
              <div className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl border border-red-200 bg-red-50">
                <AlertTriangle
                  size={27}
                  strokeWidth={2.4}
                  className="text-red-600"
                />
              </div>

              <div className="ml-[13px] flex-1">
                <p className="text-lg font-black text-red-700">
                  Votre boutique a expiré
                </p>

                <p className="mt-[5px] text-[13px] leading-[19px] text-slate-500">
                  Votre abonnement est arrivé à expiration. Votre boutique n'est
                  actuellement plus visible par les clients sur Marchiva.
                </p>
              </div>
            </div>

            <div className="mx-4 mb-[13px] rounded-[14px] border border-orange-200 bg-orange-50 p-[13px]">
              <p className="text-[13px] font-semibold leading-[19px] text-orange-900">
                Pour réactiver votre boutique et continuer à proposer vos produits aux
                clients, vous devez renouveler votre abonnement.
              </p>
            </div>

            <button
              type="button"
              onClick={openSubscription}
              className="mx-4 mb-4 flex min-h-[48px] w-[calc(100%-2rem)] items-center justify-center rounded-[14px] bg-red-600 px-3.5 shadow-[0_4px_8px_rgba(153,27,27,0.16)] transition hover:bg-red-700 active:scale-[0.98]"
            >
              <Calendar
                size={18}
                strokeWidth={2.4}
                className="text-white"
              />

              <span className="ml-2 flex-1 text-left text-[13px] font-black text-white">
                Renouveler mon abonnement
              </span>

              <ChevronRight
                size={19}
                strokeWidth={2.4}
                className="text-white"
              />
            </button>
          </div>
        )}

        {/* BOUTIQUE SUSPENDUE */}
        {isSuspended && (
          <div className="mb-1 mt-[18px] w-full overflow-hidden rounded-[20px] border border-red-200 bg-white shadow-[0_5px_12px_rgba(127,29,29,0.08)]">
            <div className="h-[5px] w-full bg-red-500" />

            <div className="flex items-center px-4 pb-3 pt-[17px]">
              <div className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl border border-red-200 bg-red-50">
                <ShieldAlert
                  size={27}
                  strokeWidth={2.3}
                  className="text-red-600"
                />
              </div>

              <div className="ml-[13px] flex-1">
                <p className="text-[17px] font-black text-red-700">
                  Boutique suspendue
                </p>

                <p className="mt-[5px] text-[13px] leading-[19px] text-slate-500">
                  Votre boutique est temporairement désactivée et n'est plus visible
                  publiquement.
                </p>
              </div>
            </div>

            {store?.suspension_reason && (
              <div className="mx-4 mt-[5px] rounded-[14px] border border-orange-200 bg-orange-50 p-[13px]">
                <div className="flex items-center">
                  <AlertTriangle
                    size={17}
                    strokeWidth={2.2}
                    className="text-red-700"
                  />

                  <span className="ml-[7px] text-xs font-black text-orange-800">
                    Motif de la suspension
                  </span>
                </div>

                <p className="mt-[7px] text-[13px] leading-[19px] text-orange-900">
                  {store.suspension_reason}
                </p>
              </div>
            )}

            {store?.suspended_at && (
              <div className="mx-4 mt-3 flex items-center">
                <Calendar
                  size={16}
                  className="text-slate-500"
                />

                <span className="ml-[7px] text-xs text-slate-500">
                  Suspendue le {formatSuspensionDate(store.suspended_at)}
                </span>
              </div>
            )}

            <div className="mx-4 mb-4 mt-[13px] border-t border-slate-100 pt-3">
              <p className="text-xs leading-[18px] text-slate-500">
                Contactez l'administration de Marchiva si vous pensez que cette
                suspension est une erreur.
              </p>
            </div>
          </div>
        )}

        {/* STATISTIQUES */}
        <StatisticsCard
          products={productsCount}
          favorites={favoritesCount}
        />

        {/* ACTIONS RAPIDES */}
        <QuickActions
          onAddProduct={openAddProduct}
          onProducts={openProducts}
          onStore={openMyStore}
        />

        {/* ABONNEMENT */}
        <SubscriptionCard
          subscription={subscription}
          onPress={openSubscription}
        />

        {/* PARAMÈTRES */}
        <SettingsSection
          onEdit={openEditProfile}
          onLanguage={openLanguage}
          onDarkMode={openDarkMode}
          onNotifications={openNotifications}
          onHelp={openHelp}
          onTerms={openTerms}
          onPrivacy={openPrivacy}
          onAbout={openAbout}
        />

        {/* LOCALISATION DE LA BOUTIQUE */}
        {store && (
          <div className="mt-[18px] flex w-full rounded-[20px] border border-emerald-100 bg-white p-4 shadow-[0_4px_10px_rgba(22,101,52,0.06)]">
            <div className="flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-2xl border border-emerald-200 bg-emerald-50">
              {hasLocation ? (
                <Navigation
                  size={24}
                  strokeWidth={2.3}
                  className="text-emerald-600"
                />
              ) : (
                <MapPin
                  size={24}
                  strokeWidth={2.3}
                  className="text-emerald-600"
                />
              )}
            </div>

            <div className="ml-[13px] min-w-0 flex-1">
              <p className="text-[9px] font-black tracking-[0.1em] text-emerald-600">
                LOCALISATION
              </p>

              <p className="mt-[3px] text-base font-black text-slate-900">
                Localisation de ma boutique
              </p>

              <div className="mt-1.5 flex items-center">
                <span
                  className={`mr-1.5 h-[7px] w-[7px] rounded-full ${
                    hasLocation ? "bg-green-500" : "bg-slate-400"
                  }`}
                />

                <span className="text-xs font-extrabold text-slate-600">
                  {hasLocation
                    ? "Position enregistrée"
                    : "Position non encore enregistrée"}
                </span>
              </div>

              <p className="mt-2 text-xs leading-[18px] text-slate-500">
                {hasLocation
                  ? "La position de votre boutique est utilisée pour permettre aux clients de la trouver autour d'eux."
                  : "Placez-vous physiquement dans votre boutique avant d'utiliser cette fonction. Votre position actuelle sera enregistrée comme emplacement de la boutique."}
              </p>

              <button
                type="button"
                disabled={locationLoading}
                onClick={localiserBoutique}
                className={`mt-[13px] flex min-h-[44px] w-full items-center justify-center rounded-[13px] bg-emerald-600 px-[13px] shadow-[0_3px_6px_rgba(22,101,52,0.16)] transition hover:bg-emerald-700 active:scale-[0.98] ${
                  locationLoading ? "opacity-65" : ""
                }`}
              >
                {locationLoading ? (
                  <Loader2
                    size={17}
                    className="animate-spin text-white"
                  />
                ) : (
                  <MapPin
                    size={17}
                    strokeWidth={2.4}
                    className="text-white"
                  />
                )}

                <span className="ml-[7px] flex-1 text-left text-xs font-black text-white">
                  {locationLoading
                    ? "Localisation en cours..."
                    : hasLocation
                      ? "Actualiser ma position"
                      : "Localiser ma boutique"}
                </span>

                {!locationLoading && (
                  <ChevronRight
                    size={17}
                    strokeWidth={2.4}
                    className="text-white"
                  />
                )}
              </button>
            </div>
          </div>
        )}

        {/* DÉCONNEXION */}
        <div className="mb-2 mt-7">
          <p className="mb-[11px] text-lg font-black text-slate-900">
            Compte
          </p>

          <button
            type="button"
            disabled={loggingOut}
            onClick={confirmLogout}
            className={`flex min-h-[74px] w-full items-center rounded-[18px] border border-red-200 bg-white px-3.5 text-left shadow-[0_3px_8px_rgba(127,29,29,0.06)] transition hover:bg-red-50 active:scale-[0.99] ${
              loggingOut ? "opacity-55" : ""
            }`}
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-[15px] bg-red-50">
              {loggingOut ? (
                <Loader2
                  size={22}
                  className="animate-spin text-red-600"
                />
              ) : (
                <LogOut
                  size={22}
                  strokeWidth={2.2}
                  className="text-red-600"
                />
              )}
            </span>

            <span className="ml-3 flex-1">
              <span className="block text-[15px] font-black text-red-700">
                {loggingOut
                  ? "Déconnexion..."
                  : "Se déconnecter"}
              </span>

              <span className="mt-[3px] block text-[11px] text-slate-500">
                Quitter votre espace commerçant
              </span>
            </span>

            {!loggingOut && (
              <span className="flex h-9 w-9 items-center justify-center rounded-[11px] bg-red-50">
                <ChevronRight
                  size={20}
                  strokeWidth={2}
                  className="text-red-600"
                />
              </span>
            )}
          </button>
        </div>

        {/* VERSION */}
        <p className="mb-1 mt-[18px] text-center text-[10px] text-slate-400">
          Marchiva • Version 1.0.0
        </p>
      </div>

      {/* FENÊTRE DE CONFIRMATION */}
      {dialog && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-4 backdrop-blur-sm sm:items-center"
          onClick={() => setDialog(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl"
          >
            <h3 className="text-lg font-black text-slate-900">
              {dialog.title}
            </h3>

            <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
              {dialog.message}
            </p>

            <div
              className={`mt-6 grid gap-3 ${
                dialog.cancelLabel
                  ? "grid-cols-2"
                  : "grid-cols-1"
              }`}
            >
              {dialog.cancelLabel && (
                <button
                  type="button"
                  onClick={() => setDialog(null)}
                  className="rounded-2xl border border-slate-200 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-100"
                >
                  {dialog.cancelLabel}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  const action = dialog.onConfirm;
                  setDialog(null);
                  action?.();
                }}
                className={`rounded-2xl py-3 text-sm font-bold text-white transition active:scale-95 ${
                  dialog.destructive
                    ? "bg-red-500 hover:bg-red-600"
                    : "bg-emerald-600 hover:bg-emerald-700"
                }`}
              >
                {dialog.confirmLabel || "OK"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MESSAGE TEMPORAIRE */}
      {toast && (
        <div
          role="status"
          className="fixed left-1/2 top-5 z-[60] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2"
        >
          <div
            className={`flex items-start gap-3 rounded-2xl border bg-white px-4 py-3 shadow-xl ${
              toast.type === "success"
                ? "border-emerald-200"
                : "border-red-200"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2
                size={20}
                className="mt-0.5 shrink-0 text-emerald-500"
              />
            ) : (
              <X
                size={20}
                className="mt-0.5 shrink-0 text-red-500"
              />
            )}

            <div>
              <p className="text-sm font-extrabold text-slate-900">
                {toast.title}
              </p>

              <p className="text-xs text-slate-500">
                {toast.message}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
