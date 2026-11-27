"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Plus,
  Package,
  Pencil,
  Eye,
  EyeOff,
  Loader2,
  Store,
  Search,
  Trash2,
  AlertCircle,
} from "lucide-react";
import { supabase } from "../../../lib/supabase";

type Product = {
  id: number;
  store_id: number | null;
  nom: string | null;
  prix: number | null;
  prix_cdf: number | null;
  monnaie: string | null;
  categorie: string | null;
  description: string | null;
  image1: string | null;
  disponible: boolean | null;
  status: string | null;
};

type StoreData = {
  id: number;
  nom_boutique: string | null;
};

function formatPrice(product: Product) {
  if (product.monnaie === "BOTH") {
    const usd =
      product.prix !== null && product.prix !== undefined
        ? `${Number(product.prix).toLocaleString("fr-FR")} $`
        : "";

    const cdf =
      product.prix_cdf !== null && product.prix_cdf !== undefined
        ? `${Number(product.prix_cdf).toLocaleString("fr-FR")} CDF`
        : "";

    if (usd && cdf) return `${usd} / ${cdf}`;
    return usd || cdf || "Prix non renseigné";
  }

  if (product.monnaie === "USD") {
    return product.prix !== null && product.prix !== undefined
      ? `${Number(product.prix).toLocaleString("fr-FR")} $`
      : "Prix non renseigné";
  }

  if (product.monnaie === "CDF") {
    return product.prix_cdf !== null && product.prix_cdf !== undefined
      ? `${Number(product.prix_cdf).toLocaleString("fr-FR")} CDF`
      : "Prix non renseigné";
  }

  if (product.prix !== null && product.prix !== undefined) {
    return `${Number(product.prix).toLocaleString("fr-FR")} $`;
  }

  if (product.prix_cdf !== null && product.prix_cdf !== undefined) {
    return `${Number(product.prix_cdf).toLocaleString("fr-FR")} CDF`;
  }

  return "Prix non renseigné";
}

export default function MarchandProduitsPage() {
  const [store, setStore] = useState<StoreData | null>(null);
  const [products, setProducts] = useState<Product[]>([]);

  const [loading, setLoading] = useState(true);
  const [changingId, setChangingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<
    "all" | "active" | "inactive"
  >("all");

  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    loadProducts();
  }, []);

  async function loadProducts() {
    setLoading(true);
    setErrorMessage("");

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      window.location.href = "/connexion";
      return;
    }

    const { data: storeData, error: storeError } = await supabase
      .from("stores")
      .select("id, nom_boutique")
      .eq("user_id", user.id)
      .maybeSingle();

    if (storeError) {
      console.error("Erreur boutique :", storeError);
      setErrorMessage(
        "Impossible de récupérer votre boutique."
      );
      setLoading(false);
      return;
    }

    if (!storeData) {
      setErrorMessage(
        "Aucune boutique n'est associée à votre compte."
      );
      setLoading(false);
      return;
    }

    setStore(storeData as StoreData);

    const { data: productData, error: productsError } =
      await supabase
        .from("products")
        .select(
          "id, store_id, nom, prix, prix_cdf, monnaie, categorie, description, image1, disponible, status"
        )
        .eq("store_id", storeData.id)
        .order("id", { ascending: false });

    if (productsError) {
      console.error("Erreur produits :", productsError);
      setErrorMessage(
        "Impossible de récupérer vos produits."
      );
      setLoading(false);
      return;
    }

    setProducts((productData ?? []) as Product[]);
    setLoading(false);
  }

  async function toggleAvailability(product: Product) {
    setChangingId(product.id);
    setErrorMessage("");

    const newValue = product.disponible !== true;

    const { error } = await supabase
      .from("products")
      .update({
        disponible: newValue,
      })
      .eq("id", product.id)
      .eq("store_id", product.store_id);

    if (error) {
      console.error("Erreur disponibilité :", error);
      setErrorMessage(
        "Impossible de modifier la disponibilité du produit."
      );
      setChangingId(null);
      return;
    }

    setProducts((current) =>
      current.map((item) =>
        item.id === product.id
          ? {
              ...item,
              disponible: newValue,
            }
          : item
      )
    );

    setChangingId(null);
  }

  async function deleteProduct(product: Product) {
    const confirmed = window.confirm(
      `Voulez-vous vraiment supprimer « ${
        product.nom || "ce produit"
      } » ?`
    );

    if (!confirmed) return;

    setDeletingId(product.id);
    setErrorMessage("");

    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", product.id)
      .eq("store_id", product.store_id);

    if (error) {
      console.error("Erreur suppression produit :", error);
      setErrorMessage(
        "Impossible de supprimer ce produit."
      );
      setDeletingId(null);
      return;
    }

    setProducts((current) =>
      current.filter((item) => item.id !== product.id)
    );

    setDeletingId(null);
  }

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return products.filter((product) => {
      const matchesSearch =
        !query ||
        product.nom?.toLowerCase().includes(query) ||
        product.categorie?.toLowerCase().includes(query) ||
        product.description?.toLowerCase().includes(query);

      const isActive =
        product.disponible === true &&
        product.status === "active";

      const matchesFilter =
        filter === "all" ||
        (filter === "active" && isActive) ||
        (filter === "inactive" && !isActive);

      return matchesSearch && matchesFilter;
    });
  }, [products, search, filter]);

  const activeCount = products.filter(
    (product) =>
      product.disponible === true &&
      product.status === "active"
  ).length;

  const inactiveCount = products.length - activeCount;

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <Loader2
            size={38}
            className="animate-spin text-green-500"
          />
          <p className="font-medium text-slate-500">
            Chargement de vos produits...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6">
          <div className="flex items-center gap-4">
            <Link
              href="/marchand"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition hover:bg-slate-200"
            >
              <ArrowLeft size={20} />
            </Link>

            <div>
              <div className="text-sm font-black tracking-wider text-green-600">
                MARCHIVA
              </div>

              <h1 className="text-2xl font-black text-slate-900">
                Mes produits
              </h1>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-8 flex flex-col gap-5 rounded-3xl bg-gradient-to-r from-green-500 to-blue-600 p-6 text-white shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-white/80">
              <Store size={17} />
              {store?.nom_boutique || "Ma boutique"}
            </div>

            <h2 className="mt-2 text-2xl font-black">
              Gestion de mes produits
            </h2>

            <p className="mt-1 text-sm text-white/85">
              Ajoutez, modifiez et gérez les produits de votre boutique.
            </p>
          </div>

          <Link
            href="/marchand/produits/nouveau"
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3.5 font-black text-green-600 shadow-sm transition hover:bg-slate-50"
          >
            <Plus size={21} />
            Ajouter un produit
          </Link>
        </div>

        {errorMessage && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700">
            <AlertCircle
              size={21}
              className="mt-0.5 shrink-0"
            />
            <p className="font-medium">{errorMessage}</p>
          </div>
        )}

        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Total
                </p>
                <p className="mt-1 text-3xl font-black text-slate-900">
                  {products.length}
                </p>
              </div>

              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                <Package size={24} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Actifs
                </p>
                <p className="mt-1 text-3xl font-black text-green-600">
                  {activeCount}
                </p>
              </div>

              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-100 text-green-600">
                <Eye size={24} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Inactifs
                </p>
                <p className="mt-1 text-3xl font-black text-slate-500">
                  {inactiveCount}
                </p>
              </div>

              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                <EyeOff size={24} />
              </div>
            </div>
          </div>
        </div>

        <section className="rounded-3xl bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-md">
              <Search
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un produit..."
                className="w-full rounded-2xl border border-slate-200 py-3.5 pl-11 pr-4 outline-none transition focus:border-green-500 focus:ring-4 focus:ring-green-100"
              />
            </div>

            <div className="flex rounded-2xl bg-slate-100 p-1">
              <button
                onClick={() => setFilter("all")}
                className={`rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                  filter === "all"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                Tous
              </button>

              <button
                onClick={() => setFilter("active")}
                className={`rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                  filter === "active"
                    ? "bg-white text-green-600 shadow-sm"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                Actifs
              </button>

              <button
                onClick={() => setFilter("inactive")}
                className={`rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                  filter === "inactive"
                    ? "bg-white text-slate-700 shadow-sm"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                Inactifs
              </button>
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="rounded-3xl bg-slate-50 px-6 py-14 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-200 text-slate-500">
                <Package size={30} />
              </div>

              <h3 className="mt-5 text-xl font-black text-slate-900">
                {products.length === 0
                  ? "Aucun produit"
                  : "Aucun résultat"}
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
                {products.length === 0
                  ? "Vous n'avez pas encore ajouté de produit à votre boutique."
                  : "Aucun produit ne correspond à votre recherche ou au filtre sélectionné."}
              </p>

              {products.length === 0 && (
                <Link
                  href="/marchand/produits/nouveau"
                  className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-green-500 px-6 py-3.5 font-black text-white transition hover:bg-green-600"
                >
                  <Plus size={20} />
                  Ajouter mon premier produit
                </Link>
              )}
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((product) => {
                const isActive =
                  product.disponible === true &&
                  product.status === "active";

                const isChanging =
                  changingId === product.id;

                const isDeleting =
                  deletingId === product.id;

                return (
                  <article
                    key={product.id}
                    className="overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <div className="relative aspect-[4/3] bg-slate-100">
                      {product.image1 ? (
                        <img
                          src={product.image1}
                          alt={product.nom || "Produit"}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-slate-400">
                          <Package size={48} />
                        </div>
                      )}

                      <div className="absolute left-3 top-3">
                        <span
                          className={`rounded-full px-3 py-1.5 text-xs font-black ${
                            isActive
                              ? "bg-green-500 text-white"
                              : "bg-slate-700 text-white"
                          }`}
                        >
                          {isActive ? "Actif" : "Inactif"}
                        </span>
                      </div>
                    </div>

                    <div className="p-5">
                      <p className="text-xs font-bold uppercase tracking-wide text-green-600">
                        {product.categorie || "Produit"}
                      </p>

                      <h3 className="mt-1 line-clamp-2 text-lg font-black text-slate-900">
                        {product.nom || "Produit sans nom"}
                      </h3>

                      <p className="mt-2 font-black text-slate-900">
                        {formatPrice(product)}
                      </p>

                      {product.description && (
                        <p className="mt-2 line-clamp-2 text-sm text-slate-500">
                          {product.description}
                        </p>
                      )}

                      <div className="mt-5 grid grid-cols-2 gap-2">
                        <Link
                          href={`/marchand/produits/${product.id}`}
                          className="flex items-center justify-center gap-2 rounded-xl bg-blue-50 px-3 py-2.5 text-sm font-bold text-blue-600 transition hover:bg-blue-100"
                        >
                          <Pencil size={17} />
                          Modifier
                        </Link>

                        <button
                          onClick={() =>
                            toggleAvailability(product)
                          }
                          disabled={isChanging || isDeleting}
                          className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold transition disabled:opacity-50 ${
                            isActive
                              ? "bg-amber-50 text-amber-600 hover:bg-amber-100"
                              : "bg-green-50 text-green-600 hover:bg-green-100"
                          }`}
                        >
                          {isChanging ? (
                            <Loader2
                              size={17}
                              className="animate-spin"
                            />
                          ) : isActive ? (
                            <>
                              <EyeOff size={17} />
                              Masquer
                            </>
                          ) : (
                            <>
                              <Eye size={17} />
                              Activer
                            </>
                          )}
                        </button>
                      </div>

                      <button
                        onClick={() => deleteProduct(product)}
                        disabled={isDeleting || isChanging}
                        className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-red-50 px-3 py-2.5 text-sm font-bold text-red-600 transition hover:bg-red-100 disabled:opacity-50"
                      >
                        {isDeleting ? (
                          <>
                            <Loader2
                              size={17}
                              className="animate-spin"
                            />
                            Suppression...
                          </>
                        ) : (
                          <>
                            <Trash2 size={17} />
                            Supprimer
                          </>
                        )}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}