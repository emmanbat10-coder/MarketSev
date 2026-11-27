
"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

type Category = {
  name: string;
  icon: string;
  angle: number;
  searchTerms: string[];
};

type NearbyStore = {
  id: number;
  nom_boutique: string | null;
  image: string | null;
  ville: string | null;
  commune: string | null;
  quartier: string | null;
  avenue?: string | null;
  latitude: number;
  longitude: number;
  distance: number;
  description?: string | null;
};

const categories: Category[] = [
  {
    name: "Téléphones",
    icon: "📱",
    angle: -90,
    searchTerms: [
      "telephone", "smartphone", "samsung", "iphone",
      "infinix", "tecno", "itel", "mobile", "android",
    ],
  },
  {
    name: "Mode",
    icon: "👕",
    angle: -50,
    searchTerms: [
      "mode", "robe", "pantalon", "chemise", "tshirt",
      "t-shirt", "chaussure", "vetement", "habit", "sac",
    ],
  },
  {
    name: "Maison",
    icon: "🏠",
    angle: -10,
    searchTerms: [
      "maison", "meuble", "chaise", "table", "lit",
      "matelas", "canape", "cuisine", "decoration",
    ],
  },
  {
    name: "Alimentation",
    icon: "🍎",
    angle: 30,
    searchTerms: [
      "alimentation", "nourriture", "aliment", "pain",
      "gateau", "boisson", "restaurant", "patisserie",
      "farine", "riz", "huile", "viande", "poisson",
    ],
  },
  {
    name: "Automobile",
    icon: "🚗",
    angle: 70,
    searchTerms: [
      "automobile", "voiture", "moto", "pneu", "auto",
      "moteur", "piece", "garage", "vehicule", "carburant",
    ],
  },
  {
    name: "Électronique",
    icon: "💻",
    angle: 110,
    searchTerms: [
      "electronique", "ordinateur", "laptop", "tv",
      "television", "ecouteur", "chargeur", "clavier",
      "imprimante", "accessoire", "radio", "electricite",
    ],
  },
  {
    name: "Beauté",
    icon: "✨",
    angle: 150,
    searchTerms: [
      "beaute", "cosmetique", "parfum", "maquillage",
      "cheveux", "coiffure", "salon", "savon", "creme",
    ],
  },
  {
    name: "Services",
    icon: "🔧",
    angle: 190,
    searchTerms: [
      "service", "services", "reparation", "couture",
      "coiffure", "impression", "formation", "transport",
      "photographie", "internet", "livraison", "plomberie",
    ],
  },
  {
    name: "Autres",
    icon: "📦",
    angle: 230,
    searchTerms: [],
  },
];

function normalizeText(value: unknown): string {
  return String(value ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const earthRadius = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;

  return earthRadius * 2 * Math.atan2(
    Math.sqrt(a),
    Math.sqrt(1 - a)
  );
}

function formatDistance(distance: number): string {
  return distance < 1
    ? `${Math.round(distance * 1000)} m`
    : `${distance.toFixed(1)} km`;
}

function getCategoryClass(name: string): string {
  const classes: Record<string, string> = {
    Téléphones: "cat-phone",
    Mode: "cat-mode",
    Maison: "cat-home",
    Alimentation: "cat-food",
    Automobile: "cat-auto",
    "Électronique": "cat-electronic",
    Beauté: "cat-beauty",
    Services: "cat-services",
    Autres: "cat-other",
  };

  return classes[name] || "";
}

export default function AutourDeMoiPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [loadingCategory, setLoadingCategory] =
    useState<string | null>(null);
  const [locationFound, setLocationFound] = useState(false);
  const [selectedCategory, setSelectedCategory] =
    useState<string | null>(null);
  const [searchText, setSearchText] = useState("");
  const [nearbyStores, setNearbyStores] =
    useState<NearbyStore[]>([]);
  const [message, setMessage] = useState(
    "Explorez les boutiques qui vous entourent."
  );
  const [showResults, setShowResults] = useState(false);

  async function getActiveStoreIds(): Promise<number[]> {
    const { data, error } = await supabase.rpc(
      "get_active_store_ids"
    );

    if (error) throw error;

    const ids = (data || [])
      .map((item: any) => {
        if (
          typeof item === "number" ||
          typeof item === "string"
        ) {
          return Number(item);
        }

        return Number(item?.id ?? item?.store_id);
      })
      .filter((id: number) => Number.isFinite(id));

    return Array.from(new Set(ids));
  }

  async function getStores(): Promise<any[]> {
    const activeIds = await getActiveStoreIds();

    if (activeIds.length === 0) return [];

    const { data, error } = await supabase
      .from("stores")
      .select(`
        id,
        nom_boutique,
        image,
        ville,
        commune,
        quartier,
        avenue,
        latitude,
        longitude,
        description
      `)
      .in("id", activeIds);

    if (error) throw error;

    return data || [];
  }

  async function getActiveProducts(): Promise<any[]> {
    const activeIds = await getActiveStoreIds();

    if (activeIds.length === 0) return [];

    const { data, error } = await supabase
      .from("products")
      .select(`
        id,
        nom,
        nom_produit,
        description,
        categorie,
        category,
        store_id,
        disponible,
        status
      `)
      .in("store_id", activeIds)
      .eq("disponible", true)
      .eq("status", "active");

    if (error) throw error;

    return data || [];
  }

  function getStoreText(store: any): string {
    return normalizeText([
      store.nom_boutique,
      store.description,
      store.ville,
      store.commune,
      store.quartier,
      store.avenue,
    ].join(" "));
  }

  function getProductText(product: any): string {
    return normalizeText([
      product.nom,
      product.nom_produit,
      product.description,
      product.categorie,
      product.category,
    ].join(" "));
  }

  function formatStores(stores: any[]): NearbyStore[] {
    return stores.map((store: any) => {
      const latitude = Number(store.latitude);
      const longitude = Number(store.longitude);

      const hasCoordinates =
        store.latitude !== null &&
        store.latitude !== undefined &&
        store.longitude !== null &&
        store.longitude !== undefined &&
        Number.isFinite(latitude) &&
        Number.isFinite(longitude);

      return {
        ...store,
        latitude: hasCoordinates ? latitude : 0,
        longitude: hasCoordinates ? longitude : 0,
        distance: Number.POSITIVE_INFINITY,
      };
    });
  }

  async function handleCategory(category: Category) {
    if (loadingCategory || loading) return;

    setLoadingCategory(category.name);
    setSelectedCategory(category.name);
    setShowResults(true);
    setNearbyStores([]);
    setMessage(`Recherche de ${category.name}...`);

    try {
      const [stores, products] = await Promise.all([
        getStores(),
        getActiveProducts(),
      ]);

      if (stores.length === 0) {
        setMessage(
          "Aucune boutique active disponible pour le moment."
        );
        return;
      }

      const matchingIds = new Set<number>();

      if (category.name === "Autres") {
        // Explorer toutes les boutiques actives.
        stores.forEach((store: any) => {
          matchingIds.add(Number(store.id));
        });
      } else {
        const terms = category.searchTerms.map(normalizeText);

        // Correspondances dans les informations des boutiques.
        stores.forEach((store: any) => {
          const text = getStoreText(store);

          if (
            terms.some(
              (term) => term && text.includes(term)
            )
          ) {
            matchingIds.add(Number(store.id));
          }
        });

        // Correspondances dans les produits actifs.
        products.forEach((product: any) => {
          const text = getProductText(product);

          if (
            terms.some(
              (term) => term && text.includes(term)
            )
          ) {
            const storeId = Number(product.store_id);

            if (Number.isFinite(storeId)) {
              matchingIds.add(storeId);
            }
          }
        });
      }

      const matches = stores.filter((store: any) =>
        matchingIds.has(Number(store.id))
      );

      const formatted = formatStores(matches);
      setNearbyStores(formatted);

      setMessage(
        formatted.length
          ? `${formatted.length} boutique${
              formatted.length > 1 ? "s" : ""
            } trouvée${
              formatted.length > 1 ? "s" : ""
            } pour ${category.name}.`
          : `Aucune boutique trouvée pour ${category.name}. Essayez une autre catégorie.`
      );
    } catch (error: any) {
      console.error("Erreur catégorie:", error);
      setMessage(
        error?.message ||
          `Impossible de rechercher ${category.name}.`
      );
    } finally {
      setLoadingCategory(null);
    }
  }

  async function handleSearch() {
    const query = searchText.trim();

    if (!query) {
      setMessage("Écrivez ce que vous recherchez.");
      return;
    }

    if (loading || loadingCategory) return;

    setLoading(true);
    setSelectedCategory(null);
    setShowResults(true);
    setNearbyStores([]);
    setMessage(`Recherche : ${query}...`);

    try {
      const [stores, products] = await Promise.all([
        getStores(),
        getActiveProducts(),
      ]);

      const normalizedQuery = normalizeText(query);
      const words = normalizedQuery
        .split(/\s+/)
        .filter((word) => word.length >= 2);

      const matchingIds = new Set<number>();

      stores.forEach((store: any) => {
        const text = getStoreText(store);

        if (
          text.includes(normalizedQuery) ||
          words.some((word) => text.includes(word))
        ) {
          matchingIds.add(Number(store.id));
        }
      });

      products.forEach((product: any) => {
        const text = getProductText(product);

        if (
          text.includes(normalizedQuery) ||
          words.some((word) => text.includes(word))
        ) {
          const storeId = Number(product.store_id);

          if (Number.isFinite(storeId)) {
            matchingIds.add(storeId);
          }
        }
      });

      const matches = stores.filter((store: any) =>
        matchingIds.has(Number(store.id))
      );

      const formatted = formatStores(matches);
      setNearbyStores(formatted);

      setMessage(
        formatted.length
          ? `${formatted.length} résultat${
              formatted.length > 1 ? "s" : ""
            } trouvé${
              formatted.length > 1 ? "s" : ""
            } pour « ${query} ».`
          : `Aucun résultat pour « ${query} ».`
      );
    } catch (error: any) {
      console.error("Erreur recherche:", error);
      setMessage(
        error?.message || "Impossible d'effectuer la recherche."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleMyLocation() {
    if (loading || loadingCategory) return;

    if (!navigator.geolocation) {
      setMessage(
        "La géolocalisation n'est pas disponible sur ce navigateur."
      );
      return;
    }

    setLoading(true);
    setSelectedCategory(null);
    setShowResults(true);
    setNearbyStores([]);
    setMessage("Recherche de votre position...");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const userLatitude = position.coords.latitude;
          const userLongitude = position.coords.longitude;
          const stores = await getStores();

          const results: NearbyStore[] = stores
            .filter((store: any) =>
              store.latitude !== null &&
              store.latitude !== undefined &&
              store.longitude !== null &&
              store.longitude !== undefined &&
              Number.isFinite(Number(store.latitude)) &&
              Number.isFinite(Number(store.longitude))
            )
            .map((store: any) => {
              const latitude = Number(store.latitude);
              const longitude = Number(store.longitude);

              return {
                ...store,
                latitude,
                longitude,
                distance: calculateDistance(
                  userLatitude,
                  userLongitude,
                  latitude,
                  longitude
                ),
              };
            })
            .sort((a, b) => a.distance - b.distance)
            .slice(0, 15);

          setNearbyStores(results);
          setLocationFound(true);

          setMessage(
            results.length
              ? `${results.length} boutique${
                  results.length > 1 ? "s" : ""
                } géolocalisée${
                  results.length > 1 ? "s" : ""
                } à proximité.`
              : "Aucune boutique active géolocalisée n'a été trouvée."
          );
        } catch (error: any) {
          console.error("Erreur localisation:", error);
          setMessage(
            error?.message ||
              "Impossible de récupérer les boutiques."
          );
        } finally {
          setLoading(false);
        }
      },
      (error) => {
        console.error("Erreur GPS:", error);

        if (error.code === 1) {
          setMessage(
            "Autorisez la localisation dans votre navigateur pour utiliser MOI."
          );
        } else if (error.code === 2) {
          setMessage("Votre position n'est pas disponible.");
        } else {
          setMessage(
            "La recherche de votre position a pris trop de temps."
          );
        }

        setLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 30000,
      }
    );
  }

  async function handleRefresh() {
    if (loading || loadingCategory) return;

    setLoading(true);
    setMessage("Actualisation des boutiques...");

    try {
      const stores = await getStores();
      const formatted = formatStores(stores);

      setNearbyStores(formatted);
      setSelectedCategory(null);
      setShowResults(true);

      setMessage(
        `${formatted.length} boutique${
          formatted.length !== 1 ? "s" : ""
        } active${
          formatted.length !== 1 ? "s" : ""
        } disponible${
          formatted.length !== 1 ? "s" : ""
        }.`
      );
    } catch (error: any) {
      console.error("Erreur actualisation:", error);
      setMessage(
        error?.message ||
          "Impossible d'actualiser les données."
      );
    } finally {
      setLoading(false);
    }
  }

  function openStore(storeId: number) {
    router.push(`/boutiques/${storeId}`);
  }

  return (
    <main className="page">
      <style jsx>{`
        * {
          box-sizing: border-box;
        }

        .page {
          min-height: 100vh;
          padding: 34px 20px 80px;
          overflow-x: hidden;
          color: white;
          background:
            radial-gradient(circle at 50% 20%, rgba(34,197,94,.14), transparent 28%),
            radial-gradient(circle at 10% 70%, rgba(37,99,235,.08), transparent 25%),
            #030a06;
          font-family: Inter, Arial, Helvetica, sans-serif;
        }

        .container {
          width: min(1180px, 100%);
          margin: 0 auto;
        }

        .header {
          text-align: center;
          margin-bottom: 24px;
        }

        .brand {
          display: inline-flex;
          align-items: center;
          gap: 9px;
          font-size: 27px;
          font-weight: 900;
          letter-spacing: 2.5px;
        }

        .brand-dot {
          width: 10px;
          height: 10px;
          border-radius: 50%;
          background: #22c55e;
          box-shadow: 0 0 10px #22c55e, 0 0 22px rgba(34,197,94,.8);
        }

        .subtitle {
          margin-top: 8px;
          color: #91a39a;
          font-size: 14px;
        }

        .search {
          width: min(620px, 100%);
          height: 52px;
          margin: 0 auto 10px;
          padding: 5px;
          display: flex;
          align-items: center;
          gap: 5px;
          background: rgba(13,25,18,.9);
          border: 1px solid rgba(255,255,255,.08);
          border-radius: 17px;
        }

        .search input {
          flex: 1;
          min-width: 0;
          height: 100%;
          border: 0;
          outline: 0;
          padding: 0 14px;
          background: transparent;
          color: white;
          font-size: 14px;
        }

        .search input::placeholder {
          color: #6e8177;
        }

        .search button {
          width: 42px;
          height: 42px;
          border: 0;
          border-radius: 13px;
          background: #22c55e;
          color: #031108;
          cursor: pointer;
          font-size: 18px;
          font-weight: 900;
        }

        .search button:disabled,
        .action:disabled,
        .category:disabled {
          opacity: .65;
          cursor: wait;
        }

        .radar-wrapper {
          position: relative;
          width: min(820px, 96vw);
          height: 760px;
          margin: 0 auto;
        }

        .radar {
          position: absolute;
          width: 460px;
          height: 460px;
          left: 50%;
          top: 50%;
          transform: translate(-50%, -50%);
          border-radius: 50%;
          z-index: 2;
        }

        .radar-glow {
          position: absolute;
          inset: -40px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(34,197,94,.15), rgba(34,197,94,.04) 42%, transparent 72%);
          filter: blur(12px);
          pointer-events: none;
        }

        .radar-face {
          position: absolute;
          inset: 0;
          overflow: hidden;
          border-radius: 50%;
          border: 1px solid rgba(34,197,94,.5);
          background: radial-gradient(circle at center, rgba(34,197,94,.15), rgba(34,197,94,.055) 42%, rgba(3,15,8,.98) 78%);
          box-shadow: 0 0 60px rgba(34,197,94,.16), inset 0 0 65px rgba(34,197,94,.08);
        }

        .radar-grid {
          position: absolute;
          inset: 0;
          background:
            linear-gradient(90deg, transparent 49.7%, rgba(34,197,94,.15) 50%, transparent 50.3%),
            linear-gradient(0deg, transparent 49.7%, rgba(34,197,94,.15) 50%, transparent 50.3%);
          pointer-events: none;
        }

        .ring {
          position: absolute;
          left: 50%;
          top: 50%;
          transform: translate(-50%, -50%);
          border-radius: 50%;
          border: 1px solid rgba(34,197,94,.22);
        }

        .ring-1 { width: 25%; height: 25%; }
        .ring-2 { width: 50%; height: 50%; }
        .ring-3 { width: 75%; height: 75%; }
        .ring-4 { width: 100%; height: 100%; border-color: rgba(34,197,94,.44); }

        .radar-sweep {
          position: absolute;
          inset: 0;
          overflow: hidden;
          border-radius: 50%;
          pointer-events: none;
        }

        .radar-sweep::before {
          content: "";
          position: absolute;
          width: 50%;
          height: 50%;
          left: 50%;
          top: 0;
          transform-origin: 0% 100%;
          background: linear-gradient(90deg, rgba(34,197,94,.8), rgba(34,197,94,0));
          clip-path: polygon(0 100%, 100% 0, 100% 100%);
          animation: radarSweep 3.8s linear infinite;
        }

        @keyframes radarSweep {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        .radar-dot {
          position: absolute;
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: #22c55e;
          box-shadow: 0 0 13px #22c55e;
          animation: dotPulse 2s ease-in-out infinite;
        }

        .dot-a { left: 31%; top: 24%; }
        .dot-b { left: 72%; top: 65%; animation-delay: .7s; }
        .dot-c { left: 26%; top: 72%; animation-delay: 1.2s; }
        .dot-d { left: 70%; top: 31%; animation-delay: 1.7s; }

        @keyframes dotPulse {
          0%, 100% { opacity: .35; transform: scale(.8); }
          50% { opacity: 1; transform: scale(1.7); }
        }

        .center {
          position: absolute;
          left: 50%;
          top: 50%;
          transform: translate(-50%, -50%);
          width: 92px;
          height: 92px;
          border-radius: 50%;
          z-index: 50;
          border: 2px solid rgba(255,255,255,.92);
          background: radial-gradient(circle at 35% 25%, #4ade80, #22c55e 50%, #16a34a 100%);
          color: #031108;
          cursor: pointer;
          font-size: 13px;
          font-weight: 900;
          letter-spacing: 1px;
          box-shadow: 0 0 0 7px rgba(34,197,94,.08), 0 0 0 14px rgba(34,197,94,.035), 0 0 35px rgba(34,197,94,.55);
          transition: transform .2s ease, box-shadow .2s ease;
        }

        .center:hover {
          transform: translate(-50%, -50%) scale(1.06);
          box-shadow: 0 0 0 8px rgba(34,197,94,.1), 0 0 0 17px rgba(34,197,94,.04), 0 0 48px rgba(34,197,94,.7);
        }

        .center:disabled {
          opacity: .75;
          cursor: wait;
        }

        .center-small {
          display: block;
          margin-bottom: 3px;
          font-size: 8px;
          opacity: .62;
        }

        .category {
          --radius: 335px;
          position: absolute;
          left: 50%;
          top: 50%;
          width: 132px;
          min-height: 68px;
          padding: 9px 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          border-radius: 17px;
          border: 1px solid rgba(255,255,255,.12);
          background: rgba(10,22,15,.96);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          color: white;
          cursor: pointer;
          z-index: 20;
          transform: translate(-50%, -50%) rotate(var(--angle)) translateY(calc(var(--radius) * -1)) rotate(calc(var(--angle) * -1));
          box-shadow: 0 12px 30px rgba(0,0,0,.22), inset 0 1px 0 rgba(255,255,255,.035);
          transition: border-color .2s ease, background .2s ease, box-shadow .2s ease;
        }

        .category:hover {
          border-color: rgba(34,197,94,.8);
          background: #12251a;
          box-shadow: 0 0 25px rgba(34,197,94,.2), 0 15px 35px rgba(0,0,0,.3);
        }

        .category.active {
          border-color: #22c55e;
          background: rgba(34,197,94,.2);
          box-shadow: 0 0 25px rgba(34,197,94,.25), inset 0 0 20px rgba(34,197,94,.05);
        }

        .category:focus-visible,
        .action:focus-visible,
        .center:focus-visible {
          outline: 2px solid #4ade80;
          outline-offset: 4px;
        }

        .category-icon { font-size: 22px; line-height: 1; }
        .category-name { font-size: 12px; font-weight: 800; white-space: nowrap; }

        .cat-phone { --angle: -90deg; }
        .cat-mode { --angle: -50deg; }
        .cat-home { --angle: -10deg; }
        .cat-food { --angle: 30deg; }
        .cat-auto { --angle: 70deg; }
        .cat-electronic { --angle: 110deg; }
        .cat-beauty { --angle: 150deg; }
        .cat-services { --angle: 190deg; }
        .cat-other { --angle: 230deg; }

        .status {
          width: min(680px, 100%);
          min-height: 45px;
          margin: -5px auto 20px;
          padding: 12px 18px;
          display: flex;
          align-items: center;
          justify-content: center;
          text-align: center;
          color: #b5c7bc;
          font-size: 13px;
          border-radius: 14px;
          background: rgba(10,22,15,.85);
          border: 1px solid rgba(255,255,255,.08);
        }

        .actions {
          width: min(700px, 100%);
          margin: 0 auto 30px;
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 10px;
        }

        .action {
          min-height: 48px;
          border-radius: 14px;
          border: 1px solid rgba(255,255,255,.1);
          background: rgba(13,25,18,.95);
          color: white;
          cursor: pointer;
          font-size: 13px;
          font-weight: 750;
          transition: border-color .2s ease, background .2s ease, transform .2s ease;
        }

        .action:hover {
          border-color: rgba(34,197,94,.6);
          background: #12251a;
          transform: translateY(-2px);
        }

        .results {
          width: min(900px, 100%);
          margin: 0 auto;
        }

        .results-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 14px;
        }

        .results-title { font-size: 20px; font-weight: 900; }
        .results-count { color: #4ade80; font-size: 12px; font-weight: 800; }

        .store-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 13px;
        }

        .store-card {
          width: 100%;
          min-width: 0;
          display: flex;
          gap: 13px;
          padding: 12px;
          text-align: left;
          color: white;
          background: rgba(13,25,18,.95);
          border: 1px solid rgba(255,255,255,.1);
          border-radius: 18px;
          cursor: pointer;
          transition: transform .2s ease, border-color .2s ease;
        }

        .store-card:hover {
          transform: translateY(-3px);
          border-color: rgba(34,197,94,.55);
        }

        .store-image,
        .store-placeholder {
          width: 78px;
          height: 78px;
          flex-shrink: 0;
          border-radius: 14px;
          object-fit: cover;
          background: #16251b;
        }

        .store-placeholder {
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 27px;
        }

        .store-info { min-width: 0; padding-top: 2px; }

        .store-name {
          margin-bottom: 6px;
          font-size: 15px;
          font-weight: 900;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .store-location {
          color: #a7b9ae;
          font-size: 12px;
          line-height: 1.45;
        }

        .store-distance {
          margin-top: 6px;
          color: #4ade80;
          font-size: 12px;
          font-weight: 800;
        }

        .empty {
          padding: 35px 20px;
          text-align: center;
          color: #a4b6aa;
          border-radius: 18px;
          border: 1px dashed rgba(255,255,255,.15);
          background: rgba(10,22,15,.7);
        }

        @media (max-width: 850px) {
          .radar-wrapper { width: min(680px, 96vw); height: 650px; }
          .radar { width: 380px; height: 380px; }
          .category { --radius: 285px; width: 112px; min-height: 60px; }
        }

        @media (max-width: 650px) {
          .page { padding: 25px 10px 60px; }
          .radar-wrapper { width: 100%; height: 560px; }
          .radar { width: 310px; height: 310px; }
          .category { --radius: 220px; width: 94px; min-height: 52px; padding: 6px; border-radius: 14px; }
          .category-icon { font-size: 18px; }
          .category-name { font-size: 9px; }
          .center { width: 80px; height: 80px; font-size: 11px; }
          .actions { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .store-grid { grid-template-columns: 1fr; }
        }

        @media (max-width: 430px) {
          .radar-wrapper { height: 500px; }
          .radar { width: 275px; height: 275px; }
          .category { --radius: 190px; width: 78px; min-height: 45px; padding: 5px; gap: 4px; }
          .category-icon { font-size: 16px; }
          .category-name { font-size: 8px; }
          .center { width: 70px; height: 70px; }
          .store-image, .store-placeholder { width: 68px; height: 68px; }
          .results-title { font-size: 17px; }
        }

        @media (prefers-reduced-motion: reduce) {
          .radar-sweep::before,
          .radar-dot {
            animation: none;
          }

          .category,
          .action,
          .store-card,
          .center {
            transition: none;
          }
        }
      `}</style>

      <div className="container">
        <header className="header">
          <div className="brand">
            <span className="brand-dot" />
            MARCHIVA
          </div>
          <div className="subtitle">
            Découvrez les boutiques autour de vous.
          </div>
        </header>

        <div className="search">
          <input
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") handleSearch();
            }}
            placeholder="Que cherchez-vous autour de vous ?"
            aria-label="Rechercher un produit ou une boutique"
          />
          <button
            onClick={handleSearch}
            disabled={loading || !!loadingCategory}
            aria-label="Rechercher"
          >
            🔎
          </button>
        </div>

        <div className="radar-wrapper">
          {categories.map((category) => (
            <button
              key={category.name}
              type="button"
              className={`category ${getCategoryClass(category.name)} ${
                selectedCategory === category.name ? "active" : ""
              }`}
              onClick={() => handleCategory(category)}
              disabled={loading || !!loadingCategory}
              aria-pressed={selectedCategory === category.name}
              aria-label={`Rechercher la catégorie ${category.name}`}
              title={`Rechercher ${category.name}`}
            >
              <span className="category-icon">{category.icon}</span>
              <span className="category-name">{category.name}</span>
            </button>
          ))}

          <div className="radar">
            <div className="radar-glow" />
            <div className="radar-face">
              <div className="radar-grid" />
              <div className="ring ring-1" />
              <div className="ring ring-2" />
              <div className="ring ring-3" />
              <div className="ring ring-4" />
              <div className="radar-sweep" />
              <span className="radar-dot dot-a" />
              <span className="radar-dot dot-b" />
              <span className="radar-dot dot-c" />
              <span className="radar-dot dot-d" />

              <button
                type="button"
                className="center"
                onClick={handleMyLocation}
                disabled={loading || !!loadingCategory}
                aria-label="Trouver les boutiques proches de ma position"
              >
                <span className="center-small">
                  {loading ? "RECHERCHE" : "MA POSITION"}
                </span>
                {loading ? "..." : locationFound ? "LOCALISÉ" : "MOI"}
              </button>
            </div>
          </div>
        </div>

        <div className="status" role="status" aria-live="polite">
          {loading || loadingCategory
            ? `Recherche en cours${
                loadingCategory ? ` : ${loadingCategory}` : "..."
              }`
            : message}
        </div>

        <div className="actions">
          <button
            type="button"
            className="action"
            onClick={() => router.push("/recherche")}
          >
            🛍️ Produits
          </button>

          <button
            type="button"
            className="action"
            onClick={() => router.push("/boutiques")}
          >
            🏪 Boutiques
          </button>

          <button
            type="button"
            className="action"
            onClick={() => router.push("/favoris")}
          >
            ❤️ Favoris
          </button>

          <button
            type="button"
            className="action"
            onClick={handleRefresh}
            disabled={loading || !!loadingCategory}
          >
            🔄 Actualiser
          </button>
        </div>

        {showResults && (
          <section className="results">
            <div className="results-header">
              <div className="results-title">
                {selectedCategory
                  ? `Boutiques — ${selectedCategory}`
                  : locationFound
                  ? "Boutiques à proximité"
                  : "Résultats"}
              </div>
              <div className="results-count">
                {nearbyStores.length} résultat
                {nearbyStores.length !== 1 ? "s" : ""}
              </div>
            </div>

            {nearbyStores.length === 0 ? (
              <div className="empty">
                Aucune boutique correspondante pour le moment.
              </div>
            ) : (
              <div className="store-grid">
                {nearbyStores.map((store) => (
                  <button
                    type="button"
                    key={store.id}
                    className="store-card"
                    onClick={() => openStore(store.id)}
                    aria-label={`Ouvrir la boutique ${
                      store.nom_boutique || "sans nom"
                    }`}
                  >
                    {store.image ? (
                      <img
                        className="store-image"
                        src={store.image}
                        alt={store.nom_boutique || "Boutique MARCHIVA"}
                      />
                    ) : (
                      <div className="store-placeholder">🏪</div>
                    )}

                    <div className="store-info">
                      <div className="store-name">
                        {store.nom_boutique || "Boutique sans nom"}
                      </div>

                      <div className="store-location">
                        {[
                          store.quartier,
                          store.commune,
                          store.ville,
                        ]
                          .filter(Boolean)
                          .join(", ") || "Localisation non renseignée"}
                      </div>

                      {Number.isFinite(store.distance) &&
                        store.distance !== Number.POSITIVE_INFINITY && (
                          <div className="store-distance">
                            📍 {formatDistance(store.distance)}
                          </div>
                        )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
