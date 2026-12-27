"use client";

/*
============================================================
MARCHIVA – PAGE PROFIL (VERSION SITE / NEXT.JS)
Fichier : app/profil/page.tsx
Dépendance : npm install lucide-react
============================================================
*/

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { useRouter } from "next/navigation";

import {
  Store,
  LogIn,
  HelpCircle,
  FileText,
  ShieldCheck,
  CheckCircle2,
  Info,
  ChevronRight,
  Sparkles,
  Crown,
  Mail,
  LayoutDashboard,
  Settings,
  LogOut,
  Camera,
  type LucideIcon,
} from "lucide-react";

import { supabase } from "../../lib/supabase";

import MerchantProfileView from "../../components/merchant/MerchantProfileView";

/*
============================================================
TYPES
============================================================
*/

type UserRole = "super_admin" | "admin" | "merchant" | null;

type Dialog = null | "photo" | "logout";

type Toast = null | {
  type: "success" | "error";
  text: string;
};

type Css = React.CSSProperties;

/*
============================================================
CONSTANTES
============================================================
*/

const AVATAR_BUCKET = "profile-avatars";
const MAX_FILE_SIZE = 8 * 1024 * 1024;

const SUSPENDED_STATUSES = [
  "suspended",
  "blocked",
  "banned",
];

const INFO_ITEMS: {
  title: string;
  description: string;
  route: string;
  Icon: LucideIcon;
  color: string;
  bg: string;
}[] = [
  {
    title: "Aide",
    description: "Questions fréquentes et assistance",
    route: "/merchant/help",
    Icon: HelpCircle,
    color: "#22C55E",
    bg: "#F0FDF4",
  },
  {
    title: "Conditions d'utilisation",
    description: "Consultez les règles de MARCHIVA",
    route: "/merchant/terms",
    Icon: FileText,
    color: "#208AEF",
    bg: "#EFF6FF",
  },
  {
    title: "Politique de confidentialité",
    description: "Découvrez comment vos données sont protégées",
    route: "/merchant/privacy",
    Icon: ShieldCheck,
    color: "#8B5CF6",
    bg: "#F5F3FF",
  },
  {
    title: "À propos de MARCHIVA",
    description: "Découvrez la plateforme et sa mission",
    route: "/merchant/about",
    Icon: Info,
    color: "#F59E0B",
    bg: "#FFFBEB",
  },
];

/*
============================================================
OUTILS
============================================================
*/

function getInitials(name: string, email: string) {
  const source = (name || email.split("@")[0] || "").trim();

  if (!source) return "?";

  const parts = source
    .split(/[\s._-]+/)
    .filter(Boolean);

  const letters =
    parts.length > 1
      ? parts[0][0] + parts[1][0]
      : parts[0].slice(0, 2);

  return letters.toUpperCase();
}

async function cropToSquareJpeg(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);

  const side = Math.min(
    bitmap.width,
    bitmap.height
  );

  const output = Math.min(side, 800);

  const canvas = document.createElement("canvas");

  canvas.width = output;
  canvas.height = output;

  const ctx = canvas.getContext("2d");

  if (!ctx) {
    throw new Error("Canvas indisponible");
  }

  ctx.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    output,
    output
  );

  bitmap.close?.();

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(
            new Error("Conversion impossible")
          );
        }
      },
      "image/jpeg",
      0.85
    );
  });
}

/*
============================================================
SPINNER
============================================================
*/

function Spinner({
  size = 18,
  color = "#FFFFFF",
}: {
  size?: number;
  color?: string;
}) {
  return (
    <span
      className="ms-spin"
      style={{
        display: "inline-block",
        width: size,
        height: size,
        borderRadius: "50%",
        border: `2px solid ${color}55`,
        borderTopColor: color,
      }}
    />
  );
}

/*
============================================================
MENU INFORMATIONS
============================================================
*/

function InfoMenu({
  onNavigate,
}: {
  onNavigate: (route: string) => void;
}) {
  return (
    <div style={S.menuCard}>
      {INFO_ITEMS.map((item, index) => (
        <React.Fragment key={item.route}>
          {index > 0 && (
            <div style={S.menuSeparator} />
          )}

          <button
            type="button"
            className="ms-press"
            style={S.menuRow}
            onClick={() => onNavigate(item.route)}
          >
            <span
              style={{
                ...S.menuIcon,
                background: item.bg,
              }}
            >
              <item.Icon
                size={21}
                color={item.color}
              />
            </span>

            <span style={S.menuContent}>
              <span style={S.menuTitle}>
                {item.title}
              </span>

              <span style={S.menuDescription}>
                {item.description}
              </span>
            </span>

            <ChevronRight
              size={20}
              color="#94A3B8"
            />
          </button>
        </React.Fragment>
      ))}
    </div>
  );
}

/*
============================================================
DÉCONNEXION
============================================================
*/

function LogoutCard({
  subtitle,
  onClick,
}: {
  subtitle: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="ms-press"
      style={S.logoutButton}
      onClick={onClick}
    >
      <span style={S.logoutIcon}>
        <LogOut
          size={21}
          color="#DC2626"
        />
      </span>

      <span style={S.logoutContent}>
        <span style={S.logoutTitle}>
          Se déconnecter
        </span>

        <span style={S.logoutSubtitle}>
          {subtitle}
        </span>
      </span>

      <ChevronRight
        size={20}
        color="#EF4444"
      />
    </button>
  );
}

/*
============================================================
PAGE PROFIL
============================================================
*/

export default function Profile() {
  const router = useRouter();

  const [loading, setLoading] =
    useState(true);

  const [connected, setConnected] =
    useState(false);

  const [hasStore, setHasStore] =
    useState(false);

  const [role, setRole] =
    useState<UserRole>(null);

  const [suspended, setSuspended] =
    useState(false);

  const [email, setEmail] =
    useState("");

  const [displayName, setDisplayName] =
    useState("");

  const [avatarUrl, setAvatarUrl] =
    useState<string | null>(null);

  const [avatarVersion, setAvatarVersion] =
    useState(0);

  const [avatarLoading, setAvatarLoading] =
    useState(false);

  const [dialog, setDialog] =
    useState<Dialog>(null);

  const [logoutLoading, setLogoutLoading] =
    useState(false);

  const [toast, setToast] =
    useState<Toast>(null);

  const galleryInputRef =
    useRef<HTMLInputElement>(null);

  const cameraInputRef =
    useRef<HTMLInputElement>(null);

  const requestId =
    useRef(0);

  const firstLoad =
    useRef(true);

  /*
  ==========================================================
  OUTILS D'ÉTAT
  ==========================================================
  */

  const resetState = useCallback(() => {
    setConnected(false);
    setHasStore(false);
    setRole(null);
    setSuspended(false);
    setEmail("");
    setDisplayName("");
    setAvatarUrl(null);
  }, []);

  const showToast = useCallback(
    (
      type: "success" | "error",
      text: string
    ) => {
      setToast({
        type,
        text,
      });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;

    const timer = setTimeout(
      () => setToast(null),
      3500
    );

    return () =>
      clearTimeout(timer);
  }, [toast]);

  const navigate = useCallback(
    (route: string) => {
      router.push(route);
    },
    [router]
  );

  /*
  ==========================================================
  VÉRIFICATION SESSION
  ==========================================================
  */

  const checkSession = useCallback(
    async () => {
      const id = ++requestId.current;

      const isStale = () =>
        id !== requestId.current;

      try {
        if (firstLoad.current) {
          setLoading(true);
        }

        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (isStale()) return;

        if (!session?.user?.id) {
          resetState();
          return;
        }

        const user = session.user;

        /*
        RÔLE
        */

        const {
          data: roleData,
          error: roleError,
        } = await supabase
          .from("roles")
          .select(
            "role, status, is_suspended"
          )
          .eq("user_id", user.id)
          .maybeSingle();

        if (isStale()) return;

        if (roleError) {
          console.error(
            "Erreur rôle :",
            roleError.message
          );
        }

        const databaseRole = String(
          roleData?.role || ""
        )
          .trim()
          .toLowerCase();

        const status = String(
          roleData?.status || ""
        )
          .trim()
          .toLowerCase();

        const isSuspended =
          roleData?.is_suspended === true ||
          SUSPENDED_STATUSES.includes(
            status
          );

        setConnected(true);

        setEmail(
          user.email ?? ""
        );

        /*
        COMPTE SUSPENDU
        */

        if (isSuspended) {
          setSuspended(true);
          setRole(null);
          setHasStore(false);
          setAvatarUrl(null);
          setDisplayName("");
          return;
        }

        setSuspended(false);

        /*
        SUPER ADMIN / ADMIN
        */

        if (
          databaseRole === "super_admin" ||
          databaseRole === "admin"
        ) {
          setRole(
            databaseRole
          );

          setHasStore(false);

          const {
            data: profile,
            error: profileError,
          } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", user.id)
            .maybeSingle();

          if (isStale()) return;

          if (profileError) {
            console.error(
              "Erreur profil :",
              profileError.message
            );

            setAvatarUrl(null);
            setDisplayName("");
          } else {
            setAvatarUrl(
              profile?.avatar_url ?? null
            );

            setDisplayName(
              String(
                profile?.full_name ??
                  profile?.name ??
                  ""
              ).trim()
            );
          }

          return;
        }

        /*
        COMMERÇANT
        */

        setRole(
          databaseRole === "merchant"
            ? "merchant"
            : null
        );

        setAvatarUrl(null);
        setDisplayName("");

        const {
          data: storeData,
          error: storeError,
        } = await supabase
          .from("stores")
          .select("id")
          .eq("user_id", user.id)
          .maybeSingle();

        if (isStale()) return;

        if (storeError) {
          console.error(
            "Erreur boutique :",
            storeError.message
          );
        }

        setHasStore(
          !!storeData
        );
      } catch (error) {
        if (isStale()) return;

        console.error(
          "Erreur profil :",
          error
        );

        resetState();
      } finally {
        if (
          id === requestId.current
        ) {
          firstLoad.current = false;
          setLoading(false);
        }
      }
    },
    [resetState]
  );

  useEffect(() => {
    checkSession();

    const {
      data: listener,
    } = supabase.auth.onAuthStateChange(
      () => {
        setTimeout(
          () => checkSession(),
          0
        );
      }
    );

    const onVisible = () => {
      if (
        document.visibilityState ===
        "visible"
      ) {
        checkSession();
      }
    };

    document.addEventListener(
      "visibilitychange",
      onVisible
    );

    return () => {
      listener.subscription.unsubscribe();

      document.removeEventListener(
        "visibilitychange",
        onVisible
      );
    };
  }, [checkSession]);

  /*
  ==========================================================
  DÉCONNEXION
  ==========================================================
  */

  async function signOutAndReset() {
    try {
      setLogoutLoading(true);

      const { error } =
        await supabase.auth.signOut();

      if (error) {
        throw error;
      }

      setDialog(null);
      resetState();
    } catch (error) {
      console.error(
        "Erreur déconnexion :",
        error
      );

      setDialog(null);

      showToast(
        "error",
        "Impossible de vous déconnecter. Réessayez."
      );
    } finally {
      setLogoutLoading(false);
    }
  }

  /*
  ==========================================================
  PHOTO DE PROFIL
  ==========================================================
  */

  async function handleFileSelected(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file =
      event.target.files?.[0];

    event.target.value = "";

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showToast(
        "error",
        "Veuillez choisir une image."
      );

      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      showToast(
        "error",
        "L'image est trop lourde (8 Mo maximum)."
      );

      return;
    }

    await uploadProfileAvatar(file);
  }

  async function uploadProfileAvatar(
    file: File
  ) {
    try {
      setAvatarLoading(true);

      /*
      SESSION
      */

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user?.id) {
        showToast(
          "error",
          "Votre session n'est plus active."
        );

        return;
      }

      const userId =
        session.user.id;

      /*
      RÔLE
      */

      const {
        data: roleData,
        error: roleError,
      } = await supabase
        .from("roles")
        .select(
          "role, status, is_suspended"
        )
        .eq("user_id", userId)
        .maybeSingle();

      if (roleError) {
        showToast(
          "error",
          "Impossible de vérifier votre rôle."
        );

        return;
      }

      const currentRole = String(
        roleData?.role || ""
      )
        .trim()
        .toLowerCase();

      const status = String(
        roleData?.status || ""
      )
        .trim()
        .toLowerCase();

      if (
        roleData?.is_suspended === true ||
        SUSPENDED_STATUSES.includes(
          status
        )
      ) {
        showToast(
          "error",
          "Votre compte est suspendu."
        );

        return;
      }

      if (
        currentRole !== "admin" &&
        currentRole !== "super_admin"
      ) {
        showToast(
          "error",
          "Cette fonction est réservée aux administrateurs."
        );

        return;
      }

      /*
      RECADRAGE CARRÉ + JPEG
      */

      let blob: Blob;

      try {
        blob =
          await cropToSquareJpeg(file);
      } catch {
        showToast(
          "error",
          "Format d'image non pris en charge. Utilisez un JPG ou un PNG."
        );

        return;
      }

      /*
      UPLOAD
      */

      const filePath =
        `${userId}/avatar.jpg`;

      const {
        error: uploadError,
      } = await supabase.storage
        .from(AVATAR_BUCKET)
        .upload(
          filePath,
          blob,
          {
            contentType:
              "image/jpeg",
            upsert: true,
          }
        );

      if (uploadError) {
        console.error(
          "Erreur upload avatar :",
          uploadError.message
        );

        showToast(
          "error",
          "Impossible d'envoyer votre photo."
        );

        return;
      }

      /*
      URL PUBLIQUE
      */

      const {
        data: publicUrlData,
      } = supabase.storage
        .from(AVATAR_BUCKET)
        .getPublicUrl(filePath);

      const publicUrl =
        publicUrlData?.publicUrl;

      if (!publicUrl) {
        showToast(
          "error",
          "Impossible de récupérer l'adresse de la photo."
        );

        return;
      }

      /*
      PROFIL
      */

      const {
        data: updated,
        error: profileError,
      } = await supabase
        .from("profiles")
        .update({
          avatar_url: publicUrl,
        })
        .eq("id", userId)
        .select("id");

      if (
        profileError ||
        !updated?.length
      ) {
        console.error(
          "Erreur mise à jour profil :",
          profileError?.message ??
            "aucune ligne modifiée"
        );

        showToast(
          "error",
          "Impossible d'enregistrer votre photo."
        );

        return;
      }

      /*
      AFFICHAGE IMMÉDIAT
      */

      setAvatarUrl(publicUrl);
      setAvatarVersion(
        Date.now()
      );

      showToast(
        "success",
        "Votre photo de profil a été enregistrée."
      );
    } catch (error) {
      console.error(
        "Erreur avatar :",
        error
      );

      showToast(
        "error",
        "Une erreur est survenue pendant la mise à jour de la photo."
      );
    } finally {
      setAvatarLoading(false);
    }
  }

  const avatarSrc =
    avatarUrl
      ? `${avatarUrl}?v=${avatarVersion}`
      : null;

  const initials =
    getInitials(
      displayName,
      email
    );

  /*
  ==========================================================
  ÉLÉMENTS PARTAGÉS
  ==========================================================
  */

  const overlays = (
    <>
      <style>
        {GLOBAL_CSS}
      </style>

      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={handleFileSelected}
      />

      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="user"
        hidden
        onChange={handleFileSelected}
      />

      {dialog === "photo" && (
        <div
          style={S.overlay}
          onClick={() =>
            setDialog(null)
          }
        >
          <div
            style={S.dialog}
            role="dialog"
            aria-modal="true"
            onClick={(e) =>
              e.stopPropagation()
            }
          >
            <p style={S.dialogTitle}>
              Photo de profil
            </p>

            <p style={S.dialogText}>
              Comment souhaitez-vous
              ajouter votre photo ?
            </p>

            <button
              type="button"
              className="ms-press"
              style={S.dialogAction}
              onClick={() => {
                setDialog(null);
                cameraInputRef.current?.click();
              }}
            >
              Prendre une photo
            </button>

            <button
              type="button"
              className="ms-press"
              style={S.dialogAction}
              onClick={() => {
                setDialog(null);
                galleryInputRef.current?.click();
              }}
            >
              Choisir dans la galerie
            </button>

            <button
              type="button"
              className="ms-press"
              style={S.dialogCancel}
              onClick={() =>
                setDialog(null)
              }
            >
              Annuler
            </button>
          </div>
        </div>
      )}

      {dialog === "logout" && (
        <div
          style={S.overlay}
          onClick={() =>
            !logoutLoading &&
            setDialog(null)
          }
        >
          <div
            style={S.dialog}
            role="dialog"
            aria-modal="true"
            onClick={(e) =>
              e.stopPropagation()
            }
          >
            <p style={S.dialogTitle}>
              Se déconnecter
            </p>

            <p style={S.dialogText}>
              {role === "super_admin"
                ? "Voulez-vous vraiment vous déconnecter de votre compte Super Admin ?"
                : "Voulez-vous vraiment vous déconnecter ?"}
            </p>

            <button
              type="button"
              className="ms-press"
              style={{
                ...S.dialogAction,
                color: "#DC2626",
              }}
              disabled={logoutLoading}
              onClick={
                signOutAndReset
              }
            >
              {logoutLoading ? (
                <Spinner
                  size={16}
                  color="#DC2626"
                />
              ) : (
                "Se déconnecter"
              )}
            </button>

            <button
              type="button"
              className="ms-press"
              style={S.dialogCancel}
              disabled={logoutLoading}
              onClick={() =>
                setDialog(null)
              }
            >
              Annuler
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          style={{
            ...S.toast,
            background:
              toast.type === "success"
                ? "#166534"
                : "#B91C1C",
          }}
        >
          {toast.text}
        </div>
      )}
    </>
  );

  /*
  ==========================================================
  CHARGEMENT
  ==========================================================
  */

  if (loading) {
    return (
      <div style={S.center}>
        <style>
          {GLOBAL_CSS}
        </style>

        <Spinner
          size={36}
          color="#22C55E"
        />

        <p style={S.loadingText}>
          Vérification du profil...
        </p>
      </div>
    );
  }

  /*
  ==========================================================
  COMPTE SUSPENDU
  ==========================================================
  */

  if (
    connected &&
    suspended
  ) {
    return (
      <div
        style={{
          ...S.page,
          background: "#F8FAFC",
        }}
      >
        {overlays}

        <div style={S.column}>
          <div style={S.suspendedCard}>
            <div
              style={S.suspendedIcon}
            >
              <ShieldCheck
                size={26}
                color="#DC2626"
              />
            </div>

            <p
              style={S.suspendedTitle}
            >
              Compte suspendu
            </p>

            <p
              style={S.suspendedText}
            >
              L'accès à votre compte
              est temporairement
              désactivé. Contactez
              l'équipe MARCHIVA pour
              plus d'informations.
            </p>
          </div>

          <LogoutCard
            subtitle="Fermer votre session"
            onClick={() =>
              setDialog("logout")
            }
          />
        </div>
      </div>
    );
  }

  /*
  ==========================================================
  SUPER ADMIN
  ==========================================================
  */

  if (
    connected &&
    role === "super_admin"
  ) {
    const name =
      displayName ||
      email.split("@")[0] ||
      "Propriétaire";

    return (
      <div
        style={{
          ...S.page,
          background: "#F3F4F6",
        }}
      >
        {overlays}

        <div style={S.column}>
          <div style={S.superHero}>
            <div style={S.heroTop}>
              <div style={S.rowCenter}>
                <div
                  style={
                    S.superCrownIcon
                  }
                >
                  <Crown
                    size={18}
                    color="#F59E0B"
                  />
                </div>

                <div>
                  <p
                    style={S.superBrand}
                  >
                    MARCHIVA
                  </p>

                  <p
                    style={
                      S.superBrandSub
                    }
                  >
                    Centre de contrôle
                  </p>
                </div>
              </div>

              <div
                style={
                  S.superOnlineBadge
                }
              >
                <span
                  style={
                    S.superOnlineDot
                  }
                />

                <span
                  style={
                    S.superOnlineText
                  }
                >
                  EN LIGNE
                </span>
              </div>
            </div>

            <button
              type="button"
              className="ms-press"
              aria-label="Modifier la photo de profil"
              style={
                S.superAvatarWrapper
              }
              disabled={avatarLoading}
              onClick={() =>
                setDialog("photo")
              }
            >
              <span
                style={
                  S.superAvatarRing
                }
              >
                {avatarSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarSrc}
                    alt="Photo de profil"
                    style={
                      S.avatarImage
                    }
                  />
                ) : (
                  <span
                    style={
                      S.superAvatarInitials
                    }
                  >
                    {initials}
                  </span>
                )}
              </span>

              <span
                style={
                  S.superCameraBadge
                }
              >
                {avatarLoading ? (
                  <Spinner size={15} />
                ) : (
                  <Camera
                    size={15}
                    color="#FFFFFF"
                    strokeWidth={2.6}
                  />
                )}
              </span>
            </button>

            <p style={S.superName}>
              {name}
            </p>

            <p
              style={
                S.superDescription
              }
            >
              Propriétaire et
              responsable de MARCHIVA
            </p>

            <div
              style={
                S.superOwnerBadge
              }
            >
              <Crown
                size={14}
                color="#92400E"
              />

              <span
                style={
                  S.superOwnerBadgeText
                }
              >
                PROPRIÉTAIRE DE LA PLATEFORME
              </span>
            </div>

            <p
              style={
                S.superPhotoHint
              }
            >
              Appuyez sur la photo
              pour la modifier
            </p>
          </div>

          <div
            style={
              S.superAccountCard
            }
          >
            <div
              style={S.spaceBetween}
            >
              <div>
                <p
                  style={
                    S.superCardTitle
                  }
                >
                  Compte propriétaire
                </p>

                <p
                  style={
                    S.superCardSubtitle
                  }
                >
                  Identité et accès
                  principal
                </p>
              </div>

              <div
                style={
                  S.superCardIcon
                }
              >
                <Crown
                  size={21}
                  color="#F59E0B"
                />
              </div>
            </div>

            <div
              style={
                S.superDivider
              }
            />

            <div
              style={
                S.superInfoRow
              }
            >
              <div
                style={{
                  ...S.superInfoIcon,
                  background: "#F9FAFB",
                }}
              >
                <Mail
                  size={18}
                  color="#64748B"
                />
              </div>

              <div
                style={
                  S.superInfoContent
                }
              >
                <p
                  style={
                    S.superInfoLabel
                  }
                >
                  EMAIL
                </p>

                <p
                  style={
                    S.superInfoValue
                  }
                >
                  {email || "—"}
                </p>
              </div>
            </div>

            <div
              style={
                S.superInfoRow
              }
            >
              <div
                style={{
                  ...S.superInfoIcon,
                  background: "#FFFBEB",
                }}
              >
                <Crown
                  size={18}
                  color="#D97706"
                />
              </div>

              <div
                style={
                  S.superInfoContent
                }
              >
                <p
                  style={
                    S.superInfoLabel
                  }
                >
                  NIVEAU D'ACCÈS
                </p>

                <p
                  style={
                    S.superInfoValue
                  }
                >
                  Contrôle global de
                  la plateforme
                </p>
              </div>
            </div>

            <div
              style={
                S.superInfoRow
              }
            >
              <div
                style={{
                  ...S.superInfoIcon,
                  background: "#F0FDF4",
                }}
              >
                <CheckCircle2
                  size={18}
                  color="#16A34A"
                />
              </div>

              <div
                style={
                  S.superInfoContent
                }
              >
                <p
                  style={
                    S.superInfoLabel
                  }
                >
                  STATUT
                </p>

                <p
                  style={{
                    ...S.superInfoValue,
                    color: "#16A34A",
                  }}
                >
                  Compte Super Admin
                  actif
                </p>
              </div>
            </div>
          </div>

          <div style={S.section}>
            <p
              style={{
                ...S.sectionTitle,
                color: "#111827",
              }}
            >
              Contrôle de la plateforme
            </p>

            <p
              style={{
                ...S.sectionSubtitle,
                color: "#6B7280",
              }}
            >
              Accédez aux fonctions
              de gestion globale.
            </p>

            <button
              type="button"
              className="ms-press"
              style={
                S.superPrimaryAction
              }
              onClick={() =>
                navigate("/admin")
              }
            >
              <span
                style={
                  S.superPrimaryIcon
                }
              >
                <LayoutDashboard
                  size={25}
                  color="#111827"
                />
              </span>

              <span
                style={
                  S.actionContent
                }
              >
                <span
                  style={
                    S.superPrimaryTitle
                  }
                >
                  Dashboard Admin
                </span>

                <span
                  style={
                    S.superPrimaryDescription
                  }
                >
                  Vue globale des
                  boutiques, produits,
                  utilisateurs et
                  activités.
                </span>
              </span>

              <ChevronRight
                size={21}
                color="#111827"
              />
            </button>

            <button
              type="button"
              className="ms-press"
              style={
                S.superSecondaryAction
              }
              onClick={() =>
                navigate(
                  "/admin/settings"
                )
              }
            >
              <span
                style={
                  S.superSecondaryIcon
                }
              >
                <Settings
                  size={23}
                  color="#D97706"
                />
              </span>

              <span
                style={
                  S.actionContent
                }
              >
                <span
                  style={
                    S.superSecondaryTitle
                  }
                >
                  Paramètres plateforme
                </span>

                <span
                  style={
                    S.superSecondaryDescription
                  }
                >
                  Configuration générale
                  et paramètres sensibles.
                </span>
              </span>

              <ChevronRight
                size={21}
                color="#94A3B8"
              />
            </button>
          </div>

          <div
            style={
              S.superPlatformCard
            }
          >
            <div
              style={S.rowCenter}
            >
              <div
                style={
                  S.superPlatformIcon
                }
              >
                <Sparkles
                  size={20}
                  color="#F59E0B"
                />
              </div>

              <div
                style={{
                  marginLeft: 12,
                }}
              >
                <p
                  style={
                    S.superPlatformTitle
                  }
                >
                  MARCHIVA
                </p>

                <p
                  style={
                    S.superPlatformSubtitle
                  }
                >
                  Votre marché en ligne
                  en RDC 🇨🇩
                </p>
              </div>
            </div>

            <div
              style={{
                ...S.superDivider,
                background: "#1F2937",
              }}
            />

            {[
              [
                "Propriétaire",
                name,
                "#F3F4F6",
              ],
              [
                "Rôle",
                "Super Admin",
                "#FBBF24",
              ],
              [
                "Boutique",
                "Aucune requise",
                "#F3F4F6",
              ],
              [
                "Version",
                "1.0.0",
                "#F3F4F6",
              ],
            ].map(
              ([
                label,
                value,
                color,
              ]) => (
                <div
                  key={label}
                  style={
                    S.superPlatformRow
                  }
                >
                  <span
                    style={
                      S.superPlatformLabel
                    }
                  >
                    {label}
                  </span>

                  <span
                    style={{
                      ...S.superPlatformValue,
                      color,
                    }}
                  >
                    {value}
                  </span>
                </div>
              )
            )}
          </div>

          <div style={S.section}>
            <p
              style={{
                ...S.sectionTitle,
                color: "#111827",
              }}
            >
              Informations
            </p>

            <p
              style={{
                ...S.sectionSubtitle,
                color: "#6B7280",
              }}
            >
              Aide et informations
              sur MARCHIVA.
            </p>

            <InfoMenu
              onNavigate={navigate}
            />
          </div>

          <div style={S.section}>
            <LogoutCard
              subtitle="Fermer la session propriétaire"
              onClick={() =>
                setDialog("logout")
              }
            />
          </div>

          <div style={S.footer}>
            <div
              style={{
                ...S.footerLine,
                background: "#F59E0B",
              }}
            />

            <Crown
              size={20}
              color="#D97706"
            />

            <p
              style={{
                ...S.footerBrand,
                marginTop: 6,
              }}
            >
              MARCHIVA
            </p>

            <p style={S.footerText}>
              Espace propriétaire
              de la plateforme
            </p>

            <p style={S.version}>
              Version 1.0.0
            </p>
          </div>
        </div>
      </div>
    );
  }

  /*
  ==========================================================
  ADMIN
  ==========================================================
  */

  if (
    connected &&
    role === "admin"
  ) {
    const name =
      displayName ||
      "Administrateur MARCHIVA";

    return (
      <div
        style={{
          ...S.page,
          background: "#F8FAFC",
        }}
      >
        {overlays}

        <div style={S.column}>
          <div style={S.adminHero}>
            <div style={S.heroTop}>
              <div style={S.rowCenter}>
                <div
                  style={
                    S.adminHeroShield
                  }
                >
                  <ShieldCheck
                    size={18}
                    color="#FFFFFF"
                  />
                </div>

                <div>
                  <p
                    style={
                      S.adminHeroBrand
                    }
                  >
                    MARCHIVA
                  </p>

                  <p
                    style={
                      S.adminHeroBrandSub
                    }
                  >
                    Espace administrateur
                  </p>
                </div>
              </div>

              <div
                style={
                  S.adminHeroStatus
                }
              >
                <span
                  style={
                    S.adminHeroStatusDot
                  }
                />

                <span
                  style={
                    S.adminHeroStatusText
                  }
                >
                  ACTIF
                </span>
              </div>
            </div>

            <button
              type="button"
              className="ms-press"
              aria-label="Modifier la photo de profil"
              style={
                S.adminAvatarContainer
              }
              disabled={avatarLoading}
              onClick={() =>
                setDialog("photo")
              }
            >
              <span
                style={
                  S.adminAvatarOuter
                }
              >
                {avatarSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarSrc}
                    alt="Photo de profil"
                    style={
                      S.avatarImage
                    }
                  />
                ) : (
                  <span
                    style={
                      S.adminAvatarInitial
                    }
                  >
                    {initials}
                  </span>
                )}
              </span>

              <span
                style={
                  S.adminAvatarCamera
                }
              >
                {avatarLoading ? (
                  <Spinner size={15} />
                ) : (
                  <Camera
                    size={15}
                    color="#FFFFFF"
                    strokeWidth={2.6}
                  />
                )}
              </span>
            </button>

            <p
              style={
                S.adminProfileName
              }
            >
              {name}
            </p>

            <p
              style={
                S.adminProfileRole
              }
            >
              Gestionnaire de la
              plateforme
            </p>

            <div
              style={
                S.adminRoleBadge
              }
            >
              <ShieldCheck
                size={14}
                color="#166534"
              />

              <span
                style={
                  S.adminRoleBadgeText
                }
              >
                ADMINISTRATEUR
              </span>
            </div>

            <p
              style={
                S.adminPhotoHint
              }
            >
              Appuyez sur la photo
              pour la modifier
            </p>
          </div>

          <div
            style={
              S.adminAccountCard
            }
          >
            <div
              style={S.spaceBetween}
            >
              <div>
                <p
                  style={
                    S.adminAccountTitle
                  }
                >
                  Mon compte
                </p>

                <p
                  style={
                    S.adminAccountSubtitle
                  }
                >
                  Informations de votre
                  profil administrateur
                </p>
              </div>

              <div
                style={
                  S.adminAccountIcon
                }
              >
                <ShieldCheck
                  size={21}
                  color="#22C55E"
                />
              </div>
            </div>

            <div
              style={
                S.adminDivider
              }
            />

            <div
              style={
                S.adminInfoRow
              }
            >
              <div
                style={
                  S.adminInfoIcon
                }
              >
                <ShieldCheck
                  size={18}
                  color="#22C55E"
                />
              </div>

              <div
                style={
                  S.adminInfoContent
                }
              >
                <p
                  style={
                    S.adminInfoLabel
                  }
                >
                  Fonction
                </p>

                <p
                  style={
                    S.adminInfoValue
                  }
                >
                  Administrateur
                </p>
              </div>
            </div>

            <div
              style={
                S.adminInfoRow
              }
            >
              <div
                style={
                  S.adminInfoIcon
                }
              >
                <Mail
                  size={18}
                  color="#208AEF"
                />
              </div>

              <div
                style={
                  S.adminInfoContent
                }
              >
                <p
                  style={
                    S.adminInfoLabel
                  }
                >
                  Email
                </p>

                <p
                  style={
                    S.adminInfoValue
                  }
                >
                  {email || "—"}
                </p>
              </div>
            </div>

            <div
              style={
                S.adminInfoRow
              }
            >
              <div
                style={
                  S.adminInfoIcon
                }
              >
                <CheckCircle2
                  size={18}
                  color="#16A34A"
                />
              </div>

              <div
                style={
                  S.adminInfoContent
                }
              >
                <p
                  style={
                    S.adminInfoLabel
                  }
                >
                  Statut du compte
                </p>

                <p
                  style={{
                    ...S.adminInfoValue,
                    color: "#16A34A",
                  }}
                >
                  Administrateur actif
                </p>
              </div>
            </div>
          </div>

          <div style={S.section}>
            <div
              style={{
                ...S.spaceBetween,
                marginBottom: 13,
              }}
            >
              <div>
                <p
                  style={{
                    ...S.sectionTitle,
                    color: "#0F172A",
                  }}
                >
                  Administration
                </p>

                <p
                  style={{
                    ...S.sectionSubtitle,
                    color: "#64748B",
                    marginBottom: 0,
                  }}
                >
                  Accédez rapidement
                  à vos outils.
                </p>
              </div>

              <div
                style={
                  S.adminSectionBadge
                }
              >
                <span
                  style={
                    S.adminSectionBadgeText
                  }
                >
                  1
                </span>
              </div>
            </div>

            <button
              type="button"
              className="ms-press"
              style={
                S.adminDashboardCard
              }
              onClick={() =>
                navigate("/admin")
              }
            >
              <span
                style={
                  S.adminDashboardIcon
                }
              >
                <LayoutDashboard
                  size={25}
                  color="#FFFFFF"
                />
              </span>

              <span
                style={
                  S.actionContent
                }
              >
                <span
                  style={
                    S.adminActionTitle
                  }
                >
                  Dashboard Admin
                </span>

                <span
                  style={
                    S.adminActionDescription
                  }
                >
                  Gérer les utilisateurs,
                  boutiques, produits,
                  catégories et
                  notifications.
                </span>

                <span
                  style={
                    S.adminActionStatus
                  }
                >
                  <span
                    style={
                      S.adminActionStatusDot
                    }
                  />

                  <span
                    style={
                      S.adminActionStatusText
                    }
                  >
                    Accès administrateur
                  </span>
                </span>
              </span>

              <ChevronRight
                size={22}
                color="#FFFFFF"
              />
            </button>
          </div>

          <div
            style={
              S.adminSecurityCard
            }
          >
            <div
              style={
                S.adminSecurityIcon
              }
            >
              <ShieldCheck
                size={24}
                color="#16A34A"
              />
            </div>

            <div
              style={{
                flex: 1,
                marginLeft: 11,
              }}
            >
              <div
                style={
                  S.spaceBetween
                }
              >
                <p
                  style={
                    S.adminSecurityTitle
                  }
                >
                  Compte sécurisé
                </p>

                <span
                  style={
                    S.adminSecurityBadge
                  }
                >
                  <span
                    style={
                      S.adminSecurityDot
                    }
                  />

                  <span
                    style={
                      S.adminSecurityBadgeText
                    }
                  >
                    EN LIGNE
                  </span>
                </span>
              </div>

              <p
                style={
                  S.adminSecurityText
                }
              >
                Votre session
                administrateur est active.
                L'accès aux fonctions
                sensibles est vérifié
                automatiquement.
              </p>
            </div>
          </div>

          <div style={S.section}>
            <p
              style={{
                ...S.sectionTitle,
                color: "#0F172A",
              }}
            >
              Informations
            </p>

            <p
              style={{
                ...S.sectionSubtitle,
                color: "#64748B",
              }}
            >
              Aide et informations
              sur MARCHIVA.
            </p>

            <InfoMenu
              onNavigate={navigate}
            />
          </div>

          <div style={S.section}>
            <LogoutCard
              subtitle="Fermer votre session administrateur"
              onClick={() =>
                setDialog("logout")
              }
            />
          </div>

          <div style={S.footer}>
            <div
              style={{
                ...S.footerLine,
                background: "#DCFCE7",
              }}
            />

            <ShieldCheck
              size={18}
              color="#22C55E"
            />

            <p
              style={{
                ...S.footerBrand,
                marginTop: 6,
                fontSize: 14,
              }}
            >
              MARCHIVA 🇨🇩
            </p>

            <p
              style={{
                ...S.footerText,
                fontWeight: 700,
              }}
            >
              Profil administrateur
            </p>

            <p style={S.version}>
              Votre marché en ligne
              en RDC
            </p>
          </div>
        </div>
      </div>
    );
  }

  /*
  ==========================================================
  COMMERÇANT
  ==========================================================
  */

  if (
    connected &&
    hasStore
  ) {
    return (
      <>
        {overlays}
        <div style={{ minHeight: '100vh', background: '#FFFFFF' }}>
          <MerchantProfileView />
        </div>
      </>
    );
  }

  /*
  ==========================================================
  VISITEUR / UTILISATEUR SANS BOUTIQUE
  ==========================================================
  */

  return (
    <div
      style={{
        ...S.page,
        background: "#F8FAFC",
      }}
    >
      {overlays}

      <div
        style={{
          ...S.column,
          paddingTop: 35,
        }}
      >
        <div
          style={
            S.visitorHeader
          }
        >
          <div
            style={
              S.logoContainer
            }
          >
            {/* Placez votre logo dans public/image/logo-marchiva.jpeg */}

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo-marchiva.jpeg"
              alt="MARCHIVA"
              style={S.logo}
            />
          </div>

          <h1
            style={
              S.visitorTitle
            }
          >
            MARCHIVA
          </h1>

          <div
            style={
              S.welcomeBadge
            }
          >
            <Sparkles
              size={15}
              color="#22C55E"
            />

            <span
              style={
                S.welcomeBadgeText
              }
            >
              Bienvenue
            </span>
          </div>

          <p
            style={
              S.visitorDescription
            }
          >
            Votre marché en ligne
            en RDC.
            <br />
            Trouvez des produits et
            développez votre activité
            facilement.
          </p>
        </div>

        <div
          style={{
            marginBottom: 27,
          }}
        >
          <p
            style={{
              ...S.sectionTitle,
              color: "#0F172A",
            }}
          >
            Espace boutique
          </p>

          <p
            style={{
              ...S.sectionSubtitle,
              color: "#64748B",
            }}
          >
            Vous êtes commerçant ?
            Commencez ici.
          </p>

          <button
            type="button"
            className="ms-press"
            style={
              S.createButton
            }
            onClick={() =>
              navigate(
                "/merchant/create-store"
              )
            }
          >
            <span
              style={
                S.createIcon
              }
            >
              <Store
                size={23}
                color="#FFFFFF"
              />
            </span>

            <span
              style={
                S.buttonContent
              }
            >
              <span
                style={
                  S.createTitle
                }
              >
                Créer ma boutique
              </span>

              <span
                style={
                  S.createSubtitle
                }
              >
                Commencer à vendre
                sur MARCHIVA
              </span>
            </span>

            <ChevronRight
              size={22}
              color="#FFFFFF"
            />
          </button>

          <button
            type="button"
            className="ms-press"
            style={
              S.loginButton
            }
            onClick={() =>
              navigate("/auth/login")
            }
          >
            <span
              style={
                S.loginIcon
              }
            >
              <LogIn
                size={22}
                color="#22C55E"
              />
            </span>

            <span
              style={
                S.buttonContent
              }
            >
              <span
                style={
                  S.loginTitle
                }
              >
                Se connecter à ma boutique
              </span>

              <span
                style={
                  S.loginSubtitle
                }
              >
                Accéder à mon espace
                commerçant
              </span>
            </span>

            <ChevronRight
              size={22}
              color="#22C55E"
            />
          </button>
        </div>

        <div style={S.section}>
          <p
            style={{
              ...S.sectionTitle,
              color: "#0F172A",
            }}
          >
            Informations
          </p>

          <p
            style={{
              ...S.sectionSubtitle,
              color: "#64748B",
            }}
          >
            Découvrez MARCHIVA et
            obtenez de l'aide.
          </p>

          <InfoMenu
            onNavigate={navigate}
          />
        </div>

        <div style={S.footer}>
          <p style={S.footerBrand}>
            MARCHIVA
          </p>

          <p style={S.footerText}>
            Votre marché en ligne
            en RDC 🇨🇩
          </p>

          <p style={S.version}>
            Version 1.0.0
          </p>
        </div>
      </div>
    </div>
  );
}

/*
============================================================
CSS GLOBAL
============================================================
*/

const GLOBAL_CSS = `
.ms-press{
  transition:transform .12s ease,opacity .12s ease;
  cursor:pointer;
}

.ms-press:hover{
  opacity:.93;
}

.ms-press:active{
  transform:scale(.985);
}

.ms-press:disabled{
  cursor:default;
  opacity:.7;
  transform:none;
}

.ms-press:focus-visible{
  outline:3px solid #22C55E66;
  outline-offset:2px;
}

@keyframes ms-spin{
  to{
    transform:rotate(360deg);
  }
}

.ms-spin{
  animation:ms-spin .8s linear infinite;
}

@media (prefers-reduced-motion:reduce){
  .ms-spin{
    animation-duration:2s;
  }

  .ms-press{
    transition:none;
  }
}
`;

/*
============================================================
STYLES
============================================================
*/

const reset: Css = {
  border: "none",
  background: "none",
  padding: 0,
  margin: 0,
  font: "inherit",
  textAlign: "left",
  width: "100%",
  display: "flex",
  alignItems: "center",
  color: "inherit",
};

const text: Css = {
  margin: 0,
};

const block: Css = {
  display: "block",
};

const S: Record<string, Css> = {
  /*
  STRUCTURE
  */

  page: {
  minHeight: "100vh",
  width: "100%",
  display: "flex",
  justifyContent: "center",
  fontFamily:
    "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  color: "#0F172A",
  background: "#FFFFFF",
},

  column: {
    width: "100%",
    maxWidth: 560,
    padding: "22px 18px 45px",
    boxSizing: "border-box",
  },

  center: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    background: "#F8FAFC",
    fontFamily:
      "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  },

  loadingText: {
    ...text,
    marginTop: 12,
    fontSize: 14,
    color: "#64748B",
  },

  rowCenter: {
    display: "flex",
    alignItems: "center",
  },

  spaceBetween: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },

  heroTop: {
    width: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },

  section: {
    marginBottom: 22,
  },

  sectionTitle: {
    ...text,
    fontSize: 19,
    fontWeight: 800,
  },

  sectionSubtitle: {
    ...text,
    fontSize: 13,
    marginTop: 4,
    marginBottom: 13,
  },

  actionContent: {
    ...block,
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },

  avatarImage: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
  },

  /*
  MENU
  */

  menuCard: {
    background: "#FFFFFF",
    borderRadius: 20,
    border: "1px solid #E2E8F0",
    overflow: "hidden",
  },

  menuRow: {
    ...reset,
    minHeight: 73,
    padding: "10px 14px",
    boxSizing: "border-box",
  },

  menuIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  menuContent: {
    ...block,
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },

  menuTitle: {
    ...block,
    fontSize: 14,
    fontWeight: 800,
    color: "#1E293B",
  },

  menuDescription: {
    ...block,
    fontSize: 11,
    color: "#64748B",
    marginTop: 3,
    lineHeight: "16px",
  },

  menuSeparator: {
    height: 1,
    background: "#F1F5F9",
    marginLeft: 69,
  },

  /*
  DÉCONNEXION
  */

  logoutButton: {
    ...reset,
    minHeight: 74,
    padding: 13,
    boxSizing: "border-box",
    background: "#FFFFFF",
    borderRadius: 21,
    border: "1px solid #FECACA",
  },

  logoutIcon: {
    width: 45,
    height: 45,
    borderRadius: 14,
    background: "#FEF2F2",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  logoutContent: {
    ...block,
    flex: 1,
    marginLeft: 12,
  },

  logoutTitle: {
    ...block,
    fontSize: 14,
    fontWeight: 900,
    color: "#B91C1C",
  },

  logoutSubtitle: {
    ...block,
    marginTop: 3,
    fontSize: 10,
    color: "#94A3B8",
  },

  /*
  FOOTER
  */

  footer: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    paddingTop: 10,
    paddingBottom: 20,
  },

  footerLine: {
    width: 44,
    height: 3,
    borderRadius: 2,
    marginBottom: 10,
  },

  footerBrand: {
    ...text,
    fontSize: 15,
    fontWeight: 900,
    color: "#0F172A",
  },

  footerText: {
    ...text,
    marginTop: 4,
    fontSize: 11,
    color: "#64748B",
  },

  version: {
    ...text,
    marginTop: 4,
    fontSize: 10,
    color: "#94A3B8",
  },

  /*
  DIALOGUES
  */

  overlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(15,23,42,0.55)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    zIndex: 100,
  },

  dialog: {
    width: "100%",
    maxWidth: 360,
    background: "#FFFFFF",
    borderRadius: 22,
    padding: 20,
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    gap: 8,
    boxShadow:
      "0 18px 40px rgba(0,0,0,0.25)",
  },

  dialogTitle: {
    ...text,
    fontSize: 18,
    fontWeight: 900,
    color: "#0F172A",
  },

  dialogText: {
    ...text,
    fontSize: 13,
    color: "#64748B",
    lineHeight: "19px",
    marginBottom: 6,
  },

  dialogAction: {
    ...reset,
    justifyContent: "center",
    minHeight: 46,
    borderRadius: 14,
    background: "#F8FAFC",
    border: "1px solid #E2E8F0",
    fontSize: 14,
    fontWeight: 800,
    color: "#0F172A",
  },

  dialogCancel: {
    ...reset,
    justifyContent: "center",
    minHeight: 44,
    fontSize: 14,
    fontWeight: 700,
    color: "#64748B",
  },

  toast: {
    position: "fixed",
    left: "50%",
    bottom: 24,
    transform: "translateX(-50%)",
    maxWidth: "calc(100% - 32px)",
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: 700,
    padding: "12px 18px",
    borderRadius: 14,
    boxShadow:
      "0 10px 24px rgba(0,0,0,0.2)",
    zIndex: 110,
  },

  /*
  COMPTE SUSPENDU
  */

  suspendedCard: {
    background: "#FFFFFF",
    border: "1px solid #FECACA",
    borderRadius: 21,
    padding: 22,
    textAlign: "center",
    marginBottom: 16,
    marginTop: 30,
  },

  suspendedIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    background: "#FEF2F2",
    margin: "0 auto 12px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },

  suspendedTitle: {
    ...text,
    fontSize: 18,
    fontWeight: 900,
    color: "#B91C1C",
  },

  suspendedText: {
    ...text,
    marginTop: 8,
    fontSize: 13,
    lineHeight: "19px",
    color: "#64748B",
  },

  /*
  VISITEUR
  */

  visitorHeader: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    marginBottom: 30,
  },

  logoContainer: {
    width: 105,
    height: 105,
    borderRadius: 30,
    background: "#FFFFFF",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 17,
    border: "1px solid #E2E8F0",
    boxShadow:
      "0 5px 12px rgba(0,0,0,0.07)",
  },

  logo: {
    width: 82,
    height: 82,
    objectFit: "contain",
  },

  visitorTitle: {
    ...text,
    fontSize: 28,
    fontWeight: 800,
    color: "#0F172A",
  },

  welcomeBadge: {
    display: "flex",
    alignItems: "center",
    gap: 5,
    background: "#F0FDF4",
    padding: "6px 12px",
    borderRadius: 20,
    marginTop: 10,
    border: "1px solid #BBF7D0",
  },

  welcomeBadgeText: {
    fontSize: 12,
    fontWeight: 700,
    color: "#16A34A",
  },

  visitorDescription: {
    ...text,
    textAlign: "center",
    color: "#64748B",
    fontSize: 14,
    lineHeight: "21px",
    marginTop: 13,
  },

  createButton: {
    ...reset,
    minHeight: 70,
    boxSizing: "border-box",
    background: "#22C55E",
    borderRadius: 18,
    padding: "0 14px",
    marginBottom: 11,
    boxShadow:
      "0 5px 9px rgba(34,197,94,0.18)",
  },

  createIcon: {
    width: 45,
    height: 45,
    borderRadius: 14,
    background:
      "rgba(255,255,255,0.18)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  buttonContent: {
    ...block,
    flex: 1,
    marginLeft: 12,
  },

  createTitle: {
    ...block,
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: 800,
  },

  createSubtitle: {
    ...block,
    color: "rgba(255,255,255,0.85)",
    fontSize: 11,
    marginTop: 3,
  },

  loginButton: {
    ...reset,
    minHeight: 70,
    boxSizing: "border-box",
    background: "#FFFFFF",
    borderRadius: 18,
    padding: "0 14px",
    border: "1.5px solid #BBF7D0",
  },

  loginIcon: {
    width: 45,
    height: 45,
    borderRadius: 14,
    background: "#F0FDF4",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  loginTitle: {
    ...block,
    color: "#0F172A",
    fontSize: 15,
    fontWeight: 800,
  },

  loginSubtitle: {
    ...block,
    color: "#64748B",
    fontSize: 11,
    marginTop: 3,
  },

  /*
  SUPER ADMIN
  */

  superHero: {
    background: "#0B1120",
    borderRadius: 30,
    padding: "17px 18px 25px",
    marginBottom: 18,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    overflow: "hidden",
    border: "1px solid #1F2937",
    boxShadow:
      "0 9px 18px rgba(0,0,0,0.22)",
  },

  superCrownIcon: {
    width: 39,
    height: 39,
    borderRadius: 13,
    background: "#FEF3C7",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 9,
  },

  superBrand: {
    ...text,
    fontSize: 15,
    fontWeight: 900,
    color: "#FFFFFF",
  },

  superBrandSub: {
    ...text,
    marginTop: 2,
    fontSize: 10,
    color: "#9CA3AF",
  },

  superOnlineBadge: {
    display: "flex",
    alignItems: "center",
    padding: "6px 9px",
    borderRadius: 10,
    background: "#111827",
    border: "1px solid #374151",
  },

  superOnlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    background: "#4ADE80",
    marginRight: 5,
  },

  superOnlineText: {
    fontSize: 8,
    fontWeight: 900,
    color: "#86EFAC",
  },

  superAvatarWrapper: {
    ...reset,
    width: "auto",
    marginTop: 27,
    position: "relative",
  },

  superAvatarRing: {
    width: 118,
    height: 118,
    borderRadius: 59,
    background: "#1F2937",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    border: "4px solid #F59E0B",
    boxSizing: "border-box",
    overflow: "hidden",
  },

  superAvatarInitials: {
    fontSize: 35,
    fontWeight: 900,
    color: "#FBBF24",
  },

  superCameraBadge: {
    position: "absolute",
    right: 1,
    bottom: 1,
    width: 34,
    height: 34,
    borderRadius: 12,
    background: "#F59E0B",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    border: "3px solid #0B1120",
    boxSizing: "border-box",
  },

  superName: {
    ...text,
    marginTop: 14,
    fontSize: 23,
    fontWeight: 900,
    color: "#FFFFFF",
    textAlign: "center",
  },

  superDescription: {
    ...text,
    marginTop: 4,
    fontSize: 11,
    color: "#9CA3AF",
    textAlign: "center",
  },

  superOwnerBadge: {
    display: "flex",
    alignItems: "center",
    gap: 5,
    marginTop: 13,
    padding: "7px 13px",
    borderRadius: 20,
    background: "#FEF3C7",
  },

  superOwnerBadgeText: {
    fontSize: 8,
    fontWeight: 900,
    color: "#92400E",
    letterSpacing: 0.45,
  },

  superPhotoHint: {
    ...text,
    marginTop: 10,
    fontSize: 9,
    color: "#6B7280",
  },

  superAccountCard: {
    background: "#FFFFFF",
    borderRadius: 23,
    padding: 17,
    border: "1px solid #E5E7EB",
    marginBottom: 22,
  },

  superCardTitle: {
    ...text,
    fontSize: 18,
    fontWeight: 900,
    color: "#111827",
  },

  superCardSubtitle: {
    ...text,
    fontSize: 11,
    color: "#6B7280",
    marginTop: 4,
  },

  superCardIcon: {
    width: 45,
    height: 45,
    borderRadius: 14,
    background: "#FEF3C7",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  superDivider: {
    height: 1,
    background: "#F3F4F6",
    margin: "15px 0",
  },

  superInfoRow: {
    minHeight: 58,
    display: "flex",
    alignItems: "center",
  },

  superInfoIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  superInfoContent: {
    flex: 1,
    marginLeft: 11,
    minWidth: 0,
  },

  superInfoLabel: {
    ...text,
    fontSize: 9,
    fontWeight: 800,
    color: "#9CA3AF",
    letterSpacing: 0.5,
  },

  superInfoValue: {
    ...text,
    marginTop: 3,
    fontSize: 13,
    fontWeight: 800,
    color: "#1F2937",
    overflowWrap: "anywhere",
  },

  superPrimaryAction: {
    ...reset,
    minHeight: 103,
    boxSizing: "border-box",
    background: "#F59E0B",
    borderRadius: 22,
    padding: 15,
    marginBottom: 11,
    boxShadow:
      "0 6px 10px rgba(217,119,6,0.17)",
  },

  superPrimaryIcon: {
    width: 51,
    height: 51,
    borderRadius: 16,
    background: "#FEF3C7",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  superPrimaryTitle: {
    ...block,
    fontSize: 15,
    fontWeight: 900,
    color: "#111827",
  },

  superPrimaryDescription: {
    ...block,
    marginTop: 4,
    fontSize: 11,
    lineHeight: "16px",
    color: "#78350F",
  },

  superSecondaryAction: {
    ...reset,
    minHeight: 87,
    boxSizing: "border-box",
    background: "#FFFFFF",
    borderRadius: 22,
    padding: 14,
    border: "1px solid #FDE68A",
  },

  superSecondaryIcon: {
    width: 49,
    height: 49,
    borderRadius: 15,
    background: "#FFFBEB",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  superSecondaryTitle: {
    ...block,
    fontSize: 14,
    fontWeight: 900,
    color: "#111827",
  },

  superSecondaryDescription: {
    ...block,
    marginTop: 4,
    fontSize: 11,
    lineHeight: "16px",
    color: "#6B7280",
  },

  superPlatformCard: {
    background: "#111827",
    borderRadius: 23,
    padding: 18,
    marginBottom: 22,
    border: "1px solid #1F2937",
  },

  superPlatformIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    background: "#FEF3C7",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },

  superPlatformTitle: {
    ...text,
    fontSize: 17,
    fontWeight: 900,
    color: "#FFFFFF",
  },

  superPlatformSubtitle: {
    ...text,
    fontSize: 11,
    marginTop: 3,
    color: "#9CA3AF",
  },

  superPlatformRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "8px 0",
    gap: 12,
  },

  superPlatformLabel: {
    fontSize: 12,
    color: "#9CA3AF",
  },

  superPlatformValue: {
    fontSize: 12,
    fontWeight: 700,
    textAlign: "right",
  },

  /*
  ADMIN
  */

  adminHero: {
    background: "#166534",
    borderRadius: 28,
    padding: "17px 18px 23px",
    marginBottom: 18,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    overflow: "hidden",
    boxShadow:
      "0 8px 16px rgba(22,101,52,0.17)",
  },

  adminHeroShield: {
    width: 38,
    height: 38,
    borderRadius: 12,
    background: "#22C55E",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 9,
  },

  adminHeroBrand: {
    ...text,
    fontSize: 15,
    fontWeight: 900,
    color: "#FFFFFF",
  },

  adminHeroBrandSub: {
    ...text,
    marginTop: 2,
    fontSize: 10,
    color: "#BBF7D0",
  },

  adminHeroStatus: {
    display: "flex",
    alignItems: "center",
    padding: "6px 9px",
    borderRadius: 10,
    background:
      "rgba(255,255,255,0.10)",
    border:
      "1px solid rgba(255,255,255,0.10)",
  },

  adminHeroStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    background: "#86EFAC",
    marginRight: 5,
  },

  adminHeroStatusText: {
    fontSize: 8,
    fontWeight: 900,
    color: "#FFFFFF",
  },

  adminAvatarContainer: {
    ...reset,
    width: "auto",
    marginTop: 24,
    position: "relative",
  },

  adminAvatarOuter: {
    width: 104,
    height: 104,
    borderRadius: 32,
    background: "#22C55E",
    border: "4px solid #4ADE80",
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  adminAvatarInitial: {
    fontSize: 42,
    fontWeight: 900,
    color: "#FFFFFF",
  },

  adminAvatarCamera: {
    position: "absolute",
    right: -4,
    bottom: -4,
    width: 32,
    height: 32,
    borderRadius: 11,
    background: "#0F172A",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    border: "2px solid #166534",
    boxSizing: "border-box",
  },

  adminProfileName: {
    ...text,
    marginTop: 14,
    fontSize: 21,
    fontWeight: 900,
    color: "#FFFFFF",
    textAlign: "center",
  },

  adminProfileRole: {
    ...text,
    marginTop: 4,
    fontSize: 11,
    color: "#DCFCE7",
    textAlign: "center",
  },

  adminRoleBadge: {
    display: "flex",
    alignItems: "center",
    gap: 5,
    marginTop: 12,
    padding: "7px 12px",
    borderRadius: 20,
    background: "#DCFCE7",
  },

  adminRoleBadgeText: {
    fontSize: 9,
    fontWeight: 900,
    color: "#166534",
    letterSpacing: 0.4,
  },

  adminPhotoHint: {
    ...text,
    marginTop: 10,
    fontSize: 9,
    color: "#BBF7D0",
  },

  adminAccountCard: {
    background: "#FFFFFF",
    borderRadius: 21,
    padding: 17,
    border: "1px solid #E2E8F0",
    marginBottom: 22,
    boxShadow:
      "0 3px 8px rgba(15,23,42,0.035)",
  },

  adminAccountTitle: {
    ...text,
    fontSize: 18,
    fontWeight: 900,
    color: "#0F172A",
  },

  adminAccountSubtitle: {
    ...text,
    marginTop: 4,
    fontSize: 11,
    color: "#64748B",
  },

  adminAccountIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    background: "#F0FDF4",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  adminDivider: {
    height: 1,
    background: "#F1F5F9",
    margin: "15px 0",
  },

  adminInfoRow: {
    minHeight: 58,
    display: "flex",
    alignItems: "center",
    marginBottom: 4,
  },

  adminInfoIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    background: "#F8FAFC",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  adminInfoContent: {
    flex: 1,
    marginLeft: 11,
    minWidth: 0,
  },

  adminInfoLabel: {
    ...text,
    fontSize: 10,
    fontWeight: 700,
    color: "#94A3B8",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },

  adminInfoValue: {
    ...text,
    marginTop: 3,
    fontSize: 13,
    fontWeight: 800,
    color: "#1E293B",
    overflowWrap: "anywhere",
  },

  adminSectionBadge: {
    minWidth: 29,
    height: 29,
    borderRadius: 10,
    background: "#ECFDF5",
    border: "1px solid #BBF7D0",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },

  adminSectionBadgeText: {
    fontSize: 11,
    fontWeight: 900,
    color: "#16A34A",
  },

  adminDashboardCard: {
    ...reset,
    minHeight: 112,
    boxSizing: "border-box",
    background: "#166534",
    borderRadius: 21,
    padding: 15,
    boxShadow:
      "0 6px 10px rgba(22,101,52,0.14)",
  },

  adminDashboardIcon: {
    width: 51,
    height: 51,
    borderRadius: 16,
    background: "#22C55E",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  adminActionTitle: {
    ...block,
    fontSize: 15,
    fontWeight: 900,
    color: "#FFFFFF",
  },

  adminActionDescription: {
    ...block,
    marginTop: 4,
    fontSize: 11,
    lineHeight: "16px",
    color: "#DCFCE7",
  },

  adminActionStatus: {
    display: "flex",
    alignItems: "center",
    alignSelf: "flex-start",
    marginTop: 8,
  },

  adminActionStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    background: "#86EFAC",
    marginRight: 5,
  },

  adminActionStatusText: {
    fontSize: 9,
    fontWeight: 800,
    color: "#BBF7D0",
  },

  adminSecurityCard: {
    background: "#F0FDF4",
    borderRadius: 21,
    padding: 15,
    display: "flex",
    alignItems: "flex-start",
    border: "1px solid #BBF7D0",
    marginBottom: 22,
  },

  adminSecurityIcon: {
    width: 45,
    height: 45,
    borderRadius: 14,
    background: "#DCFCE7",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  adminSecurityTitle: {
    ...text,
    fontSize: 14,
    fontWeight: 900,
    color: "#166534",
  },

  adminSecurityBadge: {
    display: "flex",
    alignItems: "center",
    padding: "4px 6px",
    borderRadius: 7,
    background: "#DCFCE7",
  },

  adminSecurityDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    background: "#22C55E",
    marginRight: 4,
  },

  adminSecurityBadgeText: {
    fontSize: 7,
    fontWeight: 900,
    color: "#15803D",
  },

  adminSecurityText: {
    ...text,
    marginTop: 5,
    fontSize: 11,
    lineHeight: "17px",
    color: "#15803D",
  },
};
