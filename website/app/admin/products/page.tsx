"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Package,
  Eye,
  EyeOff,
  RefreshCw,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Store,
  MapPin,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

type Product = {
  id: number;
  nom: string | null;
  description: string | null;
  prix: number | null;
  prix_cdf: number | null;
  monnaie: string | null;
  categorie: string | null;
  image1: string | null;
  disponible: boolean | null;
  status: string | null;
  store_id: number | null;
  created_at: string | null;
};

type StoreData = {
  id: number;
  nom_boutique: string | null;
  ville: string | null;
  commune: string | null;
  quartier: string | null;
  avenue: string | null;
};

type ProductWithStore = Product & {
  store?: StoreData;
};

type FilterType = "all" | "active" | "hidden";

export default function ProductsPage() {
  const router = useRouter();

  const [products, setProducts] = useState<ProductWithStore[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterType>("all");
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [error, setError] = useState("");

  const checkAccess = useCallback(async () => {
    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) {
        throw sessionError;
      }

      if (!session?.user) {
        router.replace("/auth/login");
        return false;
      }

      const { data: roleData, error: roleError } = await supabase
        .from("roles")
        .select("role,status,is_suspended")
        .eq("user_id", session.user.id)
        .maybeSingle();

      if (roleError) {
        throw roleError;
      }

      const allowed =
        (roleData?.role === "admin" ||
          roleData?.role === "super_admin") &&
        roleData?.status !== "inactive" &&
        roleData?.is_suspended !== true;

      if (!allowed) {
        router.replace("/");
        return false;
      }

      return true;
    } catch (err) {
      console.error("Erreur accès admin produits :", err);
      router.replace("/");
      return false;
    }
  }, [router]);

  const loadProducts = useCallback(async () => {
    try {
      setError("");

      const allowed = await checkAccess();

      if (!allowed) {
        return;
      }

      const { data, error: productsError } = await supabase
        .from("products")
        .select(
          "id,nom,description,prix,prix_cdf,monnaie,categorie,image1,disponible,status,store_id,created_at"
        )
        .order("created_at", { ascending: false });

      if (productsError) {
        throw productsError;
      }

      const rows = (data || []) as Product[];

      const storeIds = Array.from(
        new Set(
          rows
            .map((product) => product.store_id)
            .filter(
              (id): id is number =>
                id !== null && id !== undefined
            )
        )
      );

      let stores: StoreData[] = [];

      if (storeIds.length > 0) {
        const { data: storeData, error: storesError } =
          await supabase
            .from("stores")
            .select(
              "id,nom_boutique,ville,commune,quartier,avenue"
            )
            .in("id", storeIds);

        if (storesError) {
          throw storesError;
        }

        stores = (storeData || []) as StoreData[];
      }

      const storeMap = new Map<number, StoreData>();

      for (const store of stores) {
        storeMap.set(store.id, store);
      }

      const result: ProductWithStore[] = rows.map(
        (product) => ({
          ...product,
          store:
            product.store_id !== null
              ? storeMap.get(product.store_id)
              : undefined,
        })
      );

      setProducts(result);
    } catch (err) {
      console.error(
        "Erreur chargement produits :",
        err
      );

      const message =
        err &&
        typeof err === "object" &&
        "message" in err
          ? String(
              (err as { message?: unknown }).message
            )
          : "Erreur inconnue";

      setError(
        `Impossible de charger les produits. ${message}`
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [checkAccess]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  async function toggleStatus(product: ProductWithStore) {
    const active =
      product.status === "active" &&
      product.disponible !== false;

    const confirmed = window.confirm(
      active
        ? `Masquer le produit "${product.nom || "sans nom"}" ?`
        : `Réactiver le produit "${product.nom || "sans nom"}" ?`
    );

    if (!confirmed) {
      return;
    }

    setActionLoading(product.id);
    setError("");

    try {
      const allowed = await checkAccess();

      if (!allowed) {
        return;
      }

      const newStatus = active ? "hidden" : "active";
      const newDisponible = !active;

      const { error: updateError } = await supabase
        .from("products")
        .update({
          status: newStatus,
          disponible: newDisponible,
        })
        .eq("id", product.id);

      if (updateError) {
        throw updateError;
      }

      setProducts((current) =>
        current.map((item) =>
          item.id === product.id
            ? {
                ...item,
                status: newStatus,
                disponible: newDisponible,
              }
            : item
        )
      );
    } catch (err) {
      console.error(
        "Erreur modification produit :",
        err
      );

      const message =
        err &&
        typeof err === "object" &&
        "message" in err
          ? String(
              (err as { message?: unknown }).message
            )
          : "Erreur inconnue";

      setError(
        `Impossible de modifier le produit. ${message}`
      );
    } finally {
      setActionLoading(null);
    }
  }

  const activeProducts = useMemo(
    () =>
      products.filter(
        (product) =>
          product.status === "active" &&
          product.disponible !== false
      ),
    [products]
  );

  const hiddenProducts = useMemo(
    () =>
      products.filter(
        (product) =>
          product.status !== "active" ||
          product.disponible === false
      ),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return products.filter((product) => {
      const active =
        product.status === "active" &&
        product.disponible !== false;

      if (filter === "active" && !active) {
        return false;
      }

      if (filter === "hidden" && active) {
        return false;
      }

      if (!query) {
        return true;
      }

      const searchableText = [
        product.nom,
        product.description,
        product.categorie,
        product.store?.nom_boutique,
        product.store?.ville,
        product.store?.commune,
        product.store?.quartier,
        product.store?.avenue,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchableText.includes(query);
    });
  }, [products, search, filter]);

  function formatPrice(product: Product) {
    const prices: string[] = [];

    if (product.prix !== null) {
      if (
        product.monnaie === "USD" ||
        product.monnaie === "BOTH" ||
        !product.monnaie
      ) {
        prices.push(
          `${Number(product.prix).toLocaleString(
            "fr-FR"
          )} $`
        );
      }
    }

    if (product.prix_cdf !== null) {
      if (
        product.monnaie === "CDF" ||
        product.monnaie === "BOTH" ||
        !product.monnaie
      ) {
        prices.push(
          `${Number(product.prix_cdf).toLocaleString(
            "fr-FR"
          )} FC`
        );
      }
    }

    return prices.length
      ? prices.join(" • ")
      : "Prix non renseigné";
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex items-center gap-2 text-slate-600">
          <Loader2
            size={20}
            className="animate-spin"
          />
          Chargement des produits...
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-7">
          <div>
            <p className="text-green-600 text-sm font-bold uppercase">
              Administration
            </p>

            <h1 className="text-3xl font-bold text-slate-900">
              Produits
            </h1>

            <p className="text-slate-500 mt-1">
              Gestion des produits MARCHIVA
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setRefreshing(true);
              loadProducts();
            }}
            disabled={refreshing}
            className="px-4 py-2.5 bg-white border border-slate-200 rounded-xl font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <RefreshCw
              size={18}
              className={
                refreshing ? "animate-spin" : ""
              }
            />
            Actualiser
          </button>
        </div>

        {error && (
          <div className="mb-5 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 flex items-start gap-2">
            <AlertCircle
              size={20}
              className="shrink-0 mt-0.5"
            />

            <div>
              <p className="font-semibold">
                Une erreur est survenue
              </p>

              <p className="text-sm mt-1 break-words">
                {error}
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <StatCard
            label="Total"
            value={products.length}
            icon={<Package size={22} />}
          />

          <StatCard
            label="Actifs"
            value={activeProducts.length}
            icon={<CheckCircle2 size={22} />}
          />

          <StatCard
            label="Masqués"
            value={hiddenProducts.length}
            icon={<EyeOff size={22} />}
          />
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-5">
          <div className="relative">
            <Search
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Rechercher un produit, une boutique..."
              className="w-full h-12 pl-11 pr-4 rounded-xl bg-slate-50 border border-slate-200 outline-none focus:border-green-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-6">
          {[
            ["all", `Tous (${products.length})`],
            [
              "active",
              `Actifs (${activeProducts.length})`,
            ],
            [
              "hidden",
              `Masqués (${hiddenProducts.length})`,
            ],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() =>
                setFilter(value as FilterType)
              }
              className={`px-4 py-2 rounded-xl text-sm font-semibold ${
                filter === value
                  ? "bg-green-500 text-white"
                  : "bg-white border border-slate-200 text-slate-600"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {filteredProducts.map((product) => {
            const active =
              product.status === "active" &&
              product.disponible !== false;

            return (
              <div
                key={product.id}
                className="bg-white border border-slate-200 rounded-2xl p-5"
              >
                <div className="flex gap-4">
                  <div className="w-24 h-24 rounded-xl bg-slate-100 overflow-hidden shrink-0">
                    {product.image1 ? (
                      <img
                        src={product.image1}
                        alt={
                          product.nom || "Produit"
                        }
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Package
                          size={28}
                          className="text-slate-400"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between gap-3">
                      <div>
                        <h2 className="font-bold text-slate-900">
                          {product.nom ||
                            "Produit sans nom"}
                        </h2>

                        {product.categorie && (
                          <p className="text-xs text-slate-500 mt-1">
                            {product.categorie}
                          </p>
                        )}
                      </div>

                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-bold h-fit ${
                          active
                            ? "bg-green-100 text-green-700"
                            : "bg-orange-100 text-orange-700"
                        }`}
                      >
                        {active ? "Actif" : "Masqué"}
                      </span>
                    </div>

                    <p className="text-green-600 font-bold text-sm mt-3">
                      {formatPrice(product)}
                    </p>
                  </div>
                </div>

                {product.description && (
                  <p className="text-sm text-slate-500 mt-4 line-clamp-2">
                    {product.description}
                  </p>
                )}

                <div className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-sm">
                  <div className="flex items-center gap-2 text-slate-600">
                    <Store
                      size={16}
                      className="text-slate-400"
                    />

                    {product.store?.nom_boutique ||
                      "Boutique inconnue"}
                  </div>

                  <div className="flex items-start gap-2 text-slate-500">
                    <MapPin
                      size={16}
                      className="text-slate-400 shrink-0 mt-0.5"
                    />

                    <span>
                      {[
                        product.store?.avenue,
                        product.store?.quartier,
                        product.store?.commune,
                        product.store?.ville,
                      ]
                        .filter(Boolean)
                        .join(", ") ||
                        "Localisation non renseignée"}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    toggleStatus(product)
                  }
                  disabled={
                    actionLoading === product.id
                  }
                  className={`w-full mt-5 py-2.5 rounded-xl font-semibold flex items-center justify-center gap-2 disabled:opacity-50 ${
                    active
                      ? "bg-orange-50 text-orange-700 hover:bg-orange-100"
                      : "bg-green-50 text-green-700 hover:bg-green-100"
                  }`}
                >
                  {actionLoading === product.id ? (
                    <Loader2
                      size={17}
                      className="animate-spin"
                    />
                  ) : active ? (
                    <EyeOff size={17} />
                  ) : (
                    <Eye size={17} />
                  )}

                  {active
                    ? "Masquer le produit"
                    : "Réactiver le produit"}
                </button>
              </div>
            );
          })}
        </div>

        {filteredProducts.length === 0 &&
          !error && (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
              <Package
                size={40}
                className="mx-auto text-slate-300 mb-3"
              />

              <h2 className="font-bold text-slate-800">
                Aucun produit trouvé
              </h2>

              <p className="text-sm text-slate-500 mt-1">
                Modifie la recherche ou le filtre.
              </p>
            </div>
          )}
      </div>
    </main>
  );
}

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5">
      <div className="flex justify-between items-center">
        <div>
          <p className="text-sm text-slate-500">
            {label}
          </p>

          <p className="text-3xl font-bold text-slate-900 mt-1">
            {value}
          </p>
        </div>

        <div className="w-11 h-11 rounded-xl bg-green-50 text-green-600 flex items-center justify-center">
          {icon}
        </div>
      </div>
    </div>
  );
}