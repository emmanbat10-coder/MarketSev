"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  Store,
  MapPin,
  Package,
  X,
  Sparkles,
  ArrowUpRight,
} from "lucide-react";
import { supabase } from "../../lib/supabase";

type StoreType = {
  id: number;
  user_id?: string | null;
  nom_boutique?: string | null;
  description?: string | null;
  ville?: string | null;
  commune?: string | null;
  quartier?: string | null;
  avenue?: string | null;
  meuble?: boolean | null;
  numero_magasin?: string | null;
  whatsapp?: string | null;
  horaires?: any;
  image?: string | null;
  created_at?: string | null;
  productCount: number;
  popularityScore: number;
  isPopular?: boolean;
  popularityRank?: number | null;
};

type ProductType = {
  id: number;
  store_id: number | null;
  disponible: boolean | null;
  status: string | null;
  created_at?: string | null;
};

function normalizeText(value: any): string {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const matrix: number[][] = [];

  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }

  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }

  return matrix[b.length][a.length];
}

function getSearchScore(store: StoreType, query: string): number {
  const search = normalizeText(query);

  if (!search) return 0;

  const fields = [
    {
      value: normalizeText(store.nom_boutique),
      exactScore: 100,
      containsScore: 80,
    },
    {
      value: normalizeText(store.ville),
      exactScore: 70,
      containsScore: 55,
    },
    {
      value: normalizeText(store.commune),
      exactScore: 65,
      containsScore: 50,
    },
    {
      value: normalizeText(store.quartier),
      exactScore: 60,
      containsScore: 45,
    },
    {
      value: normalizeText(store.avenue),
      exactScore: 55,
      containsScore: 40,
    },
    {
      value: normalizeText(store.description),
      exactScore: 30,
      containsScore: 25,
    },
  ];

  let bestScore = 0;

  for (const field of fields) {
    const value = field.value;

    if (!value) continue;

    if (value === search) {
      bestScore = Math.max(bestScore, field.exactScore);
      continue;
    }

    if (value.includes(search)) {
      bestScore = Math.max(bestScore, field.containsScore);
      continue;
    }

    const words = value.split(/\s+/);

    for (const word of words) {
      if (!word || word.length < 2) continue;

      const distance = levenshtein(search, word);
      const maxDistance = search.length <= 4 ? 1 : 2;

      if (distance <= maxDistance) {
        bestScore = Math.max(
          bestScore,
          field.containsScore - 5
        );
      }
    }
  }

  return bestScore;
}

function StoreImage({
  src,
  name,
}: {
  src?: string | null;
  name: string;
}) {
  const [imageError, setImageError] = useState(false);

  if (!src || imageError) {
    return (
      <div className="store-logo-fallback">
        <Store size={34} strokeWidth={2} />
      </div>
    );
  }

  const imageUrl = `${src}${src.includes("?") ? "&" : "?"}v=${encodeURIComponent(
    name
  )}`;

  return (
    <img
      src={imageUrl}
      alt={name}
      className="store-logo-image"
      onError={() => setImageError(true)}
    />
  );
}

export default function BoutiquesPage() {
  const [stores, setStores] = useState<StoreType[]>([]);
  const [products, setProducts] = useState<ProductType[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState("");

  useEffect(() => {
    loadStores();
  }, []);

  async function loadStores() {
    try {
      setLoading(true);

      /*
      ========================================================
      1. BOUTIQUES AVEC ABONNEMENT ACTIF
      ========================================================
      */

      const {
        data: activeStores,
        error: activeStoresError,
      } = await supabase.rpc("get_active_store_ids");

      if (activeStoresError) {
        console.error(
          "ERREUR get_active_store_ids :",
          activeStoresError
        );

        setStores([]);
        setProducts([]);
        return;
      }

      const activeStoreIds = (activeStores || [])
        .map((item: any) => Number(item.store_id))
        .filter((id: number) => Number.isFinite(id));

      if (activeStoreIds.length === 0) {
        setStores([]);
        setProducts([]);
        return;
      }

      /*
      ========================================================
      2. BOUTIQUES
      ========================================================
      */

      const {
        data: storesData,
        error: storesError,
      } = await supabase
        .from("stores")
        .select(`
          id,
          user_id,
          nom_boutique,
          description,
          ville,
          commune,
          quartier,
          avenue,
          meuble,
          numero_magasin,
          whatsapp,
          horaires,
          image,
          created_at
        `)
        .in("id", activeStoreIds);

      if (storesError) {
        console.error(
          "ERREUR STORES :",
          storesError
        );

        setStores([]);
        setProducts([]);
        return;
      }

      /*
      ========================================================
      3. PRODUITS
      ========================================================
      */

      const {
        data: productsData,
        error: productsError,
      } = await supabase
        .from("products")
        .select(
          "id, store_id, disponible, status, created_at"
        )
        .in("store_id", activeStoreIds);

      if (productsError) {
        console.error(
          "ERREUR PRODUITS :",
          productsError
        );
      }

      const allProducts: ProductType[] =
        productsData || [];

      /*
      ========================================================
      4. NOMBRE DE PRODUITS PAR BOUTIQUE
      ========================================================
      */

      const productCounts: Record<string, number> = {};

      allProducts.forEach((product) => {
        const storeId = String(product.store_id);

        if (
          product.disponible === true &&
          product.status === "active"
        ) {
          productCounts[storeId] =
            (productCounts[storeId] || 0) + 1;
        }
      });

      /*
      ========================================================
      5. SCORE INTERNE
      ========================================================
      */

      const storesWithScore: StoreType[] =
        (storesData || []).map((store: any) => {
          const productCount =
            productCounts[String(store.id)] || 0;

          const productScore = productCount * 10;

          let ageScore = 0;

          if (store.created_at) {
            const created = new Date(
              store.created_at
            ).getTime();

            const now = Date.now();

            const days = Math.max(
              0,
              (now - created) /
                (1000 * 60 * 60 * 24)
            );

            ageScore = Math.min(
              20,
              days / 7
            );
          }

          const popularityScore =
            productScore + ageScore;

          return {
            ...store,
            productCount,
            popularityScore,
          };
        });

      /*
      ========================================================
      6. TRI INTERNE
      ========================================================
      */

      storesWithScore.sort((a, b) => {
        if (
          b.popularityScore !==
          a.popularityScore
        ) {
          return (
            b.popularityScore -
            a.popularityScore
          );
        }

        return (
          new Date(
            b.created_at || 0
          ).getTime() -
          new Date(
            a.created_at || 0
          ).getTime()
        );
      });

      /*
      ========================================================
      7. CLASSEMENT INTERNE
      ========================================================
      */

      const finalStores =
        storesWithScore.map(
          (store, index) => ({
            ...store,
            isPopular: index < 10,
            popularityRank:
              index < 10
                ? index + 1
                : null,
          })
        );

      setStores(finalStores);
      setProducts(allProducts);
    } catch (error) {
      console.error(
        "ERREUR GÉNÉRALE STORES :",
        error
      );

      setStores([]);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }

  /*
  ==========================================================
  RECHERCHE INTELLIGENTE
  ==========================================================
  */

  const filteredStores = useMemo(() => {
    const query = normalizeText(searchText);

    if (!query) {
      return stores;
    }

    const results = stores
      .map((store) => ({
        ...store,
        searchScore: getSearchScore(
          store,
          query
        ),
      }))
      .filter(
        (store) =>
          store.searchScore > 0
      );

    results.sort((a, b) => {
      if (
        b.searchScore !==
        a.searchScore
      ) {
        return (
          b.searchScore -
          a.searchScore
        );
      }

      return (
        b.popularityScore -
        a.popularityScore
      );
    });

    return results;
  }, [stores, searchText]);

  /*
  ==========================================================
  CHARGEMENT
  ==========================================================
  */

  if (loading) {
    return (
      <>
        <div className="stores-loading">
          <div className="loading-decoration loading-decoration-one" />
          <div className="loading-decoration loading-decoration-two" />

          <div className="loading-icon">
            <Store
              size={30}
              color="#22C55E"
            />
          </div>

          <div className="loading-spinner" />

          <p>
            Chargement des boutiques...
          </p>
        </div>

        <style jsx>{`
          .stores-loading {
            min-height: calc(100vh - 80px);
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            background: #f8fafc;
            position: relative;
            overflow: hidden;
          }

          .loading-decoration {
            position: absolute;
            border-radius: 999px;
            pointer-events: none;
          }

          .loading-decoration-one {
            width: 220px;
            height: 220px;
            background: #dcfce7;
            opacity: 0.55;
            top: -100px;
            right: -70px;
          }

          .loading-decoration-two {
            width: 180px;
            height: 180px;
            background: #dbeafe;
            opacity: 0.45;
            bottom: -70px;
            left: -60px;
          }

          .loading-icon {
            width: 64px;
            height: 64px;
            border-radius: 20px;
            background: #dcfce7;
            display: flex;
            align-items: center;
            justify-content: center;
            margin-bottom: 15px;
          }

          .loading-spinner {
            width: 30px;
            height: 30px;
            border-radius: 50%;
            border: 3px solid #dcfce7;
            border-top-color: #22c55e;
            animation: spin 0.8s linear infinite;
          }

          .stores-loading p {
            margin-top: 14px;
            color: #64748b;
            font-size: 14px;
            font-weight: 600;
          }

          @keyframes spin {
            to {
              transform: rotate(360deg);
            }
          }
        `}</style>
      </>
    );
  }

  /*
  ==========================================================
  AFFICHAGE
  ==========================================================
  */

  return (
    <main className="stores-page">
      {/* DÉCORATIONS */}

      <div className="background-circle background-circle-one" />
      <div className="background-circle background-circle-two" />
      <div className="background-circle background-circle-three" />

      <div className="stores-content">
        {/* ==================================================
            HEADER
        ================================================== */}

        <header className="stores-header">
          <div className="header-text-container">
            <div className="small-header-label">
              <Sparkles
                size={13}
                color="#22C55E"
              />

              <span>
                MARKETSEV
              </span>
            </div>

            <h1>
              Boutiques
            </h1>

            <p>
              Découvrez les boutiques actives
              <br />
              disponibles sur MarketSev
            </p>
          </div>

          <div className="header-icon-outer">
            <div className="header-icon">
              <Store
                size={25}
                color="#22C55E"
              />
            </div>
          </div>
        </header>

        {/* ==================================================
            RECHERCHE
        ================================================== */}

        <div className="search-wrapper">
          <div className="search-box">
            <div className="search-icon-box">
              <Search
                size={20}
                color="#22C55E"
              />
            </div>

            <input
              type="text"
              placeholder="Rechercher une boutique..."
              placeholderColor="#94A3B8"
              value={searchText}
              onChange={(event) =>
                setSearchText(
                  event.target.value
                )
              }
              autoCapitalize="none"
              autoCorrect="off"
            />

            {searchText.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  setSearchText("")
                }
                className="clear-button"
                aria-label="Effacer la recherche"
              >
                <X
                  size={17}
                  color="#64748B"
                />
              </button>
            )}
          </div>
        </div>

        {/* ==================================================
            INDICATEUR RECHERCHE
        ================================================== */}

        {searchText.trim().length > 0 && (
          <div className="search-result-header">
            <div className="search-result-left">
              <div className="result-icon">
                <Search
                  size={14}
                  color="#22C55E"
                />
              </div>

              <span>
                {filteredStores.length}{" "}
                boutique
                {filteredStores.length !==
                1
                  ? "s"
                  : ""}{" "}
                trouvée
                {filteredStores.length !==
                1
                  ? "s"
                  : ""}
              </span>
            </div>
          </div>
        )}

        {/* ==================================================
            BANNIÈRE DÉCOUVERTE
        ================================================== */}

        {!searchText.trim() &&
          filteredStores.length > 0 && (
            <div className="discover-banner">
              <div className="discover-icon">
                <Store
                  size={17}
                  color="#22C55E"
                />
              </div>

              <div className="discover-text">
                <strong>
                  Explorez les boutiques
                </strong>

                <span>
                  Trouvez facilement ce que
                  vous recherchez.
                </span>
              </div>

              <ArrowUpRight
                size={19}
                color="#94A3B8"
              />
            </div>
          )}

        {/* ==================================================
            LISTE
        ================================================== */}

        {filteredStores.length === 0 ? (
          <div className="empty-box">
            <div className="empty-decoration-one" />

            <div className="empty-icon">
              <Store
                size={42}
                color="#94A3B8"
              />
            </div>

            <h2>
              Aucune boutique trouvée
            </h2>

            <p>
              {searchText.trim()
                ? "Essayez un autre nom, une autre ville ou un autre quartier."
                : "Aucune boutique avec un abonnement actif pour le moment."}
            </p>
          </div>
        ) : (
          <div className="stores-list">
            {filteredStores.map(
              (store) => {
                const productCount =
                  store.productCount;

                const imageUrl =
                  store.image
                    ? `${store.image}${
                        store.image.includes(
                          "?"
                        )
                          ? "&"
                          : "?"
                      }v=${store.id}`
                    : null;

                const address = [
                  store.commune,
                  store.quartier,
                  store.avenue,
                ]
                  .filter(Boolean)
                  .join(" • ");

                return (
                  <Link
                    key={store.id}
                    href={`/boutiques/${store.id}`}
                    className="store-card"
                  >
                    <div className="card-accent" />

                    {/* LOGO */}

                    <div className="logo-outer">
                      <div className="logo-box">
                        <StoreImage
                          src={imageUrl}
                          name={
                            store.nom_boutique ||
                            "Boutique"
                          }
                        />
                      </div>
                    </div>

                    {/* INFORMATIONS */}

                    <div className="store-info">
                      <h2>
                        {store.nom_boutique ||
                          "Boutique"}
                      </h2>

                      <div className="location-row">
                        <MapPin
                          size={14}
                          color="#64748B"
                        />

                        <span>
                          {store.ville ||
                            "RDC"}
                        </span>
                      </div>

                      {address && (
                        <p className="address">
                          {address}
                        </p>
                      )}

                      <div className="product-row">
                        <div className="product-icon">
                          <Package
                            size={13}
                            color="#22C55E"
                          />
                        </div>

                        <span className="products">
                          {productCount}{" "}
                          produit
                          {productCount !==
                          1
                            ? "s"
                            : ""}
                        </span>

                        <span className="active-badge">
                          <span className="active-dot" />
                          Active
                        </span>
                      </div>

                      <div className="view-button">
                        <span>
                          Voir la boutique
                        </span>

                        <ArrowUpRight
                          size={13}
                          color="#16A34A"
                        />
                      </div>
                    </div>
                  </Link>
                );
              }
            )}
          </div>
        )}
      </div>

      <style jsx>{`
        .stores-page {
          min-height: calc(100vh - 80px);
          background: #f8fafc;
          position: relative;
          overflow: hidden;
        }

        .background-circle {
          position: fixed;
          border-radius: 999px;
          pointer-events: none;
          z-index: 0;
        }

        .background-circle-one {
          width: 190px;
          height: 190px;
          background: #dcfce7;
          opacity: 0.45;
          top: 80px;
          right: -80px;
        }

        .background-circle-two {
          width: 150px;
          height: 150px;
          background: #dbeafe;
          opacity: 0.35;
          top: 350px;
          left: -90px;
        }

        .background-circle-three {
          width: 210px;
          height: 210px;
          background: #dcfce7;
          opacity: 0.25;
          bottom: -120px;
          right: -100px;
        }

        .stores-content {
          width: 100%;
          max-width: 1050px;
          margin: 0 auto;
          padding: 42px 24px 70px;
          position: relative;
          z-index: 1;
        }

        .stores-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          margin-bottom: 18px;
        }

        .header-text-container {
          min-width: 0;
        }

        .small-header-label {
          display: flex;
          align-items: center;
          gap: 5px;
          margin-bottom: 4px;
        }

        .small-header-label span {
          font-size: 10px;
          font-weight: 900;
          color: #16a34a;
          letter-spacing: 1.2px;
        }

        .stores-header h1 {
          margin: 0;
          font-size: 29px;
          line-height: 1.15;
          font-weight: 900;
          color: #111827;
          letter-spacing: -0.5px;
        }

        .stores-header p {
          margin: 5px 0 0;
          color: #64748b;
          font-size: 13px;
          line-height: 19px;
          font-weight: 500;
        }

        .header-icon-outer {
          width: 64px;
          height: 64px;
          flex: 0 0 64px;
          border-radius: 22px;
          background: rgba(255, 255, 255, 0.75);
          display: flex;
          align-items: center;
          justify-content: center;
          border: 1px solid #dcfce7;
        }

        .header-icon {
          width: 48px;
          height: 48px;
          border-radius: 16px;
          background: #dcfce7;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .search-wrapper {
          margin-bottom: 12px;
          position: relative;
          z-index: 3;
        }

        .search-box {
          min-height: 58px;
          background: #ffffff;
          border-radius: 20px;
          display: flex;
          align-items: center;
          padding: 10px;
          border: 1px solid #e2e8f0;
          box-shadow: 0 4px 10px rgba(0, 0, 0, 0.05);
        }

        .search-icon-box {
          width: 38px;
          height: 38px;
          flex: 0 0 38px;
          border-radius: 13px;
          background: #f0fdf4;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .search-box input {
          flex: 1;
          min-width: 0;
          height: 38px;
          margin-left: 10px;
          border: 0;
          outline: none;
          background: transparent;
          color: #111827;
          font-size: 15px;
          font-weight: 500;
        }

        .search-box input::placeholder {
          color: #94a3b8;
        }

        .clear-button {
          width: 34px;
          height: 34px;
          flex: 0 0 34px;
          border: 0;
          border-radius: 17px;
          background: #f1f5f9;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: 0.15s ease;
        }

        .clear-button:hover {
          background: #e2e8f0;
        }

        .search-result-header {
          display: flex;
          align-items: center;
          margin-bottom: 11px;
        }

        .search-result-left {
          display: flex;
          align-items: center;
        }

        .result-icon {
          width: 28px;
          height: 28px;
          border-radius: 10px;
          background: #dcfce7;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .search-result-left span {
          margin-left: 7px;
          color: #64748b;
          font-size: 12px;
          font-weight: 700;
        }

        .discover-banner {
          display: flex;
          align-items: center;
          gap: 10px;
          background: #ffffff;
          border-radius: 18px;
          padding: 11px 12px;
          margin-bottom: 13px;
          border: 1px solid #e2e8f0;
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.025);
        }

        .discover-icon {
          width: 38px;
          height: 38px;
          flex: 0 0 38px;
          border-radius: 13px;
          background: #dcfce7;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .discover-text {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
        }

        .discover-text strong {
          font-size: 13px;
          font-weight: 800;
          color: #111827;
        }

        .discover-text span {
          margin-top: 2px;
          font-size: 10px;
          color: #64748b;
        }

        .stores-list {
          display: flex;
          flex-direction: column;
          gap: 13px;
          padding-bottom: 40px;
        }

        .store-card {
          background: #ffffff;
          border-radius: 22px;
          padding: 15px;
          display: flex;
          align-items: center;
          border: 1px solid #e2e8f0;
          box-shadow: 0 3px 9px rgba(0, 0, 0, 0.045);
          position: relative;
          overflow: hidden;
          text-decoration: none;
          transition:
            transform 0.16s ease,
            box-shadow 0.16s ease,
            border-color 0.16s ease;
        }

        .store-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 22px rgba(15, 23, 42, 0.08);
          border-color: #bbf7d0;
        }

        .card-accent {
          position: absolute;
          left: 0;
          top: 18px;
          bottom: 18px;
          width: 4px;
          border-top-right-radius: 4px;
          border-bottom-right-radius: 4px;
          background: #22c55e;
        }

        .logo-outer {
          width: 80px;
          height: 80px;
          flex: 0 0 80px;
          border-radius: 50%;
          background: #f0fdf4;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-left: 3px;
        }

        .logo-box {
          width: 70px;
          height: 70px;
          border-radius: 50%;
          background: #dcfce7;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          border: 2px solid #ffffff;
        }

        .store-logo-image {
          width: 70px;
          height: 70px;
          object-fit: cover;
          display: block;
        }

        .store-logo-fallback {
          width: 70px;
          height: 70px;
          border-radius: 50%;
          background: #dcfce7;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .store-info {
          margin-left: 13px;
          flex: 1;
          min-width: 0;
          padding-right: 2px;
        }

        .store-info h2 {
          margin: 0 0 2px;
          padding-right: 5px;
          font-size: 17px;
          line-height: 1.25;
          font-weight: 900;
          color: #111827;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .location-row {
          display: flex;
          align-items: center;
          margin-top: 3px;
          min-width: 0;
        }

        .location-row span {
          margin-left: 5px;
          color: #64748b;
          font-size: 13px;
          font-weight: 500;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .address {
          margin: 5px 0 0;
          color: #94a3b8;
          font-size: 11px;
          line-height: 16px;
          padding-right: 4px;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .product-row {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 0;
          margin-top: 8px;
        }

        .product-icon {
          width: 25px;
          height: 25px;
          flex: 0 0 25px;
          border-radius: 8px;
          background: #dcfce7;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .products {
          margin-left: 5px;
          color: #22c55e;
          font-weight: 800;
          font-size: 12px;
        }

        .active-badge {
          display: inline-flex;
          align-items: center;
          margin-left: 9px;
          background: #f0fdf4;
          padding: 4px 7px;
          border-radius: 8px;
          color: #16a34a;
          font-size: 9px;
          font-weight: 800;
        }

        .active-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #22c55e;
          margin-right: 4px;
        }

        .view-button {
          margin-top: 9px;
          display: inline-flex;
          align-items: center;
          background: #f0fdf4;
          border-radius: 10px;
          padding: 7px 10px;
          color: #16a34a;
          font-size: 10px;
          font-weight: 800;
        }

        .view-button span {
          margin-right: 3px;
        }

        .empty-box {
          min-height: 380px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 65px 25px 40px;
          position: relative;
          text-align: center;
        }

        .empty-decoration-one {
          position: absolute;
          width: 130px;
          height: 130px;
          border-radius: 50%;
          background: #dcfce7;
          opacity: 0.4;
        }

        .empty-icon {
          width: 84px;
          height: 84px;
          border-radius: 28px;
          background: #f1f5f9;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 1px solid #e2e8f0;
          position: relative;
        }

        .empty-box h2 {
          margin: 16px 0 0;
          font-size: 18px;
          font-weight: 800;
          color: #111827;
          position: relative;
        }

        .empty-box p {
          margin: 8px 0 0;
          color: #64748b;
          font-size: 13px;
          line-height: 20px;
          max-width: 450px;
          position: relative;
        }

        @media (min-width: 768px) {
          .stores-list {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 14px;
          }
        }

        @media (max-width: 640px) {
          .stores-page {
            min-height: calc(100vh - 65px);
          }

          .stores-content {
            padding: 42px 15px 90px;
          }

          .stores-header h1 {
            font-size: 29px;
          }

          .header-icon-outer {
            width: 58px;
            height: 58px;
            flex-basis: 58px;
            border-radius: 20px;
          }

          .header-icon {
            width: 44px;
            height: 44px;
            border-radius: 14px;
          }

          .store-card {
            padding: 14px;
          }

          .logo-outer {
            width: 72px;
            height: 72px;
            flex-basis: 72px;
          }

          .logo-box,
          .store-logo-image,
          .store-logo-fallback {
            width: 64px;
            height: 64px;
          }

          .store-info {
            margin-left: 11px;
          }

          .store-info h2 {
            font-size: 16px;
          }

          .active-badge {
            margin-left: 7px;
          }
        }

        @media (max-width: 430px) {
          .stores-content {
            padding-left: 12px;
            padding-right: 12px;
          }

          .store-card {
            align-items: flex-start;
          }

          .logo-outer {
            margin-top: 2px;
          }

          .product-row {
            align-items: flex-start;
          }

          .active-badge {
            margin-top: 1px;
          }
        }
      `}</style>
    </main>
  );
}