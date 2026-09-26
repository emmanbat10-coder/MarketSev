import React, {
  useCallback,
  useState,
} from "react";

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  StatusBar,
  useColorScheme,
  Alert,
} from "react-native";

import {
  router,
  useFocusEffect,
} from "expo-router";

import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  Heart,
  Store,
  ShoppingBag,
  Trash2,
  ChevronRight,
  MapPin,
  PackageOpen,
  ArrowLeft,
} from "lucide-react-native";

const FAVORITES_KEY = "marketsev_favorites";

type FavoriteItem = {
  id: string;
  type: "product" | "store";
  nom: string;
  image?: string | null;

  prix?: number | null;
  prix_cdf?: number | null;
  monnaie?: string | null;

  store_id?: number | string | null;

  ville?: string | null;
  commune?: string | null;
  quartier?: string | null;

  whatsapp?: string | null;
};

export default function FavoritesScreen() {
  const colorScheme = useColorScheme();
  const dark = colorScheme === "dark";

  const [favorites, setFavorites] =
    useState<FavoriteItem[]>([]);

  const [activeTab, setActiveTab] = useState<
    "all" | "product" | "store"
  >("all");

  const [loading, setLoading] = useState(true);

  const background = dark
    ? "#06110B"
    : "#F5F9F6";

  const card = dark
    ? "#0E1C15"
    : "#FFFFFF";

  const text = dark
    ? "#FFFFFF"
    : "#102018";

  const secondary = dark
    ? "#9FB1A6"
    : "#6B7B71";

  const border = dark
    ? "#1B3025"
    : "#E2EBE5";

  const green = "#22C55E";
  const red = "#EF4444";
  const blue = "#2563EB";

  /* =========================================================
     CHARGER LES FAVORIS
     ========================================================= */

  const loadFavorites = async () => {
    try {
      setLoading(true);

      const raw =
        await AsyncStorage.getItem(
          FAVORITES_KEY
        );

      if (!raw) {
        setFavorites([]);
        return;
      }

      const parsed = JSON.parse(raw);

      if (!Array.isArray(parsed)) {
        setFavorites([]);
        return;
      }

      setFavorites(parsed);
    } catch (error) {
      console.log(
        "Erreur chargement favoris:",
        error
      );

      setFavorites([]);
    } finally {
      setLoading(false);
    }
  };

  /* =========================================================
     ACTUALISATION AUTOMATIQUE
     ========================================================= */

  useFocusEffect(
    useCallback(() => {
      loadFavorites();
    }, [])
  );

  /* =========================================================
     COMPTEURS
     ========================================================= */

  const productFavorites =
    favorites.filter(
      (item) =>
        item.type === "product"
    );

  const storeFavorites =
    favorites.filter(
      (item) =>
        item.type === "store"
    );

  /* =========================================================
     FAVORIS AFFICHÉS
     ========================================================= */

  const displayedFavorites =
    activeTab === "product"
      ? productFavorites
      : activeTab === "store"
        ? storeFavorites
        : favorites;

  /* =========================================================
     SUPPRIMER UN FAVORI
     ========================================================= */

  const removeFavorite = async (
    item: FavoriteItem
  ) => {
    try {
      const nextFavorites =
        favorites.filter(
          (favorite) =>
            !(
              favorite.type ===
                item.type &&
              String(favorite.id) ===
                String(item.id)
            )
        );

      await AsyncStorage.setItem(
        FAVORITES_KEY,
        JSON.stringify(nextFavorites)
      );

      setFavorites(nextFavorites);
    } catch (error) {
      console.log(
        "Erreur suppression favori:",
        error
      );

      Alert.alert(
        "Erreur",
        "Impossible de supprimer ce favori pour le moment."
      );
    }
  };

  /* =========================================================
     CONFIRMATION SUPPRESSION
     ========================================================= */

  const confirmRemove = (
    item: FavoriteItem
  ) => {
    Alert.alert(
      "Retirer des favoris",
      `Voulez-vous retirer ${
        item.type === "store"
          ? "cette boutique"
          : "ce produit"
      } de vos favoris ?`,
      [
        {
          text: "Annuler",
          style: "cancel",
        },
        {
          text: "Retirer",
          style: "destructive",
          onPress: () =>
            removeFavorite(item),
        },
      ]
    );
  };

  /* =========================================================
     OUVRIR UN FAVORI
     ========================================================= */

  const openFavorite = (
    item: FavoriteItem
  ) => {
    if (item.type === "store") {
      router.push(
        `/store/${item.id}`
      );

      return;
    }

    router.push(
      `/product/${item.id}`
    );
  };

  /* =========================================================
     FORMAT PRIX
     ========================================================= */

  const formatPrice = (
    item: FavoriteItem
  ) => {
    if (
      item.prix !== null &&
      item.prix !== undefined
    ) {
      const price = Number(item.prix);

      if (Number.isFinite(price)) {
        return `${price.toLocaleString(
          "fr-FR"
        )} ${item.monnaie || "$"}`;
      }
    }

    if (
      item.prix_cdf !== null &&
      item.prix_cdf !== undefined
    ) {
      const priceCDF =
        Number(item.prix_cdf);

      if (Number.isFinite(priceCDF)) {
        return `${priceCDF.toLocaleString(
          "fr-FR"
        )} CDF`;
      }
    }

    return null;
  };

  /* =========================================================
     ADRESSE BOUTIQUE
     ========================================================= */

  const getStoreLocation = (
    item: FavoriteItem
  ) => {
    const parts = [
      item.quartier,
      item.commune,
      item.ville,
    ].filter(
      (value) =>
        value &&
        String(value).trim()
    );

    if (parts.length === 0) {
      return "Localisation non renseignée";
    }

    return parts.join(", ");
  };

  /* =========================================================
     CARTE PRODUIT
     ========================================================= */

  const renderProductCard = (
    item: FavoriteItem
  ) => {
    const price = formatPrice(item);

    return (
      <TouchableOpacity
        key={`product-${item.id}`}
        activeOpacity={0.86}
        onPress={() =>
          openFavorite(item)
        }
        style={[
          styles.favoriteCard,
          {
            backgroundColor: card,
            borderColor: border,
          },
        ]}
      >
        {/* IMAGE */}

        <View
          style={[
            styles.itemImageContainer,
            {
              backgroundColor: dark
                ? "#16261D"
                : "#F3F7F4",
            },
          ]}
        >
          {item.image ? (
            <Image
              source={{
                uri: item.image,
              }}
              style={
                styles.itemImage
              }
            />
          ) : (
            <ShoppingBag
              size={27}
              color={secondary}
              strokeWidth={1.8}
            />
          )}

          <View
            style={[
              styles.favoriteBadge,
              {
                backgroundColor: dark
                  ? "#17251D"
                  : "#FFFFFF",
              },
            ]}
          >
            <Heart
              size={13}
              color={red}
              fill={red}
            />
          </View>
        </View>

        {/* INFORMATIONS */}

        <View
          style={styles.itemContent}
        >
          <View
            style={
              styles.itemTitleRow
            }
          >
            <Text
              numberOfLines={2}
              style={[
                styles.itemTitle,
                { color: text },
              ]}
            >
              {item.nom ||
                "Produit"}
            </Text>

            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() =>
                confirmRemove(item)
              }
              style={
                styles.deleteButton
              }
            >
              <Trash2
                size={17}
                color={secondary}
                strokeWidth={2}
              />
            </TouchableOpacity>
          </View>

          {price && (
            <Text
              style={[
                styles.price,
                { color: green },
              ]}
            >
              {price}
            </Text>
          )}

          {item.store_id && (
            <View
              style={
                styles.smallInfoRow
              }
            >
              <Store
                size={12}
                color={secondary}
                strokeWidth={2}
              />

              <Text
                numberOfLines={1}
                style={[
                  styles.smallInfoText,
                  { color: secondary },
                ]}
              >
                Voir la boutique
              </Text>
            </View>
          )}

          <View
            style={
              styles.openRow
            }
          >
            <Text
              style={[
                styles.openText,
                { color: blue },
              ]}
            >
              Voir le produit
            </Text>

            <ChevronRight
              size={16}
              color={blue}
            />
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  /* =========================================================
     CARTE BOUTIQUE
     ========================================================= */

  const renderStoreCard = (
    item: FavoriteItem
  ) => {
    return (
      <TouchableOpacity
        key={`store-${item.id}`}
        activeOpacity={0.86}
        onPress={() =>
          openFavorite(item)
        }
        style={[
          styles.storeCard,
          {
            backgroundColor: card,
            borderColor: border,
          },
        ]}
      >
        {/* IMAGE */}

        <View
          style={[
            styles.storeImageContainer,
            {
              backgroundColor: dark
                ? "#16261D"
                : "#F3F7F4",
            },
          ]}
        >
          {item.image ? (
            <Image
              source={{
                uri: item.image,
              }}
              style={
                styles.storeImage
              }
            />
          ) : (
            <Store
              size={28}
              color={secondary}
              strokeWidth={1.8}
            />
          )}

          <View
            style={[
              styles.storeHeartBadge,
              {
                backgroundColor: dark
                  ? "#17251D"
                  : "#FFFFFF",
              },
            ]}
          >
            <Heart
              size={13}
              color={red}
              fill={red}
            />
          </View>
        </View>

        {/* INFORMATIONS */}

        <View
          style={styles.storeContent}
        >
          <View
            style={
              styles.itemTitleRow
            }
          >
            <Text
              numberOfLines={2}
              style={[
                styles.storeName,
                { color: text },
              ]}
            >
              {item.nom ||
                "Boutique"}
            </Text>

            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() =>
                confirmRemove(item)
              }
              style={
                styles.deleteButton
              }
            >
              <Trash2
                size={17}
                color={secondary}
                strokeWidth={2}
              />
            </TouchableOpacity>
          </View>

          <View
            style={
              styles.activeRow
            }
          >
            <View
              style={[
                styles.activeDot,
                {
                  backgroundColor:
                    green,
                },
              ]}
            />

            <Text
              style={[
                styles.activeText,
                { color: secondary },
              ]}
            >
              Boutique enregistrée
            </Text>
          </View>

          <View
            style={
              styles.locationRow
            }
          >
            <MapPin
              size={13}
              color={secondary}
              strokeWidth={2}
            />

            <Text
              numberOfLines={2}
              style={[
                styles.locationText,
                { color: secondary },
              ]}
            >
              {getStoreLocation(
                item
              )}
            </Text>
          </View>

          <View
            style={
              styles.openRow
            }
          >
            <Text
              style={[
                styles.openText,
                { color: green },
              ]}
            >
              Voir la boutique
            </Text>

            <ChevronRight
              size={16}
              color={green}
            />
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  /* =========================================================
     ÉTAT VIDE
     ========================================================= */

  const renderEmpty = () => {
    let title =
      "Aucun favori";

    let description =
      "Ajoutez des produits ou des boutiques à vos favoris pour les retrouver facilement.";

    if (
      activeTab === "product"
    ) {
      title =
        "Aucun produit favori";

      description =
        "Lorsque vous aimez un produit, ajoutez-le à vos favoris pour le retrouver ici.";
    }

    if (
      activeTab === "store"
    ) {
      title =
        "Aucune boutique favorite";

      description =
        "Ajoutez vos boutiques préférées à vos favoris pour les retrouver rapidement.";
    }

    return (
      <View
        style={[
          styles.emptyContainer,
          {
            backgroundColor: card,
            borderColor: border,
          },
        ]}
      >
        <View
          style={[
            styles.emptyIcon,
            {
              backgroundColor: dark
                ? "rgba(239,68,68,0.10)"
                : "#FEF2F2",
            },
          ]}
        >
          <Heart
            size={29}
            color={red}
            strokeWidth={1.8}
          />
        </View>

        <Text
          style={[
            styles.emptyTitle,
            { color: text },
          ]}
        >
          {title}
        </Text>

        <Text
          style={[
            styles.emptyDescription,
            { color: secondary },
          ]}
        >
          {description}
        </Text>

        <TouchableOpacity
          activeOpacity={0.84}
          onPress={() =>
            router.push("/search")
          }
          style={[
            styles.emptyButton,
            {
              backgroundColor:
                green,
            },
          ]}
        >
          <ShoppingBag
            size={17}
            color="#FFFFFF"
            strokeWidth={2.1}
          />

          <Text
            style={
              styles.emptyButtonText
            }
          >
            Découvrir les produits
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  /* =========================================================
     RENDU
     ========================================================= */

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor:
            background,
        },
      ]}
    >
      <StatusBar
        barStyle={
          dark
            ? "light-content"
            : "dark-content"
        }
        backgroundColor={
          background
        }
      />

      <ScrollView
        showsVerticalScrollIndicator={
          false
        }
        contentContainerStyle={
          styles.scrollContent
        }
      >
        {/* =====================================================
            HEADER
            ===================================================== */}

        <View
          style={styles.header}
        >
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() =>
              router.back()
            }
            style={[
              styles.backButton,
              {
                backgroundColor:
                  card,
                borderColor: border,
              },
            ]}
          >
            <ArrowLeft
              size={20}
              color={text}
              strokeWidth={2.1}
            />
          </TouchableOpacity>

          <View
            style={
              styles.headerCenter
            }
          >
            <View
              style={
                styles.brandRow
              }
            >
              <View
                style={[
                  styles.brandDot,
                  {
                    backgroundColor:
                      green,
                  },
                ]}
              />

              <Text
                style={[
                  styles.brand,
                  { color: green },
                ]}
              >
                MARKETSEV
              </Text>
            </View>

            <Text
              style={[
                styles.title,
                { color: text },
              ]}
            >
              Mes favoris
            </Text>
          </View>

          <View
            style={[
              styles.headerCount,
              {
                backgroundColor:
                  dark
                    ? "rgba(239,68,68,0.10)"
                    : "#FEF2F2",
              },
            ]}
          >
            <Heart
              size={17}
              color={red}
              fill={red}
            />

            <Text
              style={[
                styles.headerCountText,
                { color: red },
              ]}
            >
              {favorites.length}
            </Text>
          </View>
        </View>

        {/* =====================================================
            INTRO
            ===================================================== */}

        <View
          style={
            styles.introSection
          }
        >
          <Text
            style={[
              styles.introTitle,
              { color: text },
            ]}
          >
            Retrouvez vos découvertes
          </Text>

          <Text
            style={[
              styles.introText,
              { color: secondary },
            ]}
          >
            Vos produits et boutiques favoris
            sont enregistrés directement sur
            cet appareil.
          </Text>
        </View>

        {/* =====================================================
            STATISTIQUES
            ===================================================== */}

        <View
          style={styles.statsRow}
        >
          <View
            style={[
              styles.statCard,
              {
                backgroundColor:
                  card,
                borderColor: border,
              },
            ]}
          >
            <View
              style={[
                styles.statIcon,
                {
                  backgroundColor:
                    dark
                      ? "rgba(37,99,235,0.12)"
                      : "#EFF6FF",
                },
              ]}
            >
              <ShoppingBag
                size={18}
                color={blue}
                strokeWidth={2}
              />
            </View>

            <View>
              <Text
                style={[
                  styles.statNumber,
                  { color: text },
                ]}
              >
                {
                  productFavorites.length
                }
              </Text>

              <Text
                style={[
                  styles.statLabel,
                  { color: secondary },
                ]}
              >
                Produits
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.statCard,
              {
                backgroundColor:
                  card,
                borderColor: border,
              },
            ]}
          >
            <View
              style={[
                styles.statIcon,
                {
                  backgroundColor:
                    dark
                      ? "rgba(34,197,94,0.10)"
                      : "#F0FDF4",
                },
              ]}
            >
              <Store
                size={18}
                color={green}
                strokeWidth={2}
              />
            </View>

            <View>
              <Text
                style={[
                  styles.statNumber,
                  { color: text },
                ]}
              >
                {
                  storeFavorites.length
                }
              </Text>

              <Text
                style={[
                  styles.statLabel,
                  { color: secondary },
                ]}
              >
                Boutiques
              </Text>
            </View>
          </View>
        </View>

        {/* =====================================================
            FILTRES
            ===================================================== */}

        <View
          style={styles.tabsContainer}
        >
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() =>
              setActiveTab("all")
            }
            style={[
              styles.tab,
              activeTab === "all" &&
                styles.tabActive,
              {
                backgroundColor:
                  activeTab === "all"
                    ? green
                    : card,
                borderColor:
                  activeTab === "all"
                    ? green
                    : border,
              },
            ]}
          >
            <Heart
              size={16}
              color={
                activeTab === "all"
                  ? "#FFFFFF"
                  : secondary
              }
              fill={
                activeTab === "all"
                  ? "#FFFFFF"
                  : "transparent"
              }
            />

            <Text
              style={[
                styles.tabText,
                {
                  color:
                    activeTab === "all"
                      ? "#FFFFFF"
                      : secondary,
                },
              ]}
            >
              Tout
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() =>
              setActiveTab(
                "product"
              )
            }
            style={[
              styles.tab,
              {
                backgroundColor:
                  activeTab ===
                  "product"
                    ? blue
                    : card,
                borderColor:
                  activeTab ===
                  "product"
                    ? blue
                    : border,
              },
            ]}
          >
            <ShoppingBag
              size={16}
              color={
                activeTab ===
                "product"
                  ? "#FFFFFF"
                  : secondary
              }
            />

            <Text
              style={[
                styles.tabText,
                {
                  color:
                    activeTab ===
                    "product"
                      ? "#FFFFFF"
                      : secondary,
                },
              ]}
            >
              Produits
            </Text>

            <View
              style={[
                styles.tabCount,
                {
                  backgroundColor:
                    activeTab ===
                    "product"
                      ? "rgba(255,255,255,0.20)"
                      : dark
                        ? "#17251D"
                        : "#F1F5F2",
                },
              ]}
            >
              <Text
                style={[
                  styles.tabCountText,
                  {
                    color:
                      activeTab ===
                      "product"
                        ? "#FFFFFF"
                        : secondary,
                  },
                ]}
              >
                {
                  productFavorites.length
                }
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() =>
              setActiveTab(
                "store"
              )
            }
            style={[
              styles.tab,
              {
                backgroundColor:
                  activeTab ===
                  "store"
                    ? green
                    : card,
                borderColor:
                  activeTab ===
                  "store"
                    ? green
                    : border,
              },
            ]}
          >
            <Store
              size={16}
              color={
                activeTab === "store"
                  ? "#FFFFFF"
                  : secondary
              }
            />

            <Text
              style={[
                styles.tabText,
                {
                  color:
                    activeTab ===
                    "store"
                      ? "#FFFFFF"
                      : secondary,
                },
              ]}
            >
              Boutiques
            </Text>

            <View
              style={[
                styles.tabCount,
                {
                  backgroundColor:
                    activeTab ===
                    "store"
                      ? "rgba(255,255,255,0.20)"
                      : dark
                        ? "#17251D"
                        : "#F1F5F2",
                },
              ]}
            >
              <Text
                style={[
                  styles.tabCountText,
                  {
                    color:
                      activeTab ===
                      "store"
                        ? "#FFFFFF"
                        : secondary,
                  },
                ]}
              >
                {
                  storeFavorites.length
                }
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* =====================================================
            CONTENU
            ===================================================== */}

        <View
          style={styles.content}
        >
          {displayedFavorites.length ===
          0
            ? renderEmpty()
            : displayedFavorites.map(
                (item) =>
                  item.type ===
                  "store"
                    ? renderStoreCard(
                        item
                      )
                    : renderProductCard(
                        item
                      )
              )}
        </View>

        {/* =====================================================
            CONSEIL
            ===================================================== */}

        {favorites.length > 0 && (
          <View
            style={[
              styles.infoCard,
              {
                backgroundColor:
                  dark
                    ? "#0C2416"
                    : "#F0FDF4",
                borderColor:
                  dark
                    ? "#174B2B"
                    : "#DCFCE7",
              },
            ]}
          >
            <View
              style={[
                styles.infoIcon,
                {
                  backgroundColor:
                    dark
                      ? "rgba(34,197,94,0.14)"
                      : "#FFFFFF",
                },
              ]}
            >
              <Heart
                size={19}
                color={green}
                fill="transparent"
              />
            </View>

            <View
              style={
                styles.infoContent
              }
            >
              <Text
                style={[
                  styles.infoTitle,
                  { color: text },
                ]}
              >
                Vos favoris sont privés
              </Text>

              <Text
                style={[
                  styles.infoText,
                  { color: secondary },
                ]}
              >
                Ils sont conservés sur votre
                appareil et ne sont pas visibles
                par les autres utilisateurs.
              </Text>
            </View>
          </View>
        )}

        <View
          style={{ height: 30 }}
        />
      </ScrollView>
    </View>
  );
}

/* =============================================================
   STYLES
   ============================================================= */

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 42,
  },

  /* ==========================================================
     HEADER
     ========================================================== */

  header: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 55,
  },

  backButton: {
    width: 45,
    height: 45,
    borderRadius: 15,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  headerCenter: {
    flex: 1,
    marginLeft: 12,
  },

  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 3,
  },

  brandDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },

  brand: {
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.5,
  },

  title: {
    fontSize: 22,
    fontWeight: "900",
    letterSpacing: -0.4,
  },

  headerCount: {
    height: 39,
    minWidth: 50,
    paddingHorizontal: 11,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },

  headerCountText: {
    fontSize: 12,
    fontWeight: "900",
    marginLeft: 6,
  },

  /* ==========================================================
     INTRO
     ========================================================== */

  introSection: {
    marginTop: 21,
    marginBottom: 15,
  },

  introTitle: {
    fontSize: 16,
    fontWeight: "900",
    marginBottom: 5,
  },

  introText: {
    fontSize: 11,
    lineHeight: 17,
    maxWidth: 330,
  },

  /* ==========================================================
     STATS
     ========================================================== */

  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 17,
  },

  statCard: {
    width: "48.3%",
    minHeight: 75,
    borderRadius: 17,
    borderWidth: 1,
    padding: 11,
    flexDirection: "row",
    alignItems: "center",
  },

  statIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },

  statNumber: {
    fontSize: 18,
    fontWeight: "900",
    marginBottom: 1,
  },

  statLabel: {
    fontSize: 10,
    fontWeight: "600",
  },

  /* ==========================================================
     TABS
     ========================================================== */

  tabsContainer: {
    flexDirection: "row",
    gap: 7,
    marginBottom: 17,
  },

  tab: {
    minHeight: 42,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
  },

  tabActive: {
    borderWidth: 1,
  },

  tabText: {
    fontSize: 10,
    fontWeight: "900",
    marginLeft: 5,
  },

  tabCount: {
    minWidth: 21,
    height: 21,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 5,
    paddingHorizontal: 4,
  },

  tabCountText: {
    fontSize: 9,
    fontWeight: "900",
  },

  /* ==========================================================
     CONTENT
     ========================================================== */

  content: {
    width: "100%",
  },

  /* ==========================================================
     PRODUCT CARD
     ========================================================== */

  favoriteCard: {
    minHeight: 112,
    borderRadius: 18,
    borderWidth: 1,
    padding: 9,
    marginBottom: 10,
    flexDirection: "row",
  },

  itemImageContainer: {
    width: 94,
    height: 94,
    borderRadius: 15,
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },

  itemImage: {
    width: "100%",
    height: "100%",
  },

  favoriteBadge: {
    position: "absolute",
    right: 6,
    top: 6,
    width: 25,
    height: 25,
    borderRadius: 9,
    justifyContent: "center",
    alignItems: "center",
  },

  itemContent: {
    flex: 1,
    marginLeft: 11,
    minWidth: 0,
    paddingVertical: 2,
  },

  itemTitleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },

  itemTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: "900",
    lineHeight: 17,
    paddingRight: 5,
  },

  deleteButton: {
    width: 31,
    height: 31,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },

  price: {
    fontSize: 13,
    fontWeight: "900",
    marginTop: 3,
    marginBottom: 5,
  },

  smallInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },

  smallInfoText: {
    fontSize: 9,
    marginLeft: 4,
  },

  openRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 5,
  },

  openText: {
    fontSize: 9,
    fontWeight: "900",
  },

  /* ==========================================================
     STORE CARD
     ========================================================== */

  storeCard: {
    minHeight: 112,
    borderRadius: 18,
    borderWidth: 1,
    padding: 9,
    marginBottom: 10,
    flexDirection: "row",
  },

  storeImageContainer: {
    width: 94,
    height: 94,
    borderRadius: 17,
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },

  storeImage: {
    width: "100%",
    height: "100%",
  },

  storeHeartBadge: {
    position: "absolute",
    right: 6,
    top: 6,
    width: 25,
    height: 25,
    borderRadius: 9,
    justifyContent: "center",
    alignItems: "center",
  },

  storeContent: {
    flex: 1,
    marginLeft: 11,
    minWidth: 0,
    paddingVertical: 2,
  },

  storeName: {
    flex: 1,
    fontSize: 14,
    fontWeight: "900",
    lineHeight: 18,
    paddingRight: 5,
  },

  activeRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
    marginBottom: 5,
  },

  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 5,
  },

  activeText: {
    fontSize: 9,
    fontWeight: "700",
  },

  locationRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    minWidth: 0,
  },

  locationText: {
    flex: 1,
    fontSize: 9,
    lineHeight: 14,
    marginLeft: 4,
  },

  /* ==========================================================
     EMPTY
     ========================================================== */

  emptyContainer: {
    minHeight: 310,
    borderRadius: 21,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 25,
    paddingVertical: 30,
  },

  emptyIcon: {
    width: 67,
    height: 67,
    borderRadius: 21,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 15,
  },

  emptyTitle: {
    fontSize: 16,
    fontWeight: "900",
    textAlign: "center",
    marginBottom: 7,
  },

  emptyDescription: {
    fontSize: 10,
    lineHeight: 16,
    textAlign: "center",
    maxWidth: 290,
  },

  emptyButton: {
    minHeight: 43,
    borderRadius: 14,
    paddingHorizontal: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 18,
  },

  emptyButtonText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "900",
    marginLeft: 7,
  },

  /* ==========================================================
     INFO
     ========================================================== */

  infoCard: {
    minHeight: 76,
    borderRadius: 18,
    borderWidth: 1,
    padding: 11,
    flexDirection: "row",
    alignItems: "center",
    marginTop: 7,
  },

  infoIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },

  infoContent: {
    flex: 1,
    marginLeft: 10,
  },

  infoTitle: {
    fontSize: 11,
    fontWeight: "900",
    marginBottom: 3,
  },

  infoText: {
    fontSize: 9,
    lineHeight: 14,
  },
});