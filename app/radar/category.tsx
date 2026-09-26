
import React, { useCallback, useEffect, useMemo, useState } from "react";

import {
  ActivityIndicator,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { router, useLocalSearchParams } from "expo-router";

import { supabase } from "../../services/supabase";

import { useTheme } from "../../lib/settings/ThemeContext";

import {
  classifyProduct,
  type RadarCategory,
} from "../../services/productClassifier";

type Store = {
  id: number;
  nom_boutique: string;
  image: string | null;
  ville: string | null;
  commune: string | null;
  quartier: string | null;
};

type Product = {
  id: number;
  nom: string;
  prix: number | null;
  prix_cdf: number | null;
  monnaie: string | null;
  categorie: string | null;
  image1: string | null;
  description: string | null;
  store_id: number;
  stores: Store | null;
};

export default function RadarCategoryScreen() {
  const params = useLocalSearchParams<{
    category?: string;
  }>();

  const categoryName = Array.isArray(params.category)
    ? params.category[0]
    : params.category || "Autres";

  const { darkMode } = useTheme();

  const isDark = darkMode;

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const loadProducts = useCallback(async () => {
    try {
      setLoading(true);

      console.log("======================================");
      console.log("🧠 RADAR INTELLIGENT");
      console.log("Catégorie Radar :", categoryName);
      console.log("======================================");

      // ---------------------------------------------------------
      // 1. BOUTIQUES ACTIVES
      // ---------------------------------------------------------

      const { data: activeStores, error: storesError } =
        await supabase.rpc("get_active_store_ids");

      if (storesError) {
        console.error(
          "Erreur récupération boutiques actives :",
          storesError
        );

        setProducts([]);
        return;
      }

      const activeStoreIds =
        activeStores?.map(
          (item: { store_id: number }) => item.store_id
        ) || [];

      console.log(
        "IDs boutiques actives Radar :",
        activeStoreIds
      );

      if (activeStoreIds.length === 0) {
        setProducts([]);
        return;
      }

      // ---------------------------------------------------------
      // 2. PRODUITS ACTIFS
      // ---------------------------------------------------------

      const { data, error } = await supabase
        .from("products")
        .select(`
          id,
          nom,
          prix,
          prix_cdf,
          monnaie,
          categorie,
          image1,
          description,
          store_id,
          stores (
            id,
            nom_boutique,
            image,
            ville,
            commune,
            quartier
          )
        `)
        .eq("disponible", true)
        .eq("status", "active")
        .in("store_id", activeStoreIds)
        .order("created_at", {
          ascending: false,
        });

      if (error) {
        console.error(
          "Erreur récupération produits Radar :",
          error
        );

        setProducts([]);
        return;
      }

      // ---------------------------------------------------------
      // 3. NORMALISATION DES DONNÉES
      // ---------------------------------------------------------

      const result: Product[] = (data ?? []).map((item) => ({
        id: item.id,
        nom: item.nom,
        prix: item.prix,
        prix_cdf: item.prix_cdf,
        monnaie: item.monnaie,
        categorie: item.categorie,
        image1: item.image1,
        description: item.description,
        store_id: item.store_id,
        stores: Array.isArray(item.stores)
          ? item.stores[0] ?? null
          : item.stores ?? null,
      }));

      console.log(
        "NOMBRE TOTAL PRODUITS ACTIFS :",
        result.length
      );

      // ---------------------------------------------------------
      // 4. CLASSIFICATION INTELLIGENTE
      // ---------------------------------------------------------

      const classifiedProducts = result.map((product) => {
        const classification = classifyProduct({
          categorie: product.categorie,
          nom: product.nom,
          description: product.description,
        });

        console.log("🧠 PRODUIT CLASSIFIÉ :", {
          id: product.id,
          nom: product.nom,
          categorieOriginale: product.categorie,
          grandeCategorie: classification.category,
          sousCategorie: classification.subcategory,
          score: classification.score,
        });

        return {
          product,
          classification,
        };
      });

      // ---------------------------------------------------------
      // 5. CATÉGORIE RADAR
      // ---------------------------------------------------------

      const validRadarCategories: RadarCategory[] = [
        "Téléphones",
        "Mode",
        "Maison",
        "Alimentation",
        "Automobile",
        "Électronique",
        "Beauté",
        "Services",
        "Autres",
      ];

      const radarCategory = validRadarCategories.includes(
        categoryName as RadarCategory
      )
        ? (categoryName as RadarCategory)
        : "Autres";

      const filteredProducts = classifiedProducts
        .filter(
          ({ classification }) =>
            classification.category === radarCategory
        )
        .map(({ product }) => product);

      console.log("======================================");
      console.log(
        "🎯 CATÉGORIE RADAR :",
        radarCategory
      );
      console.log(
        "🎯 NOMBRE DE PRODUITS TROUVÉS :",
        filteredProducts.length
      );
      console.log("======================================");

      setProducts(filteredProducts);
    } catch (error) {
      console.error(
        "Erreur inattendue Radar intelligent :",
        error
      );

      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [categoryName]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  // ---------------------------------------------------------
  // RECHERCHE LOCALE
  // ---------------------------------------------------------

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return products;
    }

    return products.filter((product) => {
      const store = product.stores;

      const searchableText = [
        product.nom,
        product.categorie,
        product.description,
        store?.nom_boutique,
        store?.ville,
        store?.commune,
        store?.quartier,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchableText.includes(query);
    });
  }, [products, search]);

  // ---------------------------------------------------------
  // PRIX USD
  // ---------------------------------------------------------

  const formatUsd = (product: Product) => {
    if (product.prix == null) {
      return null;
    }

    return `$${product.prix.toLocaleString()}`;
  };

  // ---------------------------------------------------------
  // PRIX CDF
  // ---------------------------------------------------------

  const formatCdf = (product: Product) => {
    if (product.prix_cdf == null) {
      return null;
    }

    return `${product.prix_cdf.toLocaleString()} CDF`;
  };

  // ---------------------------------------------------------
  // LOCALISATION
  // ---------------------------------------------------------

  const getLocation = (store: Store | null) => {
    if (!store) {
      return "Localisation inconnue";
    }

    return (
      store.ville ||
      store.commune ||
      store.quartier ||
      "Localisation inconnue"
    );
  };

  // ---------------------------------------------------------
  // PRODUIT
  // ---------------------------------------------------------

  const renderProduct = ({
    item,
  }: {
    item: Product;
  }) => {
    const store = item.stores;

    const usd = formatUsd(item);
    const cdf = formatCdf(item);

    return (
      <TouchableOpacity
        activeOpacity={0.9}
        style={[
          styles.productCard,
          {
            backgroundColor: isDark
              ? "#17221B"
              : "#FFFFFF",
            borderColor: isDark
              ? "#26382C"
              : "#E5E7EB",
          },
        ]}
        onPress={() => {
          router.push({
            pathname: "/product/[id]",
            params: {
              id: String(item.id),
            },
          });
        }}
      >
        {/* IMAGE */}

        <View style={styles.imageContainer}>
          {item.image1 ? (
            <Image
              source={{
                uri: item.image1,
              }}
              style={styles.productImage}
              resizeMode="cover"
            />
          ) : (
            <View
              style={[
                styles.noImage,
                {
                  backgroundColor: isDark
                    ? "#223127"
                    : "#F1F5F9",
                },
              ]}
            >
              <Text style={styles.noImageIcon}>
                📦
              </Text>

              <Text
                style={[
                  styles.noImageText,
                  {
                    color: isDark
                      ? "#9CA3AF"
                      : "#64748B",
                  },
                ]}
              >
                Pas d'image
              </Text>
            </View>
          )}

          {/* BADGE DISPONIBLE */}

          <View style={styles.availableBadge}>
            <View style={styles.availableDot} />

            <Text style={styles.availableText}>
              Disponible
            </Text>
          </View>
        </View>

        {/* INFORMATIONS */}

        <View style={styles.productInfo}>
          <Text
            numberOfLines={2}
            style={[
              styles.productName,
              {
                color: isDark
                  ? "#FFFFFF"
                  : "#111827",
              },
            ]}
          >
            {item.nom}
          </Text>

          {/* CATÉGORIE */}

          <View style={styles.categoryRow}>
            <Text
              numberOfLines={1}
              style={[
                styles.categoryText,
                {
                  color: isDark
                    ? "#86EFAC"
                    : "#16A34A",
                },
              ]}
            >
              {item.categorie || "Autres"}
            </Text>
          </View>

          {/* PRIX */}

          <View style={styles.priceContainer}>
            {usd && (
              <Text
                style={[
                  styles.usdPrice,
                  {
                    color: isDark
                      ? "#FFFFFF"
                      : "#111827",
                  },
                ]}
              >
                {usd}
              </Text>
            )}

            {cdf && (
              <Text
                numberOfLines={1}
                style={[
                  styles.cdfPrice,
                  {
                    color: isDark
                      ? "#A7F3D0"
                      : "#15803D",
                  },
                ]}
              >
                {cdf}
              </Text>
            )}

            {!usd && !cdf && (
              <Text
                style={[
                  styles.noPrice,
                  {
                    color: isDark
                      ? "#9CA3AF"
                      : "#64748B",
                  },
                ]}
              >
                Prix non disponible
              </Text>
            )}
          </View>

          {/* BOUTIQUE */}

          {store && (
            <View style={styles.storeContainer}>
              {store.image ? (
                <Image
                  source={{
                    uri: store.image,
                  }}
                  style={styles.storeLogo}
                />
              ) : (
                <View
                  style={[
                    styles.storeLogoPlaceholder,
                    {
                      backgroundColor: isDark
                        ? "#24362A"
                        : "#DCFCE7",
                    },
                  ]}
                >
                  <Text style={styles.storeLogoText}>
                    🏪
                  </Text>
                </View>
              )}

              <View style={styles.storeDetails}>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.storeName,
                    {
                      color: isDark
                        ? "#D1FAE5"
                        : "#166534",
                    },
                  ]}
                >
                  {store.nom_boutique}
                </Text>

                <Text
                  numberOfLines={1}
                  style={[
                    styles.locationText,
                    {
                      color: isDark
                        ? "#9CA3AF"
                        : "#64748B",
                    },
                  ]}
                >
                  📍 {getLocation(store)}
                </Text>
              </View>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  // ---------------------------------------------------------
  // ÉCRAN
  // ---------------------------------------------------------

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: isDark
            ? "#0D1510"
            : "#F8FAFC",
        },
      ]}
    >
      {/* HEADER */}

      <View
        style={[
          styles.header,
          {
            backgroundColor: isDark
              ? "#0D1510"
              : "#F8FAFC",
            borderBottomColor: isDark
              ? "#1F3025"
              : "#E5E7EB",
          },
        ]}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
          activeOpacity={0.7}
        >
          <Text
            style={[
              styles.backIcon,
              {
                color: isDark
                  ? "#FFFFFF"
                  : "#111827",
              },
            ]}
          >
            ‹
          </Text>
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text
            style={[
              styles.headerTitle,
              {
                color: isDark
                  ? "#FFFFFF"
                  : "#111827",
              },
            ]}
          >
            {categoryName}
          </Text>

          <Text
            style={[
              styles.headerSubtitle,
              {
                color: isDark
                  ? "#9CA3AF"
                  : "#64748B",
              },
            ]}
          >
            Découvre ce qui est disponible autour de toi
          </Text>
        </View>

        <View style={styles.headerRight}>
          <View
            style={[
              styles.radarMini,
              {
                backgroundColor: isDark
                  ? "#183021"
                  : "#DCFCE7",
              },
            ]}
          >
            <Text style={styles.radarMiniIcon}>
              ◉
            </Text>
          </View>
        </View>
      </View>

      {/* RECHERCHE */}

      <View style={styles.searchSection}>
        <View
          style={[
            styles.searchBox,
            {
              backgroundColor: isDark
                ? "#18231D"
                : "#FFFFFF",
              borderColor: isDark
                ? "#26382C"
                : "#E2E8F0",
            },
          ]}
        >
          <Text style={styles.searchIcon}>
            🔎
          </Text>

          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={`Rechercher dans ${categoryName}...`}
            placeholderTextColor={
              isDark ? "#6B7280" : "#94A3B8"
            }
            style={[
              styles.searchInput,
              {
                color: isDark
                  ? "#FFFFFF"
                  : "#111827",
              },
            ]}
            returnKeyType="search"
          />

          {search.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearch("")}
              style={styles.clearButton}
            >
              <Text
                style={[
                  styles.clearText,
                  {
                    color: isDark
                      ? "#CBD5E1"
                      : "#64748B",
                  },
                ]}
              >
                ×
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* CONTENU */}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator
            size="large"
            color="#22C55E"
          />

          <Text
            style={[
              styles.loadingText,
              {
                color: isDark
                  ? "#9CA3AF"
                  : "#64748B",
              },
            ]}
          >
            Recherche intelligente...
          </Text>
        </View>
      ) : (
        <>
          {/* BARRE DE RÉSULTATS */}

          <View style={styles.resultsHeader}>
            <View>
              <Text
                style={[
                  styles.resultsTitle,
                  {
                    color: isDark
                      ? "#FFFFFF"
                      : "#111827",
                  },
                ]}
              >
                {search
                  ? `${filteredProducts.length} résultat${
                      filteredProducts.length > 1
                        ? "s"
                        : ""
                    }`
                  : `${filteredProducts.length} produit${
                      filteredProducts.length > 1
                        ? "s"
                        : ""
                    }`}
              </Text>

              <Text
                style={[
                  styles.resultsSubtitle,
                  {
                    color: isDark
                      ? "#9CA3AF"
                      : "#64748B",
                  },
                ]}
              >
                Boutiques actives uniquement
              </Text>
            </View>

            <View
              style={[
                styles.categoryBadge,
                {
                  backgroundColor: isDark
                    ? "#183021"
                    : "#DCFCE7",
                },
              ]}
            >
              <Text
                style={[
                  styles.categoryBadgeText,
                  {
                    color: isDark
                      ? "#86EFAC"
                      : "#15803D",
                  },
                ]}
              >
                {categoryName}
              </Text>
            </View>
          </View>

          {filteredProducts.length === 0 ? (
            <View style={styles.center}>
              <View
                style={[
                  styles.emptyIcon,
                  {
                    backgroundColor: isDark
                      ? "#18291F"
                      : "#DCFCE7",
                  },
                ]}
              >
                <Text style={styles.emptyIconText}>
                  🔎
                </Text>
              </View>

              <Text
                style={[
                  styles.emptyTitle,
                  {
                    color: isDark
                      ? "#FFFFFF"
                      : "#111827",
                  },
                ]}
              >
                {search
                  ? "Aucun résultat"
                  : "Aucun produit trouvé"}
              </Text>

              <Text
                style={[
                  styles.emptyText,
                  {
                    color: isDark
                      ? "#9CA3AF"
                      : "#64748B",
                  },
                ]}
              >
                {search
                  ? "Essaie avec un autre mot ou une autre boutique."
                  : "Aucun produit correspondant à cette catégorie n'est actuellement disponible."}
              </Text>

              {search.length > 0 && (
                <TouchableOpacity
                  style={styles.resetButton}
                  onPress={() => setSearch("")}
                  activeOpacity={0.8}
                >
                  <Text style={styles.resetButtonText}>
                    Effacer la recherche
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <FlatList
              data={filteredProducts}
              keyExtractor={(item) =>
                String(item.id)
              }
              renderItem={renderProduct}
              numColumns={2}
              columnWrapperStyle={styles.row}
              contentContainerStyle={styles.list}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            />
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  header: {
    minHeight: 92,
    paddingTop: 42,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
  },

  backButton: {
    width: 42,
    height: 42,
    justifyContent: "center",
    alignItems: "center",
  },

  backIcon: {
    fontSize: 38,
    fontWeight: "300",
    lineHeight: 40,
  },

  headerCenter: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 8,
  },

  headerTitle: {
    fontSize: 19,
    fontWeight: "800",
  },

  headerSubtitle: {
    marginTop: 3,
    fontSize: 11,
    textAlign: "center",
  },

  headerRight: {
    width: 42,
    alignItems: "flex-end",
  },

  radarMini: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: "center",
    alignItems: "center",
  },

  radarMiniIcon: {
    color: "#22C55E",
    fontSize: 20,
    fontWeight: "700",
  },

  searchSection: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 4,
  },

  searchBox: {
    height: 50,
    borderRadius: 15,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
  },

  searchIcon: {
    fontSize: 18,
    marginRight: 9,
  },

  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },

  clearButton: {
    width: 30,
    height: 30,
    justifyContent: "center",
    alignItems: "center",
  },

  clearText: {
    fontSize: 25,
    fontWeight: "300",
  },

  resultsHeader: {
    paddingHorizontal: 15,
    paddingTop: 13,
    paddingBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  resultsTitle: {
    fontSize: 16,
    fontWeight: "800",
  },

  resultsSubtitle: {
    marginTop: 2,
    fontSize: 11,
  },

  categoryBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },

  categoryBadgeText: {
    fontSize: 11,
    fontWeight: "700",
  },

  list: {
    paddingHorizontal: 12,
    paddingBottom: 35,
  },

  row: {
    justifyContent: "space-between",
    marginBottom: 12,
  },

  productCard: {
    width: "48.5%",
    borderRadius: 17,
    borderWidth: 1,
    overflow: "hidden",
  },

  imageContainer: {
    width: "100%",
    height: 165,
    position: "relative",
  },

  productImage: {
    width: "100%",
    height: "100%",
  },

  availableBadge: {
    position: "absolute",
    top: 9,
    left: 9,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(22, 101, 52, 0.92)",
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },

  availableDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#86EFAC",
    marginRight: 5,
  },

  availableText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "700",
  },

  noImage: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  noImageIcon: {
    fontSize: 27,
    marginBottom: 5,
  },

  noImageText: {
    fontSize: 11,
  },

  productInfo: {
    padding: 11,
  },

  productName: {
    fontSize: 14,
    fontWeight: "800",
    lineHeight: 19,
    minHeight: 38,
  },

  categoryRow: {
    marginTop: 5,
  },

  categoryText: {
    fontSize: 10,
    fontWeight: "700",
  },

  priceContainer: {
    marginTop: 8,
    minHeight: 42,
  },

  usdPrice: {
    fontSize: 16,
    fontWeight: "900",
  },

  cdfPrice: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: "700",
  },

  noPrice: {
    fontSize: 11,
  },

  storeContainer: {
    marginTop: 9,
    paddingTop: 9,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#CBD5E1",
    flexDirection: "row",
    alignItems: "center",
  },

  storeLogo: {
    width: 27,
    height: 27,
    borderRadius: 14,
  },

  storeLogoPlaceholder: {
    width: 27,
    height: 27,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },

  storeLogoText: {
    fontSize: 13,
  },

  storeDetails: {
    flex: 1,
    marginLeft: 7,
  },

  storeName: {
    fontSize: 10.5,
    fontWeight: "800",
  },

  locationText: {
    marginTop: 2,
    fontSize: 9.5,
  },

  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 35,
  },

  loadingText: {
    marginTop: 12,
    fontSize: 14,
  },

  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 18,
  },

  emptyIconText: {
    fontSize: 30,
  },

  emptyTitle: {
    fontSize: 20,
    fontWeight: "800",
    textAlign: "center",
  },

  emptyText: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
  },

  resetButton: {
    marginTop: 18,
    backgroundColor: "#22C55E",
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
  },

  resetButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
});
