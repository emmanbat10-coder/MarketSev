
import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Pressable,
  TextInput,
  RefreshControl,
  Alert,
  Animated,
  Image,
} from "react-native";

import {
  Package,
  Search,
  Store,
  MapPin,
  CheckCircle2,
  Eye,
  EyeOff,
  Ban,
  RotateCcw,
  ChevronRight,
  XCircle,
  Sparkles,
  Tag,
  CircleAlert,
} from "lucide-react-native";

import { supabase } from "../../services/supabase";


// ======================================================
// TYPES
// ======================================================

type Product = {
  id: number;

  nom?: string;

  prix?: number;
  prix_cdf?: string;
  prix_monnaie?: string;
  monnaie?: string;

  promotion?: string;

  disponible?: boolean;

  image1?: string;

  description?: string;

  categorie?: string;

  shop_name?: string;

  city?: string;
  commune?: string;
  quartier?: string;
  avenue?: string;

  store_id?: number;

  merchant_id?: string;

  status?: string;

  created_at?: string;
};


// ======================================================
// COULEURS
// ======================================================

const COLORS = {
  primary: "#16A34A",
  primaryDark: "#15803D",
  primaryDeep: "#166534",
  primaryLight: "#DCFCE7",
  primarySoft: "#F0FDF4",

  background: "#F3F7F4",
  white: "#FFFFFF",

  text: "#102A1B",
  textSecondary: "#64748B",
  muted: "#94A3B8",
  border: "#E2E8F0",

  danger: "#DC2626",
  dangerLight: "#FEE2E2",

  warning: "#D97706",
  warningLight: "#FEF3C7",

  blue: "#2563EB",
  blueLight: "#DBEAFE",
};


// ======================================================
// PRINCIPAL
// ======================================================

export default function AdminProducts() {

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [products, setProducts] =
    useState<Product[]>([]);

  const [search, setSearch] =
    useState("");

  const [filter, setFilter] =
    useState<
      "all" | "active" | "hidden"
    >("all");


  // ====================================================
  // ANIMATION HEADER
  // ====================================================

  const headerOpacity =
    useRef(
      new Animated.Value(0)
    ).current;

  const headerTranslate =
    useRef(
      new Animated.Value(-15)
    ).current;


  // ====================================================
  // INITIALISATION
  // ====================================================

  useEffect(() => {

    loadProducts();

    Animated.parallel([

      Animated.timing(
        headerOpacity,
        {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }
      ),

      Animated.timing(
        headerTranslate,
        {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }
      ),

    ]).start();

  }, []);


  // ====================================================
  // CHARGER LES PRODUITS
  // ====================================================

  async function loadProducts() {

    try {

      setLoading(true);

      const {
        data,
        error,
      } =
        await supabase
          .from("products")
          .select("*")
          .order(
            "created_at",
            {
              ascending: false,
            }
          );


      if (error) {

        console.log(
          "ERREUR PRODUITS :",
          error
        );

        Alert.alert(
          "Erreur",
          "Impossible de charger les produits."
        );

        return;

      }


      setProducts(
        data || []
      );

    }

    catch (error) {

      console.log(
        "ERREUR PRODUITS :",
        error
      );

      Alert.alert(
        "Erreur",
        "Une erreur est survenue."
      );

    }

    finally {

      setLoading(false);
      setRefreshing(false);

    }

  }


  // ====================================================
  // REFRESH
  // ====================================================

  function refreshProducts() {

    setRefreshing(true);

    loadProducts();

  }


  // ====================================================
  // FILTRAGE
  // ====================================================

  const filtered =
    useMemo(() => {

      const value =
        search
          .trim()
          .toLowerCase();


      return products.filter(
        (product) => {

          const matchesSearch =
            !value ||
            [
              product.nom,
              product.shop_name,
              product.categorie,
              product.city,
              product.commune,
              product.quartier,
              product.avenue,
              product.description,
            ]
              .filter(Boolean)
              .join(" ")
              .toLowerCase()
              .includes(value);


          const hidden =
            product.status ===
            "hidden";


          const matchesFilter =
            filter === "all"
              ? true
              : filter === "active"
                ? !hidden
                : hidden;


          return (
            matchesSearch &&
            matchesFilter
          );

        }
      );

    }, [
      products,
      search,
      filter,
    ]);


  // ====================================================
  // STATISTIQUES
  // ====================================================

  const total =
    products.length;


  const hidden =
    products.filter(
      (item) =>
        item.status ===
        "hidden"
    ).length;


  const active =
    total - hidden;


  // ====================================================
  // MASQUER
  // ====================================================

  function hideProduct(
    product: Product
  ) {

    Alert.alert(

      "Masquer le produit",

      `Voulez-vous masquer "${product.nom || "ce produit"}" ?`,

      [

        {
          text: "Annuler",
          style: "cancel",
        },

        {

          text: "Masquer",

          style: "destructive",

          onPress:
            async () => {

              try {

                const {
                  error,
                } =
                  await supabase
                    .from("products")
                    .update({
                      status:
                        "hidden",
                    })
                    .eq(
                      "id",
                      product.id
                    );


                if (error) {

                  console.log(
                    "ERREUR MASQUAGE :",
                    error
                  );

                  Alert.alert(
                    "Erreur",
                    "Impossible de masquer le produit."
                  );

                  return;

                }


                setProducts(
                  (previous) =>
                    previous.map(
                      (item) =>
                        item.id ===
                        product.id
                          ? {
                              ...item,
                              status:
                                "hidden",
                            }
                          : item
                    )
                );


                Alert.alert(
                  "Produit masqué",
                  `"${product.nom || "Le produit"}" n'est plus actif.`
                );

              }

              catch (error) {

                console.log(
                  "ERREUR MASQUAGE :",
                  error
                );

                Alert.alert(
                  "Erreur",
                  "Une erreur est survenue."
                );

              }

            },

        },

      ]

    );

  }


  // ====================================================
  // RÉACTIVER
  // ====================================================

  function activateProduct(
    product: Product
  ) {

    Alert.alert(

      "Réactiver le produit",

      `Voulez-vous réactiver "${product.nom || "ce produit"}" ?`,

      [

        {
          text: "Annuler",
          style: "cancel",
        },

        {

          text: "Réactiver",

          onPress:
            async () => {

              try {

                const {
                  error,
                } =
                  await supabase
                    .from("products")
                    .update({
                      status:
                        "active",
                    })
                    .eq(
                      "id",
                      product.id
                    );


                if (error) {

                  console.log(
                    "ERREUR RÉACTIVATION :",
                    error
                  );

                  Alert.alert(
                    "Erreur",
                    "Impossible de réactiver le produit."
                  );

                  return;

                }


                setProducts(
                  (previous) =>
                    previous.map(
                      (item) =>
                        item.id ===
                        product.id
                          ? {
                              ...item,
                              status:
                                "active",
                            }
                          : item
                    )
                );


                Alert.alert(
                  "Produit réactivé",
                  `"${product.nom || "Le produit"}" est maintenant actif.`
                );

              }

              catch (error) {

                console.log(
                  "ERREUR RÉACTIVATION :",
                  error
                );

                Alert.alert(
                  "Erreur",
                  "Une erreur est survenue."
                );

              }

            },

        },

      ]

    );

  }


  // ====================================================
  // LOADING
  // ====================================================

  if (loading) {

    return (

      <View
        style={
          styles.loadingScreen
        }
      >

        <View
          style={
            styles.loadingIcon
          }
        >

          <Package
            size={30}
            color={
              COLORS.primary
            }
          />

        </View>

        <ActivityIndicator
          size="small"
          color={
            COLORS.primary
          }
        />

        <Text
          style={
            styles.loadingText
          }
        >
          Chargement des produits...
        </Text>

      </View>

    );

  }


  // ====================================================
  // RENDU
  // ====================================================

  return (

    <View
      style={
        styles.container
      }
    >

      <FlatList

        data={filtered}

        keyExtractor={(item) =>
          String(item.id)
        }

        showsVerticalScrollIndicator={
          false
        }

        contentContainerStyle={
          styles.listContent
        }

        refreshControl={

          <RefreshControl

            refreshing={
              refreshing
            }

            onRefresh={
              refreshProducts
            }

            colors={[
              COLORS.primary
            ]}

            tintColor={
              COLORS.primary
            }

          />

        }


        ListHeaderComponent={

          <Animated.View

            style={[
              styles.headerWrapper,

              {
                opacity:
                  headerOpacity,

                transform: [
                  {
                    translateY:
                      headerTranslate,
                  },
                ],
              },

            ]}

          >

            {/* ========================================
                HERO
            ======================================== */}

            <View
              style={
                styles.hero
              }
            >

              <View
                style={
                  styles.heroCircle
                }
              />

              <View
                style={
                  styles.heroCircleSmall
                }
              />


              <View
                style={
                  styles.heroContent
                }
              >

                <View
                  style={
                    styles.heroTop
                  }
                >

                  <View>

                    <Text
                      style={
                        styles.heroEyebrow
                      }
                    >
                      ADMINISTRATION
                    </Text>

                    <Text
                      style={
                        styles.heroTitle
                      }
                    >
                      Produits
                    </Text>

                  </View>


                  <View
                    style={
                      styles.heroIcon
                    }
                  >

                    <Package
                      size={25}
                      color={
                        COLORS.white
                      }
                    />

                  </View>

                </View>


                <Text
                  style={
                    styles.heroSubtitle
                  }
                >
                  Gérez les produits publiés
                  sur MarketSev.
                </Text>


                {/* RECHERCHE */}

                <View
                  style={
                    styles.searchContainer
                  }
                >

                  <Search
                    size={19}
                    color={
                      COLORS.muted
                    }
                  />

                  <TextInput

                    value={
                      search
                    }

                    onChangeText={
                      setSearch
                    }

                    placeholder=
                      "Rechercher un produit..."

                    placeholderTextColor=
                      "#94A3B8"

                    style={
                      styles.searchInput
                    }

                    autoCapitalize=
                      "none"

                    autoCorrect={
                      false
                    }

                  />

                  {search.length >
                    0 && (

                    <Pressable
                      onPress={() =>
                        setSearch("")
                      }
                      hitSlop={10}
                    >

                      <XCircle
                        size={19}
                        color={
                          COLORS.muted
                        }
                      />

                    </Pressable>

                  )}

                </View>

              </View>

            </View>


            {/* ========================================
                STATISTIQUES
            ======================================== */}

            <View
              style={
                styles.statsGrid
              }
            >

              <StatCard

                icon={
                  <Package
                    size={19}
                    color={
                      COLORS.primary
                    }
                  />
                }

                value={
                  total
                }

                label="Total"

                active={
                  filter ===
                  "all"
                }

                onPress={() =>
                  setFilter(
                    "all"
                  )
                }

              />


              <StatCard

                icon={
                  <CheckCircle2
                    size={19}
                    color={
                      COLORS.primary
                    }
                  />
                }

                value={
                  active
                }

                label="Actifs"

                active={
                  filter ===
                  "active"
                }

                onPress={() =>
                  setFilter(
                    "active"
                  )
                }

              />


              <StatCard

                icon={
                  <Ban
                    size={19}
                    color={
                      COLORS.danger
                    }
                  />
                }

                value={
                  hidden
                }

                label="Masqués"

                active={
                  filter ===
                  "hidden"
                }

                onPress={() =>
                  setFilter(
                    "hidden"
                  )
                }

                danger

              />

            </View>


            {/* ========================================
                SECTION
            ======================================== */}

            <View
              style={
                styles.sectionHeader
              }
            >

              <View>

                <Text
                  style={
                    styles.sectionTitle
                  }
                >
                  Liste des produits
                </Text>

                <Text
                  style={
                    styles.sectionSubtitle
                  }
                >
                  {filtered.length} résultat
                  {filtered.length !==
                    1
                    ? "s"
                    : ""}
                </Text>

              </View>


              <View
                style={
                  styles.filterBadge
                }
              >

                <Sparkles
                  size={14}
                  color={
                    COLORS.primary
                  }
                />

                <Text
                  style={
                    styles.filterBadgeText
                  }
                >
                  {filter ===
                    "all"
                    ? "Tous"
                    : filter ===
                        "active"
                      ? "Actifs"
                      : "Masqués"}
                </Text>

              </View>

            </View>

          </Animated.View>

        }


        renderItem={({
          item,
          index,
        }) => (

          <ProductCard

            product={
              item
            }

            index={
              index
            }

            onHide={
              hideProduct
            }

            onActivate={
              activateProduct
            }

          />

        )}


        ListEmptyComponent={

          <View
            style={
              styles.empty
            }
          >

            <View
              style={
                styles.emptyIcon
              }
            >

              <Package
                size={38}
                color={
                  COLORS.muted
                }
              />

            </View>


            <Text
              style={
                styles.emptyTitle
              }
            >
              Aucun produit
            </Text>


            <Text
              style={
                styles.emptyText
              }
            >
              {search
                ? "Aucun produit ne correspond à votre recherche."
                : "Aucun produit ne correspond à ce filtre."}
            </Text>


            {(search ||
              filter !==
                "all") && (

              <Pressable

                style={
                  styles.resetButton
                }

                onPress={() => {

                  setSearch("");
                  setFilter(
                    "all"
                  );

                }}

              >

                <Text
                  style={
                    styles.resetButtonText
                  }
                >
                  Réinitialiser
                </Text>

              </Pressable>

            )}

          </View>

        }

      />

    </View>

  );

}


// ======================================================
// STAT CARD
// ======================================================

function StatCard({
  icon,
  value,
  label,
  active,
  onPress,
  danger,
}: {
  icon: React.ReactNode;
  value: number;
  label: string;
  active: boolean;
  onPress: () => void;
  danger?: boolean;
}) {

  return (

    <Pressable

      onPress={
        onPress
      }

      style={({ pressed }) => [

        styles.statCard,

        active &&
          styles.statCardActive,

        danger &&
          active &&
          styles.statCardDangerActive,

        pressed &&
          styles.pressed,

      ]}

    >

      <View
        style={[
          styles.statIcon,

          danger &&
            styles.statIconDanger,
        ]}
      >

        {icon}

      </View>


      <Text
        style={[
          styles.statValue,

          danger &&
            styles.statValueDanger,
        ]}
      >
        {value}
      </Text>


      <Text
        style={
          styles.statLabel
        }
      >
        {label}
      </Text>

    </Pressable>

  );

}


// ======================================================
// PRODUCT CARD
// ======================================================

function ProductCard({
  product,
  index,
  onHide,
  onActivate,
}: {
  product: Product;
  index: number;
  onHide: (
    product: Product
  ) => void;
  onActivate: (
    product: Product
  ) => void;
}) {

  const translateY =
    useRef(
      new Animated.Value(18)
    ).current;

  const opacity =
    useRef(
      new Animated.Value(0)
    ).current;


  useEffect(() => {

    const delay =
      Math.min(
        index * 70,
        350
      );


    Animated.parallel([

      Animated.timing(
        opacity,
        {
          toValue: 1,
          duration: 380,
          delay,
          useNativeDriver: true,
        }
      ),

      Animated.timing(
        translateY,
        {
          toValue: 0,
          duration: 380,
          delay,
          useNativeDriver: true,
        }
      ),

    ]).start();

  }, []);


  const hidden =
    product.status ===
    "hidden";


  const address = [
    product.city,
    product.commune,
    product.quartier,
  ]
    .filter(Boolean)
    .join(" • ");


  return (

    <Animated.View

      style={[
        styles.cardWrapper,

        {
          opacity,
          transform: [
            {
              translateY,
            },
          ],
        },

      ]}

    >

      <View
        style={[
          styles.productCard,

          hidden &&
            styles.productCardHidden,
        ]}
      >

        {/* ==========================================
            ACCENT
        ========================================== */}

        <View
          style={[
            styles.cardAccent,

            hidden &&
              styles.cardAccentHidden,
          ]}
        />


        {/* ==========================================
            IMAGE
        ========================================== */}

        <View
          style={
            styles.imageContainer
          }
        >

          {product.image1 ? (

            <Image

              source={{
                uri:
                  product.image1,
              }}

              style={
                styles.productImage
              }

              resizeMode="cover"

            />

          ) : (

            <View
              style={
                styles.noImage
              }
            >

              <Package
                size={42}
                color={
                  COLORS.muted
                }
              />

              <Text
                style={
                  styles.noImageText
                }
              >
                Pas d'image
              </Text>

            </View>

          )}


          {/* OVERLAY */}

          {hidden && (

            <View
              style={
                styles.hiddenOverlay
              }
            >

              <EyeOff
                size={22}
                color={
                  COLORS.white
                }
              />

              <Text
                style={
                  styles.hiddenOverlayText
                }
              >
                PRODUIT MASQUÉ
              </Text>

            </View>

          )}


          {/* STATUT */}

          <View
            style={[
              styles.statusBadge,

              hidden
                ? styles.statusBadgeHidden
                : styles.statusBadgeActive,
            ]}
          >

            {hidden ? (

              <EyeOff
                size={13}
                color={
                  COLORS.danger
                }
              />

            ) : (

              <CheckCircle2
                size={13}
                color={
                  COLORS.primaryDark
                }
              />

            )}


            <Text
              style={[
                styles.statusText,

                {
                  color:
                    hidden
                      ? COLORS.danger
                      : COLORS.primaryDark,
                },
              ]}
            >
              {hidden
                ? "Masqué"
                : "Actif"}
            </Text>

          </View>

        </View>


        {/* ==========================================
            HEADER PRODUIT
        ========================================== */}

        <View
          style={
            styles.productHeader
          }
        >

          <View
            style={
              styles.productMain
            }
          >

            <Text
              style={
                styles.productName
              }
              numberOfLines={2}
            >
              {product.nom ||
                "Produit sans nom"}
            </Text>


            {product.categorie ? (

              <View
                style={
                  styles.categoryBadge
                }
              >

                <Tag
                  size={12}
                  color={
                    COLORS.blue
                  }
                />

                <Text
                  style={
                    styles.categoryText
                  }
                  numberOfLines={1}
                >
                  {product.categorie}
                </Text>

              </View>

            ) : null}

          </View>


          <View
            style={
              styles.productArrow
            }
          >

            <ChevronRight
              size={19}
              color={
                COLORS.muted
              }
            />

          </View>

        </View>


        {/* ==========================================
            PRIX
        ========================================== */}

        <View
          style={
            styles.priceBlock
          }
        >

          <View
            style={
              styles.priceIcon
            }
          >

            <Text
              style={
                styles.currencySymbol
              }
            >
              $
            </Text>

          </View>


          <View
            style={
              styles.priceContent
            }
          >

            <Text
              style={
                styles.priceLabel
              }
            >
              PRIX
            </Text>

            <Text
              style={
                styles.priceText
              }
            >
              {formatPrice(
                product
              )}
            </Text>

          </View>

        </View>


        {/* ==========================================
            INFORMATIONS
        ========================================== */}

        <View
          style={
            styles.infoBlock
          }
        >

          {product.shop_name ? (

            <View
              style={
                styles.infoItem
              }
            >

              <View
                style={
                  styles.infoIcon
                }
              >

                <Store
                  size={15}
                  color={
                    COLORS.primary
                  }
                />

              </View>

              <Text
                style={
                  styles.infoText
                }
                numberOfLines={1}
              >
                {product.shop_name}
              </Text>

            </View>

          ) : null}


          {address ? (

            <View
              style={
                styles.infoItem
              }
            >

              <View
                style={
                  styles.infoIcon
                }
              >

                <MapPin
                  size={15}
                  color={
                    COLORS.primary
                  }
                />

              </View>

              <Text
                style={
                  styles.infoText
                }
                numberOfLines={1}
              >
                {address}
              </Text>

            </View>

          ) : null}


          {product.avenue ? (

            <View
              style={
                styles.infoItem
              }
            >

              <View
                style={
                  styles.infoIcon
                }
              >

                <MapPin
                  size={15}
                  color={
                    COLORS.primary
                  }
                />

              </View>

              <Text
                style={
                  styles.infoText
                }
                numberOfLines={1}
              >
                {product.avenue}
              </Text>

            </View>

          ) : null}

        </View>


        {/* ==========================================
            DISPONIBILITÉ
        ========================================== */}

        <View
          style={[
            styles.availabilityBox,

            product.disponible
              ? styles.availabilityActive
              : styles.availabilityInactive,
          ]}
        >

          {product.disponible ? (

            <>

              <CheckCircle2
                size={16}
                color={
                  COLORS.primary
                }
              />

              <Text
                style={
                  styles.availabilityActiveText
                }
              >
                Produit disponible
              </Text>

            </>

          ) : (

            <>

              <CircleAlert
                size={16}
                color={
                  COLORS.warning
                }
              />

              <Text
                style={
                  styles.availabilityInactiveText
                }
              >
                Produit indisponible
              </Text>

            </>

          )}

        </View>


        {/* ==========================================
            PROMOTION
        ========================================== */}

        {product.promotion ? (

          <View
            style={
              styles.promotionBox
            }
          >

            <Sparkles
              size={15}
              color={
                COLORS.warning
              }
            />

            <Text
              style={
                styles.promotionText
              }
              numberOfLines={2}
            >
              {product.promotion}
            </Text>

          </View>

        ) : null}


        {/* ==========================================
            ACTION
        ========================================== */}

        <Pressable

          onPress={() => {

            if (hidden) {

              onActivate(
                product
              );

            } else {

              onHide(
                product
              );

            }

          }}

          style={({ pressed }) => [

            styles.actionButton,

            hidden
              ? styles.activateButton
              : styles.hideButton,

            pressed &&
              styles.actionPressed,

          ]}

        >

          {hidden ? (

            <RotateCcw
              size={17}
              color={
                COLORS.white
              }
            />

          ) : (

            <Ban
              size={17}
              color={
                COLORS.white
              }
            />

          )}


          <Text
            style={
              styles.actionButtonText
            }
          >
            {hidden
              ? "Réactiver le produit"
              : "Masquer le produit"}
          </Text>


          <ChevronRight
            size={17}
            color={
              COLORS.white
            }
          />

        </Pressable>

      </View>

    </Animated.View>

  );

}


// ======================================================
// FORMAT PRIX
// ======================================================

function formatPrice(
  product: Product
) {

  const price =
    Number(
      product.prix || 0
    );


  const formattedPrice =
    price.toLocaleString(
      "fr-FR"
    );


  if (
    product.prix_cdf &&
    product.prix_cdf.trim() !== ""
  ) {

    return (
      `${formattedPrice} ${
        product.monnaie ||
        "USD"
      }`
      +
      ` • `
      +
      `${product.prix_cdf} CDF`
    );

  }


  if (
    product.monnaie
  ) {

    return (
      `${formattedPrice} ${
        product.monnaie
      }`
    );

  }


  if (
    product.prix_monnaie
  ) {

    return (
      `${formattedPrice} ${
        product.prix_monnaie
      }`
    );

  }


  return formattedPrice;

}


// ======================================================
// STYLES
// ======================================================

const styles =
  StyleSheet.create({

    container: {
      flex: 1,
      backgroundColor:
        COLORS.background,
    },


    listContent: {
      paddingBottom: 40,
      paddingHorizontal: 16,
    },


    // ==================================================
    // LOADING
    // ==================================================

    loadingScreen: {
      flex: 1,
      justifyContent:
        "center",
      alignItems:
        "center",
      backgroundColor:
        COLORS.background,
    },


    loadingIcon: {
      width: 64,
      height: 64,
      borderRadius: 22,
      backgroundColor:
        COLORS.primaryLight,
      justifyContent:
        "center",
      alignItems:
        "center",
      marginBottom: 16,
    },


    loadingText: {
      marginTop: 12,
      fontSize: 14,
      color:
        COLORS.textSecondary,
    },


    // ==================================================
    // HEADER
    // ==================================================

    headerWrapper: {
      marginBottom: 4,
    },


    // ==================================================
    // HERO
    // ==================================================

    hero: {
      minHeight: 220,
      borderRadius: 28,
      overflow: "hidden",
      backgroundColor:
        COLORS.primaryDeep,
      marginTop: 8,
      marginBottom: 14,
    },


    heroCircle: {
      position: "absolute",
      width: 190,
      height: 190,
      borderRadius: 95,
      right: -65,
      top: -70,
      backgroundColor:
        "rgba(255,255,255,0.08)",
    },


    heroCircleSmall: {
      position: "absolute",
      width: 100,
      height: 100,
      borderRadius: 50,
      left: -50,
      bottom: -50,
      backgroundColor:
        "rgba(255,255,255,0.05)",
    },


    heroContent: {
      flex: 1,
      padding: 22,
      justifyContent:
        "space-between",
    },


    heroTop: {
      flexDirection:
        "row",
      justifyContent:
        "space-between",
      alignItems:
        "flex-start",
    },


    heroEyebrow: {
      fontSize: 10,
      fontWeight: "900",
      letterSpacing: 1.5,
      color:
        "#BBF7D0",
      marginBottom: 5,
    },


    heroTitle: {
      fontSize: 31,
      fontWeight: "900",
      color:
        COLORS.white,
    },


    heroSubtitle: {
      fontSize: 13,
      lineHeight: 19,
      color:
        "#DCFCE7",
      maxWidth: "75%",
      marginTop: 8,
      marginBottom: 17,
    },


    heroIcon: {
      width: 50,
      height: 50,
      borderRadius: 17,
      backgroundColor:
        "rgba(255,255,255,0.14)",
      justifyContent:
        "center",
      alignItems:
        "center",
      borderWidth: 1,
      borderColor:
        "rgba(255,255,255,0.12)",
    },


    searchContainer: {
      height: 51,
      borderRadius: 16,
      backgroundColor:
        COLORS.white,
      flexDirection:
        "row",
      alignItems:
        "center",
      paddingHorizontal: 15,
    },


    searchInput: {
      flex: 1,
      marginLeft: 9,
      fontSize: 14,
      color:
        COLORS.text,
    },


    // ==================================================
    // STATISTIQUES
    // ==================================================

    statsGrid: {
      flexDirection:
        "row",
      gap: 10,
      marginBottom: 18,
    },


    statCard: {
      flex: 1,
      minHeight: 106,
      borderRadius: 20,
      backgroundColor:
        COLORS.white,
      padding: 13,
      borderWidth: 1,
      borderColor:
        COLORS.border,
    },


    statCardActive: {
      borderColor:
        "#86EFAC",
      backgroundColor:
        "#F0FDF4",
    },


    statCardDangerActive: {
      borderColor:
        "#FCA5A5",
      backgroundColor:
        "#FFF5F5",
    },


    statIcon: {
      width: 34,
      height: 34,
      borderRadius: 11,
      backgroundColor:
        COLORS.primaryLight,
      justifyContent:
        "center",
      alignItems:
        "center",
      marginBottom: 8,
    },


    statIconDanger: {
      backgroundColor:
        COLORS.dangerLight,
    },


    statValue: {
      fontSize: 23,
      fontWeight: "900",
      color:
        COLORS.text,
    },


    statValueDanger: {
      color:
        COLORS.danger,
    },


    statLabel: {
      marginTop: 1,
      fontSize: 11,
      fontWeight: "700",
      color:
        COLORS.textSecondary,
    },


    // ==================================================
    // SECTION
    // ==================================================

    sectionHeader: {
      flexDirection:
        "row",
      justifyContent:
        "space-between",
      alignItems:
        "center",
      marginBottom: 12,
    },


    sectionTitle: {
      fontSize: 19,
      fontWeight: "900",
      color:
        COLORS.text,
    },


    sectionSubtitle: {
      marginTop: 3,
      fontSize: 12,
      color:
        COLORS.muted,
    },


    filterBadge: {
      flexDirection:
        "row",
      alignItems:
        "center",
      paddingHorizontal: 11,
      paddingVertical: 7,
      borderRadius: 20,
      backgroundColor:
        COLORS.primaryLight,
    },


    filterBadgeText: {
      marginLeft: 5,
      fontSize: 11,
      fontWeight: "800",
      color:
        COLORS.primaryDark,
    },


    // ==================================================
    // CARD
    // ==================================================

    cardWrapper: {
      marginBottom: 14,
    },


    productCard: {
      backgroundColor:
        COLORS.white,
      borderRadius: 23,
      padding: 17,
      overflow: "hidden",
      borderWidth: 1,
      borderColor:
        "#E8EEF0",

      shadowColor:
        "#0F172A",

      shadowOffset: {
        width: 0,
        height: 5,
      },

      shadowOpacity:
        0.055,

      shadowRadius:
        12,

      elevation: 3,
    },


    productCardHidden: {
      borderColor:
        "#FECACA",
    },


    cardAccent: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      height: 4,
      backgroundColor:
        COLORS.primary,
    },


    cardAccentHidden: {
      backgroundColor:
        COLORS.danger,
    },


    // ==================================================
    // IMAGE
    // ==================================================

    imageContainer: {
      height: 205,
      borderRadius: 18,
      overflow: "hidden",
      backgroundColor:
        "#F1F5F9",
      position: "relative",
    },


    productImage: {
      width: "100%",
      height: "100%",
    },


    noImage: {
      flex: 1,
      justifyContent:
        "center",
      alignItems:
        "center",
    },


    noImageText: {
      marginTop: 8,
      fontSize: 12,
      color:
        COLORS.muted,
      fontWeight: "600",
    },


    hiddenOverlay: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      height: 52,
      backgroundColor:
        "rgba(127,29,29,0.82)",
      flexDirection:
        "row",
      alignItems:
        "center",
      justifyContent:
        "center",
    },


    hiddenOverlayText: {
      marginLeft: 7,
      fontSize: 11,
      fontWeight: "900",
      color:
        COLORS.white,
      letterSpacing: 0.5,
    },


    statusBadge: {
      position: "absolute",
      top: 10,
      right: 10,
      flexDirection:
        "row",
      alignItems:
        "center",
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 20,
    },


    statusBadgeActive: {
      backgroundColor:
        COLORS.primaryLight,
    },


    statusBadgeHidden: {
      backgroundColor:
        COLORS.dangerLight,
    },


    statusText: {
      marginLeft: 5,
      fontSize: 10,
      fontWeight: "900",
    },


    // ==================================================
    // PRODUCT HEADER
    // ==================================================

    productHeader: {
      flexDirection:
        "row",
      alignItems:
        "flex-start",
      marginTop: 15,
    },


    productMain: {
      flex: 1,
    },


    productName: {
      fontSize: 18,
      lineHeight: 23,
      fontWeight: "900",
      color:
        COLORS.text,
    },


    productArrow: {
      width: 32,
      height: 32,
      borderRadius: 10,
      backgroundColor:
        "#F8FAFC",
      justifyContent:
        "center",
      alignItems:
        "center",
      marginLeft: 8,
    },


    categoryBadge: {
      alignSelf:
        "flex-start",
      flexDirection:
        "row",
      alignItems:
        "center",
      marginTop: 8,
      paddingHorizontal: 9,
      paddingVertical: 5,
      borderRadius: 20,
      backgroundColor:
        COLORS.blueLight,
      maxWidth: "90%",
    },


    categoryText: {
      marginLeft: 5,
      fontSize: 10,
      fontWeight: "900",
      color:
        COLORS.blue,
    },


    // ==================================================
    // PRIX
    // ==================================================

    priceBlock: {
      flexDirection:
        "row",
      alignItems:
        "center",
      marginTop: 14,
      padding: 12,
      borderRadius: 15,
      backgroundColor:
        COLORS.primarySoft,
    },


    priceIcon: {
      width: 36,
      height: 36,
      borderRadius: 11,
      backgroundColor:
        COLORS.primaryLight,
      justifyContent:
        "center",
      alignItems:
        "center",
    },


    currencySymbol: {
      fontSize: 17,
      fontWeight: "900",
      color:
        COLORS.primaryDark,
    },


    priceContent: {
      flex: 1,
      marginLeft: 9,
    },


    priceLabel: {
      fontSize: 9,
      fontWeight: "900",
      letterSpacing: 1,
      color:
        COLORS.primaryDark,
    },


    priceText: {
      marginTop: 2,
      fontSize: 15,
      fontWeight: "900",
      color:
        COLORS.text,
    },


    // ==================================================
    // INFORMATIONS
    // ==================================================

    infoBlock: {
      marginTop: 15,
      paddingTop: 13,
      borderTopWidth: 1,
      borderTopColor:
        "#F1F5F9",
    },


    infoItem: {
      flexDirection:
        "row",
      alignItems:
        "center",
      marginBottom: 8,
    },


    infoIcon: {
      width: 28,
      height: 28,
      borderRadius: 9,
      backgroundColor:
        COLORS.primarySoft,
      justifyContent:
        "center",
      alignItems:
        "center",
    },


    infoText: {
      flex: 1,
      marginLeft: 9,
      fontSize: 12,
      color:
        COLORS.textSecondary,
    },


    // ==================================================
    // DISPONIBILITÉ
    // ==================================================

    availabilityBox: {
      minHeight: 38,
      borderRadius: 12,
      paddingHorizontal: 11,
      flexDirection:
        "row",
      alignItems:
        "center",
      marginTop: 5,
    },


    availabilityActive: {
      backgroundColor:
        "#F0FDF4",
    },


    availabilityInactive: {
      backgroundColor:
        "#FFFBEB",
    },


    availabilityActiveText: {
      marginLeft: 7,
      fontSize: 11,
      fontWeight: "800",
      color:
        COLORS.primaryDark,
    },


    availabilityInactiveText: {
      marginLeft: 7,
      fontSize: 11,
      fontWeight: "800",
      color:
        COLORS.warning,
    },


    // ==================================================
    // PROMOTION
    // ==================================================

    promotionBox: {
      flexDirection:
        "row",
      alignItems:
        "flex-start",
      backgroundColor:
        COLORS.warningLight,
      borderRadius: 12,
      padding: 10,
      marginTop: 8,
    },


    promotionText: {
      flex: 1,
      marginLeft: 7,
      fontSize: 11,
      lineHeight: 16,
      fontWeight: "700",
      color:
        "#92400E",
    },


    // ==================================================
    // ACTION
    // ==================================================

    actionButton: {
      height: 46,
      borderRadius: 14,
      marginTop: 12,
      flexDirection:
        "row",
      alignItems:
        "center",
      justifyContent:
        "center",
      paddingHorizontal: 14,
    },


    hideButton: {
      backgroundColor:
        COLORS.danger,
    },


    activateButton: {
      backgroundColor:
        COLORS.primary,
    },


    actionPressed: {
      opacity: 0.78,
      transform: [
        {
          scale: 0.985,
        },
      ],
    },


    actionButtonText: {
      flex: 1,
      textAlign: "center",
      marginLeft: 8,
      marginRight: 8,
      fontSize: 12,
      fontWeight: "900",
      color:
        COLORS.white,
    },


    // ==================================================
    // PRESS
    // ==================================================

    pressed: {
      opacity: 0.82,
      transform: [
        {
          scale: 0.98,
        },
      ],
    },


    // ==================================================
    // EMPTY
    // ==================================================

    empty: {
      alignItems:
        "center",
      justifyContent:
        "center",
      paddingTop: 60,
      paddingHorizontal: 30,
    },


    emptyIcon: {
      width: 75,
      height: 75,
      borderRadius: 25,
      backgroundColor:
        "#E2E8F0",
      justifyContent:
        "center",
      alignItems:
        "center",
    },


    emptyTitle: {
      marginTop: 16,
      fontSize: 18,
      fontWeight: "900",
      color:
        COLORS.text,
    },


    emptyText: {
      marginTop: 7,
      fontSize: 13,
      lineHeight: 19,
      textAlign: "center",
      color:
        COLORS.textSecondary,
    },


    resetButton: {
      marginTop: 18,
      paddingHorizontal: 18,
      paddingVertical: 10,
      borderRadius: 12,
      backgroundColor:
        COLORS.primaryLight,
    },


    resetButtonText: {
      fontSize: 12,
      fontWeight: "900",
      color:
        COLORS.primaryDark,
    },

  });

