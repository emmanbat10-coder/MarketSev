"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import Link from "next/link";
import {
  Camera,
  ChevronRight,
  FileText,
  HelpCircle,
  Info,
  LayoutDashboard,
  Loader2,
  LogIn,
  LogOut,
  Mail,
  Settings,
  ShieldCheck,
  Store,
  CheckCircle2,
  type LucideIcon,
} from "lucide-react";

import { supabase } from "../../lib/supabase";
import MerchantProfileView from "../../components/merchant/MerchantProfileView";

/* ---------------------------------- Types --------------------------------- */

type UserRole = "super_admin" | "admin" | "merchant" | null;
type Dialog = null | "photo" | "logout";
type Toast = null | { type: "success" | "error"; text: string };

/* -------------------------------- Constantes ------------------------------ */

const AVATAR_BUCKET = "profile-avatars";
const MAX_FILE_SIZE = 8 * 1024 * 1024;
const SUSPENDED_STATUSES = ["suspended", "blocked", "banned"];

const INFO_ITEMS = [
  { title: "Aide", description: "Questions fréquentes et assistance", href: "/merchant/help", Icon: HelpCircle },
  { title: "Conditions d'utilisation", description: "Consultez les règles de Marchiva", href: "/merchant/terms", Icon: FileText },
  { title: "Politique de confidentialité", description: "La protection de vos données", href: "/merchant/privacy", Icon: ShieldCheck },
  { title: "À propos de Marchiva", description: "La plateforme et sa mission", href: "/merchant/about", Icon: Info },
];

/* --------------------------------- Outils --------------------------------- */

const clean = (value: unknown) => String(value || "").trim().toLowerCase();

function getInitials(name: string, email: string) {
  const parts = (name || email.split("@")[0] || "").trim().split(/[\s._-]+/).filter(Boolean);
  if (!parts.length) return "?";
  const letters = parts.length > 1 ? parts[0][0] + parts[1][0] : parts[0].slice(0, 2);
  return letters.toUpperCase();
}

async function cropToSquareJpeg(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const output = Math.min(side, 800);
  const canvas = document.createElement("canvas");
  canvas.width = output;
  canvas.height = output;

  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas indisponible");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, output, output);
  context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, output, output);
  bitmap.close?.();

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Conversion impossible"))), "image/jpeg", 0.85);
  });
}

/* ------------------------------- Composants ------------------------------- */

function Shell({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen bg-[#f6fbf8] pb-12 text-neutral-900 [color-scheme:only_light]">
      {children}
    </main>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 border-l-4 border-emerald-600 pl-3 text-lg font-extrabold">{title}</h2>
      {children}
    </section>
  );
}

function Row({
  Icon,
  title,
  description,
  href,
  onClick,
  primary = false,
  danger = false,
}: {
  Icon: LucideIcon;
  title: string;
  description: string;
  href?: string;
  onClick?: () => void;
  primary?: boolean;
  danger?: boolean;
}) {
  const box = `flex w-full items-center gap-4 p-4 text-left transition ${
    primary ? "bg-emerald-600 text-white hover:bg-emerald-700" : danger ? "bg-white hover:bg-red-50" : "bg-white hover:bg-emerald-50"
  }`;
  const content = (
    <>
      <span
        className={`flex h-11 w-12 shrink-0 items-center justify-center rounded-xl ${
          primary ? "bg-white text-emerald-700" : danger ? "bg-red-50 text-red-600" : "bg-emerald-50 text-emerald-700"
        }`}
      >
        <Icon size={21} />
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block text-sm font-extrabold ${danger ? "text-red-700" : ""}`}>{title}</span>
        <span className={`mt-0.5 block text-xs ${primary ? "text-emerald-50" : "text-neutral-500"}`}>{description}</span>
      </span>
      <ChevronRight size={19} className="shrink-0 opacity-60" />
    </>
  );

  return href ? (
    <Link href={href} className={box}>{content}</Link>
  ) : (
    <button type="button" onClick={onClick} className={box}>{content}</button>
  );
}

function Card({ children }: { children: ReactNode }) {
  return (
    <div className="divide-y divide-neutral-100 overflow-hidden rounded-2xl border border-neutral-200 bg-white">
      {children}
    </div>
  );
}

function InfoMenu() {
  return (
    <Section title="Informations">
      <Card>
        {INFO_ITEMS.map((item) => <Row key={item.href} {...item} />)}
      </Card>
    </Section>
  );
}

function Modal({ title, text, onClose, children }: { title: string; text: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div onClick={onClose} className="fixed inset-0 z-50 flex items-end justify-center bg-emerald-950/40 p-4 sm:items-center">
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} className="w-full max-w-sm space-y-2 rounded-3xl bg-white p-6 text-neutral-900 shadow-2xl">
        <h2 className="text-lg font-extrabold">{title}</h2>
        <p className="pb-2 text-sm text-neutral-600">{text}</p>
        {children}
        <button type="button" onClick={onClose} className="w-full py-3 text-sm font-bold text-neutral-500">
          Annuler
        </button>
      </div>
    </div>
  );
}

/* ---------------------------------- Page ---------------------------------- */

export default function Profile() {
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [hasStore, setHasStore] = useState(false);
  const [role, setRole] = useState<UserRole>(null);
  const [suspended, setSuspended] = useState(false);
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarVersion, setAvatarVersion] = useState(0);
  const [avatarLoading, setAvatarLoading] = useState(false);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [toast, setToast] = useState<Toast>(null);

  const galleryInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const requestId = useRef(0);

  const resetState = useCallback(() => {
    setConnected(false);
    setHasStore(false);
    setRole(null);
    setSuspended(false);
    setEmail("");
    setDisplayName("");
    setAvatarUrl(null);
  }, []);

  const showError = (text: string) => setToast({ type: "error", text });
  const closeDialog = useCallback(() => setDialog(null), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const checkSession = useCallback(async () => {
    const id = ++requestId.current;
    const isStale = () => id !== requestId.current;

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (isStale()) return;
      if (!session?.user?.id) {
        resetState();
        return;
      }
      const user = session.user;

      const { data: roleData, error: roleError } = await supabase
        .from("roles")
        .select("role, status, is_suspended")
        .eq("user_id", user.id)
        .maybeSingle();
      if (isStale()) return;
      if (roleError) console.error("Erreur rôle :", roleError.message);

      const databaseRole = clean(roleData?.role);
      const isSuspended =
        roleData?.is_suspended === true || SUSPENDED_STATUSES.includes(clean(roleData?.status));

      setConnected(true);
      setEmail(user.email ?? "");
      setSuspended(isSuspended);

      if (isSuspended) {
        setRole(null);
        setHasStore(false);
        setAvatarUrl(null);
        setDisplayName("");
        return;
      }

      if (databaseRole === "super_admin" || databaseRole === "admin") {
        setRole(databaseRole);
        setHasStore(false);

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .maybeSingle();
        if (isStale()) return;
        if (profileError) console.error("Erreur profil :", profileError.message);

        setAvatarUrl(profile?.avatar_url ?? null);
        setDisplayName(String(profile?.full_name ?? profile?.name ?? "").trim());
        return;
      }

      setRole(databaseRole === "merchant" ? "merchant" : null);
      setAvatarUrl(null);
      setDisplayName("");

      const { data: storeData, error: storeError } = await supabase
        .from("stores")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();
      if (isStale()) return;
      if (storeError) console.error("Erreur boutique :", storeError.message);
      setHasStore(!!storeData);
    } catch (error) {
      if (isStale()) return;
      console.error("Erreur profil :", error);
      resetState();
    } finally {
      if (!isStale()) setLoading(false);
    }
  }, [resetState]);

  useEffect(() => {
    void checkSession();

    const { data: listener } = supabase.auth.onAuthStateChange(() => {
      setTimeout(() => void checkSession(), 0);
    });
    const onVisible = () => {
      if (document.visibilityState === "visible") void checkSession();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      listener.subscription.unsubscribe();
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [checkSession]);

  async function signOut() {
    try {
      setLogoutLoading(true);
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      resetState();
    } catch (error) {
      console.error("Erreur déconnexion :", error);
      showError("Impossible de vous déconnecter. Réessayez.");
    } finally {
      setDialog(null);
      setLogoutLoading(false);
    }
  }

  async function uploadAvatar(file: File) {
    try {
      setAvatarLoading(true);

      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user?.id) return showError("Votre session n'est plus active.");
      const userId = session.user.id;

      const { data: roleData, error: roleError } = await supabase
        .from("roles")
        .select("role, status, is_suspended")
        .eq("user_id", userId)
        .maybeSingle();
      if (roleError) return showError("Impossible de vérifier votre rôle.");
      if (roleData?.is_suspended === true || SUSPENDED_STATUSES.includes(clean(roleData?.status))) {
        return showError("Votre compte est suspendu.");
      }
      if (!["admin", "super_admin"].includes(clean(roleData?.role))) {
        return showError("Cette fonction est réservée aux administrateurs.");
      }

      let blob: Blob;
      try {
        blob = await cropToSquareJpeg(file);
      } catch {
        return showError("Format non pris en charge. Utilisez un JPG ou un PNG.");
      }

      const path = `${userId}/avatar.jpg`;
      const { error: uploadError } = await supabase.storage
        .from(AVATAR_BUCKET)
        .upload(path, blob, { contentType: "image/jpeg", upsert: true });
      if (uploadError) return showError("Impossible d'envoyer votre photo.");

      const publicUrl = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(path).data.publicUrl;
      const { data: updated, error: profileError } = await supabase
        .from("profiles")
        .update({ avatar_url: publicUrl })
        .eq("id", userId)
        .select("id");
      if (profileError || !updated?.length) return showError("Impossible d'enregistrer votre photo.");

      setAvatarUrl(publicUrl);
      setAvatarVersion(Date.now());
      setToast({ type: "success", text: "Votre photo de profil a été enregistrée." });
    } catch (error) {
      console.error("Erreur avatar :", error);
      showError("Une erreur est survenue pendant la mise à jour de la photo.");
    } finally {
      setAvatarLoading(false);
    }
  }

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return showError("Veuillez choisir une image.");
    if (file.size > MAX_FILE_SIZE) return showError("L'image est trop lourde (8 Mo maximum).");
    void uploadAvatar(file);
  }

  const isSuperAdmin = role === "super_admin";
  const isAdmin = isSuperAdmin || role === "admin";
  const name = displayName || (isSuperAdmin ? email.split("@")[0] || "Propriétaire" : "Administrateur Marchiva");
  const roleLabel = isSuperAdmin ? "Super Admin" : "Administrateur";

  const logoutCard = (
    <Card>
      <Row Icon={LogOut} title="Se déconnecter" description="Fermer votre session" onClick={() => setDialog("logout")} danger />
    </Card>
  );

  const overlays = (
    <>
      <input ref={galleryInput} type="file" accept="image/*" hidden onChange={handleFile} />
      <input ref={cameraInput} type="file" accept="image/*" capture="user" hidden onChange={handleFile} />

      {dialog === "photo" && (
        <Modal title="Photo de profil" text="Comment souhaitez-vous ajouter votre photo ?" onClose={closeDialog}>
          {[
            { label: "Prendre une photo", input: cameraInput },
            { label: "Choisir dans la galerie", input: galleryInput },
          ].map((action) => (
            <button
              key={action.label}
              type="button"
              onClick={() => {
                setDialog(null);
                action.input.current?.click();
              }}
              className="w-full rounded-xl border border-neutral-200 py-3.5 text-sm font-bold hover:border-emerald-500 hover:bg-emerald-50"
            >
              {action.label}
            </button>
          ))}
        </Modal>
      )}

      {dialog === "logout" && (
        <Modal title="Se déconnecter" text="Voulez-vous vraiment vous déconnecter ?" onClose={() => !logoutLoading && setDialog(null)}>
          <button type="button" onClick={signOut} disabled={logoutLoading} className="flex w-full justify-center rounded-xl bg-red-600 py-3.5 text-sm font-bold text-white disabled:opacity-60">
            {logoutLoading ? <Loader2 size={18} className="animate-spin" /> : "Se déconnecter"}
          </button>
        </Modal>
      )}

      {toast && (
        <div role="status" className={`fixed bottom-6 left-1/2 z-50 w-max max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-xl px-5 py-3 text-sm font-bold text-white shadow-xl ${toast.type === "success" ? "bg-emerald-700" : "bg-red-700"}`}>
          {toast.text}
        </div>
      )}
    </>
  );

  if (loading) {
    return (
      <Shell>
        <div className="mx-auto max-w-xl animate-pulse space-y-4 p-4" aria-busy="true" aria-label="Vérification du profil">
          <div className="h-56 rounded-3xl bg-emerald-100" />
          {[1, 2, 3].map((item) => <div key={item} className="h-20 rounded-2xl bg-emerald-100/60" />)}
        </div>
      </Shell>
    );
  }

  if (connected && suspended) {
    return (
      <Shell>
        {overlays}
        <div className="mx-auto max-w-xl space-y-4 px-4 pt-10">
          <div className="rounded-2xl border border-red-200 bg-white p-8 text-center">
            <ShieldCheck size={40} className="mx-auto text-red-600" />
            <h1 className="mt-3 text-xl font-extrabold text-red-700">Compte suspendu</h1>
            <p className="mt-2 text-sm text-neutral-600">
              L'accès à votre compte est temporairement désactivé. Contactez l'équipe Marchiva.
            </p>
          </div>
          {logoutCard}
        </div>
      </Shell>
    );
  }

  if (connected && isAdmin) {
    return (
      <Shell>
        {overlays}

        <header className="bg-emerald-600 px-4 pb-20 pt-6">
          <div className="mx-auto flex max-w-xl items-center justify-between text-white">
            <span className="text-lg font-extrabold">Marchiva</span>
            <span className="text-sm text-emerald-50">{isSuperAdmin ? "Espace propriétaire" : "Espace administrateur"}</span>
          </div>
        </header>

        <div className="mx-auto max-w-xl space-y-6 px-4">
          <div className="relative -mt-14 rounded-3xl border border-neutral-200 bg-white px-5 pb-6 text-center shadow-xl shadow-emerald-900/10">
            <button type="button" onClick={() => setDialog("photo")} disabled={avatarLoading} aria-label="Modifier la photo de profil" className="relative -mt-12 inline-block">
              <span className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-3xl border-4 border-white bg-emerald-100 text-3xl font-extrabold text-emerald-800 shadow-lg">
                {avatarUrl ? (
                  <img src={`${avatarUrl}?v=${avatarVersion}`} alt="Photo de profil" className="h-full w-full object-cover" />
                ) : (
                  getInitials(displayName, email)
                )}
              </span>
              <span className="absolute -bottom-1 -right-2 flex h-9 w-10 items-center justify-center rounded-xl border-2 border-white bg-emerald-600 text-white">
                {avatarLoading ? <Loader2 size={16} className="animate-spin" /> : <Camera size={16} />}
              </span>
            </button>
            <h1 className="mt-3 break-words text-2xl font-extrabold tracking-tight">{name}</h1>
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800">
              <ShieldCheck size={14} /> {roleLabel}
            </p>
          </div>

          <Section title={isSuperAdmin ? "Contrôle de la plateforme" : "Administration"}>
            <Card>
              <Row Icon={LayoutDashboard} title="Dashboard Admin" description="Utilisateurs, boutiques, produits et activités" href="/admin" primary />
              {isSuperAdmin && (
                <Row Icon={Settings} title="Paramètres plateforme" description="Configuration générale et sensible" href="/admin/settings" />
              )}
            </Card>
          </Section>

          <Section title="Mon compte">
            <Card>
              {[
                { Icon: Mail, label: "E-mail", value: email || "—" },
                { Icon: ShieldCheck, label: "Niveau d'accès", value: isSuperAdmin ? "Contrôle global de la plateforme" : "Administrateur" },
                { Icon: CheckCircle2, label: "Statut", value: "Compte actif" },
              ].map(({ Icon, label, value }) => (
                <div key={label} className="flex items-center gap-4 p-4">
                  <Icon size={20} className="shrink-0 text-emerald-700" />
                  <div className="min-w-0">
                    <p className="text-xs text-neutral-500">{label}</p>
                    <p className="break-words text-sm font-bold">{value}</p>
                  </div>
                </div>
              ))}
            </Card>
          </Section>

          <InfoMenu />
          {logoutCard}
          <p className="text-center text-xs text-neutral-500">Marchiva · Version 1.0.0</p>
        </div>
      </Shell>
    );
  }

  if (connected && hasStore) {
    return (
      <>
        {overlays}
        <div className="min-h-screen bg-white">
          <MerchantProfileView />
        </div>
      </>
    );
  }

  return (
    <Shell>
      {overlays}

      <header className="rounded-b-3xl bg-emerald-600 px-4 pb-10 pt-10 text-center text-white">
        <img src="/logo-marchiva.jpeg" alt="Marchiva" className="mx-auto h-24 w-24 rounded-3xl bg-white object-contain p-2 shadow-lg" />
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight">Bienvenue sur Marchiva</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-emerald-50">
          Trouvez des produits et développez votre activité, en RDC.
        </p>
      </header>

      <div className="mx-auto max-w-xl space-y-6 px-4 pt-6">
        <Section title="Espace boutique">
          <Card>
            <Row Icon={Store} title="Créer ma boutique" description="Commencer à vendre sur Marchiva" href="/merchant/create-store" primary />
            <Row Icon={LogIn} title="Se connecter à ma boutique" description="Accéder à mon espace commerçant" href="/auth/login" />
          </Card>
        </Section>

        <InfoMenu />
        {connected && logoutCard}
        <p className="text-center text-xs text-neutral-500">Marchiva · Version 1.0.0</p>
      </div>
    </Shell>
  );
}