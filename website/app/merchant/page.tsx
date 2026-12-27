"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Store,
  Package,
  Heart,
  Plus,
  MapPin,
  Pencil,
  ExternalLink,
  CreditCard,
  Settings,
  HelpCircle,
  LogOut,
  Loader2,
  AlertTriangle,
  ArrowRight,
  ShoppingBag,
} from "lucide-react";
import { supabase } from "../../lib/supabase";

type Profile = {
  id: string;
  email?: string | null;
  nom?: string | null;
  telephone?: string | null;
  role?: string | null;
};

type StoreData = {
  id: number;
  nom_boutique?: string | null;
  ville?: string | null;
  commune?: string | null;
  quartier?: string | null;
  avenue?: string | null;
  numero_magasin?: string | null;
  whatsapp?: string | null;
  image?: string | null;
  description?: string | null;
  status?: string | null;
  is_active?: boolean | null;
  is_suspended?: boolean | null;
  suspension_reason?: string | null;
  latitude?: number | null;
  longitude?: number | null;
};

type Subscription = {
  id: number;
  plan?: string | null;
  status?: string | null;
  end_date?: string | null;
};

export default function MerchantPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [store, setStore] = useState<StoreData | null>(null);
  const [productCount, setProductCount] = useState(0);
  const [favoriteCount, setFavoriteCount] = useState(0);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/connexion");
        return;
      }

      const { data: profileData } = await supabase
        .from("profiles")
        .select("id, email, nom, telephone, role")
        .eq("id", user.id)
        .maybeSingle();

      setProfile(
        profileData || {
          id: user.id,
          email: user.email,
          role: "merchant",
        }
      );

      const { data: roleData } = await supabase
        .from("roles")
        .select("role, status, is_suspended")
        .eq("user_id", user.id)
        .maybeSingle();

      const role = roleData?.role || profileData?.role || "client";

      if (role === "admin" || role === "super_admin") {
        router.replace("/admin");
        return;
      }

      if (role !== "merchant") {
        router.replace("/profil");
        return;
      }

      const { data: storeData, error: storeError } = await supabase
        .from("stores")
        .select(
          "id, nom_boutique, ville, commune, quartier, avenue, numero_magasin, whatsapp, image, description, status, is_active, is_suspended, suspension_reason, latitude, longitude"
        )
        .eq("user_id", user.id)
        .maybeSingle();

      if (storeError) {
        throw storeError;
      }

      setStore(storeData);

      if (storeData?.id) {
        const { count: products } = await supabase
          .from("products")
          .select("id", { count: "exact", head: true })
          .eq("store_id", storeData.id)
          .eq("disponible", true)
          .eq("status", "active");

        setProductCount(products || 0);
      }

      const { count: favorites } = await supabase
        .from("favorites")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id);

      setFavoriteCount(favorites || 0);

      if (storeData?.id) {
        const { data: subscriptionData } = await supabase
          .from("subscriptions")
          .select("id, plan, status, end_date")
          .eq("store_id", storeData.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        setSubscription(subscriptionData);
      }
    } catch (err) {
      console.error(err);
      setError("Impossible de charger votre espace commerçant.");
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.replace("/connexion");
  }

  function formatDate(value?: string | null) {
    if (!value) return "Non défini";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return date.toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  }

  function getStoreStatus() {
    if (!store) {
      return {
        label: "Aucune boutique",
        className: "bg-slate-100 text-slate-600",
      };
    }

    if (store.is_suspended) {
      return {
        label: "Suspendue",
        className: "bg-red-50 text-red-700",
      };
    }

    if (store.is_active === false || store.status === "inactive") {
      return {
        label: "Inactive",
        className: "bg-amber-50 text-amber-700",
      };
    }

    return {
      label: "Active",
      className: "bg-emerald-50 text-emerald-700",
    };
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50">
        <div className="flex min-h-screen items-center justify-center">
          <div className="flex flex-col items-center gap-3 text-slate-500">
            <Loader2 className="h-9 w-9 animate-spin text-emerald-500" />
            <p className="text-sm">Chargement de votre espace...</p>
          </div>
        </div>
      </main>
    );
  }

  const storeStatus = getStoreStatus();

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link
            href="/"
            className="flex items-center gap-3 text-lg font-extrabold text-slate-950"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500 text-white">
              M
            </span>
            MARCHIVA
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/profil"
              className="hidden rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 sm:block"
            >
              Mon profil
            </Link>

            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Déconnexion</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:py-10">
        <div className="mb-8 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div>
            <p className="mb-2 text-sm font-semibold text-emerald-600">
              Espace commerçant
            </p>

            <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
              Bonjour{profile?.nom ? `, ${profile.nom}` : ""} 👋
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
              Gérez votre boutique, vos produits et votre présence sur
              MARCHIVA depuis un seul espace.
            </p>
          </div>

          {store ? (
            <Link
              href={`/boutiques/${store.id}`}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-600"
            >
              Voir ma boutique
              <ExternalLink className="h-4 w-4" />
            </Link>
          ) : (
            <Link
              href="/merchant/create-store"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-600"
            >
              <Plus className="h-4 w-4" />
              Créer ma boutique
            </Link>
          )}
        </div>

        {error && (
          <div className="mb-6 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {!store ? (
          <section className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm sm:p-12">
            <div className="mx-auto max-w-xl text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50">
                <Store className="h-8 w-8 text-emerald-600" />
              </div>

              <h2 className="mt-6 text-2xl font-extrabold text-slate-950">
                Votre boutique n&apos;est pas encore créée
              </h2>

              <p className="mt-3 text-sm leading-6 text-slate-500">
                Créez votre boutique MARCHIVA pour présenter vos produits
                aux clients et commencer à développer votre activité.
              </p>

              <Link
                href="/merchant/create-store"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-bold text-white transition hover:bg-emerald-600"
              >
                Créer ma boutique
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </section>
        ) : (
          <>
            {store.is_suspended && (
              <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-5">
                <div className="flex gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100">
                    <AlertTriangle className="h-5 w-5 text-red-600" />
                  </div>

                  <div>
                    <h2 className="font-bold text-red-800">
                      Votre boutique est suspendue
                    </h2>

                    <p className="mt-1 text-sm leading-6 text-red-700">
                      {store.suspension_reason ||
                        "Votre boutique est actuellement suspendue. Contactez l'administration pour plus d'informations."}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <section className="mb-6 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
              <div className="relative h-40 bg-gradient-to-r from-emerald-600 to-green-400 sm:h-48">
                {store.image && (
                  <img
                    src={store.image}
                    alt={store.nom_boutique || "Boutique"}
                    className="absolute inset-0 h-full w-full object-cover opacity-40"
                  />
                )}

                <div className="absolute inset-0 bg-black/10" />
              </div>

              <div className="relative px-5 pb-6 sm:px-8">
                <div className="-mt-12 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
                    <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-white shadow-lg">
                      {store.image ? (
                        <img
                          src={store.image}
                          alt={store.nom_boutique || "Boutique"}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Store className="h-9 w-9 text-emerald-500" />
                      )}
                    </div>

                    <div className="pb-1">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${storeStatus.className}`}
                        >
                          {storeStatus.label}
                        </span>
                      </div>

                      <h2 className="text-2xl font-extrabold text-slate-950">
                        {store.nom_boutique || "Ma boutique"}
                      </h2>

                      <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                        <MapPin className="h-4 w-4" />
                        {[store.quartier, store.commune, store.ville]
                          .filter(Boolean)
                          .join(", ") || "Localisation non renseignée"}
                      </p>
                    </div>
                  </div>

                  <Link
                    href="/profil/modifier"
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
                  >
                    <Pencil className="h-4 w-4" />
                    Modifier
                  </Link>
                </div>

                {store.description && (
                  <p className="mt-6 max-w-3xl text-sm leading-6 text-slate-500">
                    {store.description}
                  </p>
                )}
              </div>
            </section>

            <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50">
                    <Package className="h-5 w-5 text-emerald-600" />
                  </div>

                  <Link
                    href="/marchand/produits"
                    className="text-slate-300 transition hover:text-emerald-500"
                  >
                    <ArrowRight className="h-5 w-5" />
                  </Link>
                </div>

                <p className="mt-4 text-3xl font-extrabold text-slate-950">
                  {productCount}
                </p>

                <p className="mt-1 text-sm text-slate-500">
                  Produits actifs
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50">
                  <Heart className="h-5 w-5 text-rose-500" />
                </div>

                <p className="mt-4 text-3xl font-extrabold text-slate-950">
                  {favoriteCount}
                </p>

                <p className="mt-1 text-sm text-slate-500">
                  Favoris enregistrés
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:col-span-2 lg:col-span-1">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50">
                  <Store className="h-5 w-5 text-blue-600" />
                </div>

                <p className="mt-4 text-lg font-extrabold text-slate-950">
                  {store.ville || "Non renseignée"}
                </p>

                <p className="mt-1 text-sm text-slate-500">
                  Ville de la boutique
                </p>
              </div>
            </section>

            <div className="grid gap-6 lg:grid-cols-3">
              <section className="lg:col-span-2">
                <div className="mb-4">
                  <h2 className="text-xl font-extrabold text-slate-950">
                    Actions rapides
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Les outils essentiels pour gérer votre activité.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Link
                    href="/marchand/produits/nouveau"
                    className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50">
                      <Plus className="h-6 w-6 text-emerald-600" />
                    </div>

                    <div className="flex-1">
                      <p className="font-bold text-slate-900">
                        Ajouter un produit
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Publier un nouveau produit
                      </p>
                    </div>

                    <ArrowRight className="h-5 w-5 text-slate-300 transition group-hover:translate-x-1 group-hover:text-emerald-500" />
                  </Link>

                  <Link
                    href="/marchand/produits"
                    className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50">
                      <ShoppingBag className="h-6 w-6 text-blue-600" />
                    </div>

                    <div className="flex-1">
                      <p className="font-bold text-slate-900">
                        Mes produits
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Gérer les produits publiés
                      </p>
                    </div>

                    <ArrowRight className="h-5 w-5 text-slate-300 transition group-hover:translate-x-1 group-hover:text-emerald-500" />
                  </Link>

                  <Link
                    href={`/boutiques/${store.id}`}
                    className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-50">
                      <Store className="h-6 w-6 text-violet-600" />
                    </div>

                    <div className="flex-1">
                      <p className="font-bold text-slate-900">
                        Ma boutique
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Voir la page publique
                      </p>
                    </div>

                    <ArrowRight className="h-5 w-5 text-slate-300 transition group-hover:translate-x-1 group-hover:text-emerald-500" />
                  </Link>

                  <Link
                    href="/profil/modifier"
                    className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-50">
                      <Pencil className="h-6 w-6 text-amber-600" />
                    </div>

                    <div className="flex-1">
                      <p className="font-bold text-slate-900">
                        Modifier ma boutique
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Informations et image
                      </p>
                    </div>

                    <ArrowRight className="h-5 w-5 text-slate-300 transition group-hover:translate-x-1 group-hover:text-emerald-500" />
                  </Link>
                </div>
              </section>

              <aside className="space-y-6">
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50">
                      <CreditCard className="h-5 w-5 text-emerald-600" />
                    </div>

                    <div>
                      <h2 className="font-extrabold text-slate-950">
                        Abonnement
                      </h2>
                      <p className="text-xs text-slate-500">
                        Statut de votre boutique
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 rounded-xl bg-slate-50 p-4">
                    <p className="text-sm font-bold text-slate-900">
                      {subscription?.plan || "Aucun abonnement"}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {subscription?.status || "Non actif"}
                    </p>

                    {subscription?.end_date && (
                      <p className="mt-3 text-xs text-slate-500">
                        Expire le {formatDate(subscription.end_date)}
                      </p>
                    )}
                  </div>

                  <Link
                    href="/merchant/subscription"
                    className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
                  >
                    Gérer l&apos;abonnement
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h2 className="font-extrabold text-slate-950">
                    Accès rapides
                  </h2>

                  <div className="mt-4 space-y-1">
                    <Link
                      href="/profil/parametres"
                      className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-emerald-700"
                    >
                      <Settings className="h-4 w-4" />
                      Paramètres
                      <ArrowRight className="ml-auto h-4 w-4 text-slate-300" />
                    </Link>

                    <Link
                      href="/profil/aide"
                      className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-emerald-700"
                    >
                      <HelpCircle className="h-4 w-4" />
                      Centre d&apos;aide
                      <ArrowRight className="ml-auto h-4 w-4 text-slate-300" />
                    </Link>

                    <Link
                      href="/profil"
                      className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-emerald-700"
                    >
                      <Heart className="h-4 w-4" />
                      Mon profil
                      <ArrowRight className="ml-auto h-4 w-4 text-slate-300" />
                    </Link>
                  </div>
                </section>
              </aside>
            </div>
          </>
        )}

        <footer className="mt-10 border-t border-slate-200 pt-6">
          <div className="flex flex-col gap-2 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
            <p>MARCHIVA — Espace commerçant</p>
            <p>© {new Date().getFullYear()} MARCHIVA</p>
          </div>
        </footer>
      </div>
    </main>
  );
}
