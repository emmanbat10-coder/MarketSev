import { supabase } from "./supabase";

// ================================
// TYPES
// ================================

export type Store = {
  id: number;
  nom_boutique: string | null;
  ville: string | null;
  commune: string | null;
  quartier: string | null;
  avenue: string | null;
  whatsapp: string | null;
  image: string | null;
  description: string | null;
};

export type Product = {
  id: number;
  nom: string | null;
  prix: number | null;
  prix_cdf: number | null;
  monnaie: string | null;
  categorie: string | null;
  description: string | null;
  image1: string | null;
  store_id: number | null;

  shop_name: string | null;
  city: string | null;
  commune: string | null;
  quartier: string | null;
  avenue: string | null;
  whatsapp: string | null;

  disponible: boolean | null;
  status: string | null;
};

type ProductWithStore = {
  id: number;
  nom: string | null;
  prix: number | null;
  prix_cdf: number | null;
  monnaie: string | null;
  categorie: string | null;
  description: string | null;
  image1: string | null;
  store_id: number | null;
  disponible: boolean | null;
  status: string | null;
  stores:
    | {
        nom_boutique: string | null;
        ville: string | null;
        commune: string | null;
        quartier: string | null;
        avenue: string | null;
        whatsapp: string | null;
      }
    | {
        nom_boutique: string | null;
        ville: string | null;
        commune: string | null;
        quartier: string | null;
        avenue: string | null;
        whatsapp: string | null;
      }[]
    | null;
};

// ================================
// BOUTIQUES
// ================================

export async function getStores(): Promise<Store[]> {
  const { data, error } = await supabase
    .from("stores")
    .select(`
      id,
      nom_boutique,
      ville,
      commune,
      quartier,
      avenue,
      whatsapp,
      image,
      description
    `)
    .eq("is_active", true)
    .eq("is_suspended", false)
    .order("created_at", {
      ascending: false,
    });

  if (error) {
    console.error("Erreur récupération boutiques :", error);

    throw new Error(
      "Impossible de récupérer les boutiques."
    );
  }

  return data ?? [];
}

// ================================
// UNE BOUTIQUE
// ================================

export async function getStoreById(
  id: number
): Promise<Store | null> {
  const { data, error } = await supabase
    .from("stores")
    .select(`
      id,
      nom_boutique,
      ville,
      commune,
      quartier,
      avenue,
      whatsapp,
      image,
      description
    `)
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("Erreur récupération boutique :", error);

    throw new Error(
      "Impossible de récupérer cette boutique."
    );
  }

  return data;
}

// ================================
// TRANSFORMATION PRODUIT
// ================================

function normalizeStore(
  stores: ProductWithStore["stores"]
) {
  if (Array.isArray(stores)) {
    return stores[0] ?? null;
  }

  return stores ?? null;
}

function mapProduct(
  product: ProductWithStore
): Product {
  const store = normalizeStore(product.stores);

  return {
    id: product.id,
    nom: product.nom,
    prix: product.prix,
    prix_cdf:
      product.prix_cdf !== null
        ? Number(product.prix_cdf)
        : null,
    monnaie: product.monnaie,
    categorie: product.categorie,
    description: product.description,
    image1: product.image1,
    store_id: product.store_id,

    shop_name:
      store?.nom_boutique ?? null,

    city:
      store?.ville ?? null,

    commune:
      store?.commune ?? null,

    quartier:
      store?.quartier ?? null,

    avenue:
      store?.avenue ?? null,

    whatsapp:
      store?.whatsapp ?? null,

    disponible: product.disponible,
    status: product.status,
  };
}

// ================================
// PRODUITS
// ================================

export async function getProducts(): Promise<Product[]> {
  const { data, error } = await supabase
    .from("products")
    .select(`
      id,
      nom,
      prix,
      prix_cdf,
      monnaie,
      categorie,
      description,
      image1,
      store_id,
      disponible,
      status,
      stores (
        nom_boutique,
        ville,
        commune,
        quartier,
        avenue,
        whatsapp
      )
    `)
    .eq("disponible", true)
    .eq("status", "active")
    .order("created_at", {
      ascending: false,
    });

  if (error) {
    console.error("Erreur récupération produits :", error);

    throw new Error(
      "Impossible de récupérer les produits."
    );
  }

  return (data ?? []).map((product) =>
    mapProduct(product as ProductWithStore)
  );
}

// ================================
// PRODUITS D'UNE BOUTIQUE
// ================================

export async function getProductsByStore(
  storeId: number
): Promise<Product[]> {
  const { data, error } = await supabase
    .from("products")
    .select(`
      id,
      nom,
      prix,
      prix_cdf,
      monnaie,
      categorie,
      description,
      image1,
      store_id,
      disponible,
      status,
      stores (
        nom_boutique,
        ville,
        commune,
        quartier,
        avenue,
        whatsapp
      )
    `)
    .eq("store_id", storeId)
    .eq("disponible", true)
    .eq("status", "active")
    .order("created_at", {
      ascending: false,
    });

  if (error) {
    console.error(
      "Erreur récupération produits boutique :",
      error
    );

    throw new Error(
      "Impossible de récupérer les produits de cette boutique."
    );
  }

  return (data ?? []).map((product) =>
    mapProduct(product as ProductWithStore)
  );
}

// ================================
// RECHERCHE PRODUITS
// ================================

export async function searchProducts(
  query: string
): Promise<Product[]> {
  const cleanQuery = query.trim();

  if (!cleanQuery) {
    return getProducts();
  }

  const pattern = `%${cleanQuery}%`;

  const { data, error } = await supabase
    .from("products")
    .select(`
      id,
      nom,
      prix,
      prix_cdf,
      monnaie,
      categorie,
      description,
      image1,
      store_id,
      disponible,
      status,
      stores (
        nom_boutique,
        ville,
        commune,
        quartier,
        avenue,
        whatsapp
      )
    `)
    .eq("disponible", true)
    .eq("status", "active")
    .or(
      `nom.ilike.${pattern},categorie.ilike.${pattern},description.ilike.${pattern}`
    )
    .order("created_at", {
      ascending: false,
    });

  if (error) {
    console.error("Erreur recherche produits :", error);

    throw new Error(
      "Impossible d'effectuer la recherche."
    );
  }

  const normalizedQuery =
    cleanQuery.toLowerCase();

  return (data ?? [])
    .map((product) =>
      mapProduct(product as ProductWithStore)
    )
    .filter((product) => {
      const searchable = [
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
        .toLowerCase();

      return searchable.includes(normalizedQuery);
    });
}