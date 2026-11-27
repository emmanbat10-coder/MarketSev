
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  House,
  Laptop,
  MapPin,
  Package,
  RefreshCw,
  Search,
  Shirt,
  Smartphone,
  Sparkles,
  Store,
  Wrench,
  X,
  Footprints,
  Apple,
} from "lucide-react";
import { getProducts, Product } from "../../lib/marketsev";

const popularCategories = [
  { name: "Téléphones", icon: Smartphone },
  { name: "Ordinateurs", icon: Laptop },
  { name: "Mode", icon: Shirt },
  { name: "Chaussures", icon: Footprints },
  { name: "Maison", icon: House },
  { name: "Alimentation", icon: Apple },
  { name: "Beauté", icon: Sparkles },
  { name: "Services", icon: Wrench },
];

function formatNumber(value: number) {
  return new Intl.NumberFormat("fr-FR", {
    maximumFractionDigits: 2,
  }).format(value);
}

function formatPrice(product: Product) {
  const usd =
    product.prix !== null && product.prix !== undefined
      ? `$${formatNumber(Number(product.prix))}`
      : null;

  const cdf =
    product.prix_cdf !== null && product.prix_cdf !== undefined
      ? `${formatNumber(Number(product.prix_cdf))} CDF`
      : null;

  if (product.monnaie === "CDF") {
    return cdf ?? "Prix sur demande";
  }

  if (product.monnaie === "USD") {
    return usd ?? "Prix sur demande";
  }

  if (product.monnaie === "BOTH" && usd && cdf) {
    return (
      <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span>{usd}</span>
        <span className="text-xs font-medium text-slate-400">/</span>
        <span className="text-sm font-semibold text-slate-500">{cdf}</span>
      </span>
    );
  }

  return usd ?? cdf ?? "Prix sur demande";
}

function isProductAvailable(product: Product) {
  const item = product as Product & {
    disponible?: boolean | null;
    status?: string | null;
  };

  return item.disponible === true && item.status === "active";
}

export default function ProduitsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Toutes");

  useEffect(() => {
    let cancelled = false;

    async function loadProducts() {
      try {
        setLoading(true);
        setError("");

        const data = await getProducts();

        if (!cancelled) {
          setProducts(data);
        }
      } catch (err) {
        console.error("Erreur chargement produits :", err);

        if (!cancelled) {
          setError("Impossible de charger les produits. Réessayez.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadProducts();

    return () => {
      cancelled = true;
    };
  }, []);

  const categories = useMemo(() => {
    const databaseCategories = Array.from(
      new Set(
        products
          .map((product) => product.categorie?.trim())
          .filter((value): value is string => Boolean(value))
      )
    );

    const knownCategories = popularCategories
      .map((item) => item.name)
      .filter((name) =>
        databaseCategories.some(
          (value) => value.toLocaleLowerCase() === name.toLocaleLowerCase()
        )
      );

    const otherCategories = databaseCategories.filter(
      (value) =>
        !popularCategories.some(
          (item) => item.name.toLocaleLowerCase() === value.toLocaleLowerCase()
        )
    );

    return ["Toutes", ...knownCategories, ...otherCategories];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();

    return products.filter((product) => {
      const searchableText = [
        product.nom,
        product.description,
        product.categorie,
        product.shop_name,
        product.city,
        product.commune,
        product.quartier,
        product.avenue,
      ]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase();

      const matchesSearch = !query || searchableText.includes(query);

      const matchesCategory =
        category === "Toutes" ||
        product.categorie?.toLocaleLowerCase() ===
          category.toLocaleLowerCase();

      return matchesSearch && matchesCategory;
    });
  }, [products, search, category]);

  function resetFilters() {
    setSearch("");
    setCategory("Toutes");
  }

  return (
    <main className="min-h-screen bg-white text-slate-900">
      {/* Navigation */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex h-[70px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex shrink-0 items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm shadow-emerald-200">
              <Store size={23} strokeWidth={2.4} />
            </span>

            <span>
              <span className="block text-xl font-extrabold tracking-tight">
                MARCH<span className="text-emerald-600">IVA</span>
              </span>
              <span className="hidden text-[11px] font-medium text-slate-500 sm:block">
                Votre marché, à portée de main
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-7 md:flex">
            <Link
              href="/"
              className="text-sm font-semibold text-slate-600 transition hover:text-emerald-700"
            >
              Accueil
            </Link>
            <Link
              href="/recherche"
              className="text-sm font-semibold text-slate-600 transition hover:text-emerald-700"
            >
              Recherche
            </Link>
            <Link
              href="/produits"
              aria-current="page"
              className="text-sm font-bold text-emerald-700"
            >
              Produits
            </Link>
            <Link
              href="/boutiques"
              className="text-sm font-semibold text-slate-600 transition hover:text-emerald-700"
            >
              Boutiques
            </Link>
          </nav>

          <Link
            href="/recherche"
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-emerald-600 px-3 text-sm font-bold text-white transition hover:bg-emerald-700 sm:px-4"
          >
            <Search size={17} />
            <span>Rechercher</span>
          </Link>
        </div>
      </header>

      {/* Introduction et recherche */}
      <section className="border-b border-slate-100 bg-gradient-to-br from-emerald-50 via-white to-sky-50">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-white px-3.5 py-2 text-xs font-bold text-emerald-800 shadow-sm">
              <Sparkles size={15} />
              Découvrez notre catalogue
            </div>

            <h1 className="mt-6 text-3xl font-extrabold leading-tight tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">
              Trouvez ce que vous cherchez,
              <span className="mt-1 block text-emerald-600">
                au bon endroit.
              </span>
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
              Explorez les produits des boutiques présentes sur MARCHIVA,
              comparez les prix et découvrez les offres près de chez vous.
            </p>
          </div>

          <form
            className="mt-8 max-w-4xl rounded-2xl border border-slate-200 bg-white p-2 shadow-lg shadow-slate-200/50"
            onSubmit={(event) => {
              event.preventDefault();
              const query = search.trim();
              if (query) {
                window.history.replaceState(
                  null,
                  "",
                  `/produits?q=${encodeURIComponent(query)}`
                );
              }
            }}
          >
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-xl bg-slate-50 px-4">
                <Search size={21} className="shrink-0 text-slate-400" />

                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Un produit, une catégorie, une boutique..."
                  aria-label="Rechercher dans le catalogue"
                  className="min-w-0 flex-1 bg-transparent py-3 text-sm text-slate-800 outline-none placeholder:text-slate-400 sm:text-base"
                />

                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label="Effacer la recherche"
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white hover:text-slate-800"
                  >
                    <X size={18} />
                  </button>
                )}
              </div>

              <button
                type="submit"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 font-bold text-white transition hover:bg-emerald-700"
              >
                <Search size={18} />
                Rechercher
              </button>
            </div>
          </form>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <MapPin size={15} className="text-emerald-600" />
            <span>Découvrez les offres proposées par les boutiques.</span>
          </div>
        </div>
      </section>

      {/* Catalogue */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-emerald-700">
              Le catalogue MARCHIVA
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
              Explorez les produits
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              {loading
                ? "Chargement du catalogue..."
                : `${filteredProducts.length} résultat${filteredProducts.length !== 1 ? "s" : ""}`}
            </p>
          </div>

          {(search || category !== "Toutes") && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 transition hover:border-emerald-200 hover:text-emerald-700 sm:self-auto"
            >
              <X size={16} />
              Effacer les filtres
            </button>
          )}
        </div>

        {/* Catégories */}
        {!loading && !error && categories.length > 1 && (
          <div className="mt-7">
            <div className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-700">
              <ChevronDown size={17} className="text-emerald-600" />
              Filtrer par catégorie
            </div>

            <div className="flex gap-2 overflow-x-auto pb-3">
              {categories.map((item) => {
                const categoryInfo = popularCategories.find(
                  (entry) =>
                    entry.name.toLocaleLowerCase() ===
                    item.toLocaleLowerCase()
                );
                const Icon = categoryInfo?.icon;

                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setCategory(item)}
                    aria-pressed={category === item}
                    className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition ${
                      category === item
                        ? "border-emerald-600 bg-emerald-600 text-white shadow-sm"
                        : "border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
                    }`}
                  >
                    {Icon && <Icon size={16} />}
                    {item}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Chargement */}
        {loading && (
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <div
                key={index}
                className="overflow-hidden rounded-2xl border border-slate-100 bg-white"
              >
                <div className="aspect-[4/3] animate-pulse bg-slate-100" />
                <div className="space-y-3 p-4">
                  <div className="h-3 w-1/3 animate-pulse rounded bg-slate-100" />
                  <div className="h-5 w-4/5 animate-pulse rounded bg-slate-100" />
                  <div className="h-5 w-1/2 animate-pulse rounded bg-slate-100" />
                  <div className="h-3 w-3/4 animate-pulse rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Erreur */}
        {!loading && error && (
          <div className="mt-8 rounded-3xl border border-red-100 bg-white px-6 py-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
              <Package size={27} />
            </div>
            <h3 className="mt-5 text-xl font-bold text-slate-900">
              Le catalogue est momentanément indisponible
            </h3>
            <p className="mt-2 text-sm text-slate-500">{error}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-700"
            >
              <RefreshCw size={16} />
              Réessayer
            </button>
          </div>
        )}

        {/* Aucun résultat */}
        {!loading && !error && filteredProducts.length === 0 && (
          <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-14 text-center sm:py-16">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-sm">
              <Search size={29} />
            </div>
            <h3 className="mt-5 text-xl font-bold text-slate-900">
              Aucun produit trouvé
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              Essayez un autre mot-clé ou choisissez une autre catégorie pour
              découvrir les produits disponibles.
            </p>
            {(search || category !== "Toutes") && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-6 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-700"
              >
                Voir tous les produits
              </button>
            )}
          </div>
        )}

        {/* Produits */}
        {!loading && !error && filteredProducts.length > 0 && (
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredProducts.map((product) => {
              const available = isProductAvailable(product);

              return (
                <Link
                  key={product.id}
                  href={`/produits/${product.id}`}
                  className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white transition duration-200 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-xl hover:shadow-slate-200/60"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                    {product.image1 ? (
                      <img
                        src={product.image1}
                        alt={product.nom ?? "Produit MARCHIVA"}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-slate-300">
                        <Package size={48} strokeWidth={1.3} />
                      </div>
                    )}

                    <div
                      className={`absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-white/80 px-2.5 py-1.5 text-xs font-bold shadow-sm backdrop-blur ${
                        available
                          ? "bg-white/95 text-emerald-700"
                          : "bg-slate-100/95 text-slate-600"
                      }`}
                    >
                      {available ? (
                        <CheckCircle2 size={14} />
                      ) : (
                        <Package size={14} />
                      )}
                      {available ? "Disponible" : "Disponibilité à vérifier"}
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">
                      {product.categorie || "Autre produit"}
                    </p>

                    <h3 className="mt-2 line-clamp-2 min-h-12 text-base font-bold leading-6 text-slate-900 transition group-hover:text-emerald-700">
                      {product.nom || "Produit sans nom"}
                    </h3>

                    <div className="mt-3 min-h-7 text-lg font-extrabold tracking-tight text-slate-950">
                      {formatPrice(product)}
                    </div>

                    <div className="mt-4 border-t border-slate-100 pt-3">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                          <Store size={16} />
                        </span>
                        <span className="truncate text-sm font-semibold text-slate-700">
                          {product.shop_name || "Boutique"}
                        </span>
                      </div>

                      {(product.quartier ||
                        product.commune ||
                        product.city) && (
                        <div className="mt-2 flex items-start gap-1.5 text-xs leading-5 text-slate-500">
                          <MapPin size={14} className="mt-0.5 shrink-0" />
                          <span className="line-clamp-2">
                            {[
                              product.quartier,
                              product.commune,
                              product.city,
                            ]
                              .filter(Boolean)
                              .join(", ")}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="mt-auto flex items-center justify-between gap-2 pt-5">
                      <span className="text-sm font-bold text-emerald-700">
                        Voir le produit
                      </span>
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 transition group-hover:bg-emerald-600 group-hover:text-white">
                        <ArrowRight size={17} />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Appel à l'action */}
      <section className="px-4 pb-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-3xl bg-slate-950">
          <div className="relative px-6 py-12 sm:px-12 sm:py-14">
            <div className="pointer-events-none absolute -right-12 -top-24 h-64 w-64 rounded-full bg-emerald-500/20 blur-3xl" />
            <div className="relative max-w-2xl">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-emerald-400">
                <Search size={25} />
              </div>
              <h2 className="mt-5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Vous recherchez quelque chose de précis ?
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-7 text-slate-300 sm:text-base">
                Affinez votre recherche pour découvrir les produits et les
                boutiques qui correspondent à vos besoins.
              </p>
              <Link
                href="/recherche"
                className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-400"
              >
                Explorer la recherche
                <ArrowRight size={17} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Pied de page */}
      <footer className="border-t border-slate-800 bg-slate-950 text-slate-300">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <Link href="/" className="text-2xl font-extrabold text-white">
                MARCH<span className="text-emerald-400">IVA</span>
              </Link>
              <p className="mt-3 max-w-sm text-sm leading-6 text-slate-400">
                Découvrez les produits et les boutiques sur votre marché en
                ligne.
              </p>
            </div>

            <div>
              <h3 className="font-bold text-white">Navigation</h3>
              <div className="mt-4 flex flex-col items-start gap-3 text-sm">
                <Link href="/" className="transition hover:text-emerald-400">
                  Accueil
                </Link>
                <Link
                  href="/recherche"
                  className="transition hover:text-emerald-400"
                >
                  Recherche
                </Link>
                <Link
                  href="/produits"
                  className="transition hover:text-emerald-400"
                >
                  Produits
                </Link>
                <Link
                  href="/boutiques"
                  className="transition hover:text-emerald-400"
                >
                  Boutiques
                </Link>
              </div>
            </div>

            <div>
              <h3 className="font-bold text-white">Contact</h3>
              <div className="mt-4 space-y-3 text-sm text-slate-400">
                <a
                  href="mailto:marketrdc7@gmail.com"
                  className="block break-all transition hover:text-emerald-400"
                >
                  marketrdc7@gmail.com
                </a>
                <p>Bukavu, RDC</p>
              </div>
            </div>
          </div>

          <div className="mt-8 border-t border-slate-800 pt-5 text-center text-xs text-slate-500">
            © {new Date().getFullYear()} MARCHIVA. Tous droits réservés.
          </div>
        </div>
      </footer>
    </main>
  );
}
