"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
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

type StoreData = { id: number; nom_boutique: string | null };
type Filter = "all" | "active" | "inactive";

const isActive = (product: Product) => product.disponible === true && product.status === "active";

function formatPrice(product: Product) {
  const format = (value: number | null, unit: string) =>
    value !== null && value !== undefined ? `${Number(value).toLocaleString("fr-FR")} ${unit}` : "";
  const usd = format(product.prix, "$");
  const cdf = format(product.prix_cdf, "FC");

  let result = usd || cdf;
  if (product.monnaie === "BOTH") result = [usd, cdf].filter(Boolean).join(" / ");
  else if (product.monnaie === "USD") result = usd;
  else if (product.monnaie === "CDF") result = cdf;

  return result || "Prix non renseigné";
}

function getImage(value: string | null) {
  const raw = (value || "").trim();
  if (!raw || /^(https?:|data:|blob:)/i.test(raw) || raw.startsWith("/")) return raw;
  return supabase.storage.from("products").getPublicUrl(raw.replace(/^products\//i, "")).data.publicUrl;
}

function ProductCard({
  product,
  changing,
  deleting,
  onToggle,
  onDelete,
}: {
  product: Product;
  changing: boolean;
  deleting: boolean;
  onToggle: (product: Product) => void;
  onDelete: (product: Product) => void;
}) {
  const [failed, setFailed] = useState(false);
  const image = getImage(product.image1);
  const name = product.nom || "Produit sans nom";
  const visible = product.disponible === true;
  const busy = changing || deleting;
  const badge = isActive(product) ? "Actif" : visible ? "Non publié" : "Masqué";

  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white transition hover:border-emerald-500 hover:shadow-xl hover:shadow-emerald-900/10">
      <div className="relative aspect-[4/3] border-b border-neutral-100 bg-emerald-50">
        {image && !failed ? (
          <img
            src={image}
            alt={name}
            loading="lazy"
            decoding="async"
            onError={() => setFailed(true)}
            className="h-full w-full bg-white object-contain p-2"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-emerald-700">
            <Package size={42} strokeWidth={1.5} />
          </div>
        )}
        <span
          className={`absolute left-3 top-3 rounded-lg px-2.5 py-1 text-xs font-bold ${
            isActive(product) ? "bg-emerald-600 text-white" : "bg-neutral-200 text-neutral-800"
          }`}
        >
          {badge}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-semibold text-neutral-500">{product.categorie || "Produit"}</p>
        <h3 className="mt-1 line-clamp-2 text-base font-extrabold leading-5">{name}</h3>
        <p className="mt-2 text-lg font-extrabold text-emerald-700">{formatPrice(product)}</p>
        {product.description && (
          <p className="mt-1 line-clamp-2 text-sm text-neutral-600">{product.description}</p>
        )}

        <div className="mt-auto flex gap-2 pt-4">
          <Link
            href={`/marchand/produits/${product.id}`}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
          >
            <Pencil size={16} /> Modifier
          </Link>
          <button
            type="button"
            onClick={() => onToggle(product)}
            disabled={busy}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-neutral-200 py-2.5 text-sm font-bold hover:border-emerald-500 disabled:opacity-50"
          >
            {changing ? <Loader2 size={16} className="animate-spin" /> : visible ? <EyeOff size={16} /> : <Eye size={16} />}
            {visible ? "Masquer" : "Activer"}
          </button>
          <button
            type="button"
            onClick={() => onDelete(product)}
            disabled={busy}
            aria-label={`Supprimer ${name}`}
            className="flex w-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600 hover:bg-red-100 disabled:opacity-50"
          >
            {deleting ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
          </button>
        </div>
      </div>
    </article>
  );
}

export default function MarchandProduitsPage() {
  const [store, setStore] = useState<StoreData | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [changingId, setChangingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [errorMessage, setErrorMessage] = useState("");
  const [loadFailed, setLoadFailed] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");
    setLoadFailed(false);

    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) {
        window.location.href = "/connexion";
        return;
      }

      const { data: storeData, error: storeError } = await supabase
        .from("stores")
        .select("id, nom_boutique")
        .eq("user_id", user.id)
        .maybeSingle();

      if (storeError) throw storeError;
      if (!storeData) {
        setErrorMessage("Aucune boutique n'est associée à votre compte.");
        return;
      }
      setStore(storeData as StoreData);

      const { data, error } = await supabase
        .from("products")
        .select("id, store_id, nom, prix, prix_cdf, monnaie, categorie, description, image1, disponible, status")
        .eq("store_id", storeData.id)
        .order("id", { ascending: false });

      if (error) throw error;
      setProducts((data ?? []) as Product[]);
    } catch (error) {
      console.error("Erreur chargement :", error);
      setErrorMessage("Impossible de charger vos données. Vérifiez votre connexion.");
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  async function toggleAvailability(product: Product) {
    setChangingId(product.id);
    setErrorMessage("");
    const newValue = product.disponible !== true;

    const { data, error } = await supabase
      .from("products")
      .update({ disponible: newValue })
      .eq("id", product.id)
      .eq("store_id", product.store_id)
      .select("id");

    if (error || !data?.length) {
      console.error("Erreur disponibilité :", error);
      setErrorMessage("Impossible de modifier la disponibilité du produit.");
    } else {
      setProducts((current) =>
        current.map((item) => (item.id === product.id ? { ...item, disponible: newValue } : item))
      );
    }
    setChangingId(null);
  }

  async function deleteProduct(product: Product) {
    if (!window.confirm(`Voulez-vous vraiment supprimer « ${product.nom || "ce produit"} » ?`)) return;
    setDeletingId(product.id);
    setErrorMessage("");

    const { data, error } = await supabase
      .from("products")
      .delete()
      .eq("id", product.id)
      .eq("store_id", product.store_id)
      .select("id");

    if (error || !data?.length) {
      console.error("Erreur suppression produit :", error);
      setErrorMessage("Impossible de supprimer ce produit.");
    } else {
      setProducts((current) => current.filter((item) => item.id !== product.id));
    }
    setDeletingId(null);
  }

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((product) => {
      const matchesSearch =
        !query ||
        [product.nom, product.categorie, product.description].some((v) => v?.toLowerCase().includes(query));
      const matchesFilter = filter === "all" || (filter === "active") === isActive(product);
      return matchesSearch && matchesFilter;
    });
  }, [products, search, filter]);

  const activeCount = products.filter(isActive).length;
  const tabs: { key: Filter; label: string; count: number }[] = [
    { key: "all", label: "Tous", count: products.length },
    { key: "active", label: "Actifs", count: activeCount },
    { key: "inactive", label: "Inactifs", count: products.length - activeCount },
  ];
  const grid = "grid gap-4 sm:grid-cols-2 lg:grid-cols-3";

  return (
    <main className="min-h-screen bg-[#f6fbf8] pb-12 text-neutral-900 [color-scheme:only_light]">
      <header className="rounded-b-3xl bg-emerald-600 px-4 pb-6 pt-6">
        <div className="mx-auto max-w-6xl">
          <div className="flex items-center gap-3">
            <Link href="/marchand" aria-label="Retour" className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-emerald-800">
              <ArrowLeft size={20} />
            </Link>
            <span className="text-lg font-extrabold text-white">Marchiva</span>
          </div>
          <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-white">Mes produits</h1>
              <p className="mt-1 text-sm text-emerald-50">{store?.nom_boutique || "Ma boutique"}</p>
            </div>
            <Link href="/marchand/produits/nouveau" className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-emerald-800 shadow-lg">
              <Plus size={19} /> Ajouter un produit
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 pt-5">
        {errorMessage && (
          <div role="alert" className="mb-4 flex items-center gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-800">
            <AlertCircle size={20} className="shrink-0" />
            <p className="flex-1 font-semibold">{errorMessage}</p>
            {loadFailed && (
              <button type="button" onClick={() => void loadProducts()} className="flex shrink-0 items-center gap-1.5 font-bold">
                <RefreshCw size={15} /> Réessayer
              </button>
            )}
          </div>
        )}

        <div className="mb-4 grid grid-cols-3 gap-2 sm:gap-3">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              aria-pressed={filter === tab.key}
              className={`rounded-2xl border p-3 text-left sm:p-4 ${
                filter === tab.key ? "border-emerald-600 bg-emerald-50" : "border-neutral-200 bg-white"
              }`}
            >
              <span className="block text-2xl font-extrabold tabular-nums text-emerald-800 sm:text-3xl">{tab.count}</span>
              <span className="text-sm font-bold text-neutral-700">{tab.label}</span>
            </button>
          ))}
        </div>

        <div className="mb-5 flex items-center gap-2 rounded-xl border-2 border-emerald-600/20 bg-white px-3.5 focus-within:border-emerald-600">
          <Search size={19} className="shrink-0 text-emerald-700" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Rechercher un produit..."
            aria-label="Rechercher un produit"
            className="min-w-0 flex-1 bg-transparent py-3 text-base outline-none"
          />
          {search && (
            <button type="button" aria-label="Effacer la recherche" onClick={() => setSearch("")} className="p-1 text-neutral-500">
              <X size={17} />
            </button>
          )}
        </div>

        {loading ? (
          <div className={grid} aria-busy="true" aria-label="Chargement de vos produits">
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <div key={item} className="h-80 animate-pulse rounded-2xl bg-emerald-100/60" />
            ))}
          </div>
        ) : filteredProducts.length ? (
          <div className={grid}>
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                changing={changingId === product.id}
                deleting={deletingId === product.id}
                onToggle={toggleAvailability}
                onDelete={deleteProduct}
              />
            ))}
          </div>
        ) : (
          !loadFailed && (
            <div className="rounded-2xl border border-dashed border-emerald-300 bg-white px-6 py-12 text-center">
              <Package size={40} className="mx-auto text-emerald-700" />
              <h2 className="mt-3 text-lg font-extrabold">{products.length ? "Aucun résultat" : "Aucun produit"}</h2>
              <p className="mt-1 text-sm text-neutral-600">
                {products.length
                  ? "Aucun produit ne correspond à votre recherche ou au filtre."
                  : "Ajoutez votre premier article avec le bouton en haut de la page."}
              </p>
            </div>
          )
        )}
      </div>
    </main>
  );
}