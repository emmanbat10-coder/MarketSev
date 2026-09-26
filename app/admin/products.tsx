import React, {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
  TextInput,
  Image,
  RefreshControl,
  Alert,
} from "react-native";

import {
  Package,
  Search,
  Store,
  MapPin,
  CheckCircle,
  EyeOff,
  Eye,
  AlertTriangle,
  X,
  MoreVertical,
  Tag,
} from "lucide-react-native";

import {
  supabase,
} from "../../services/supabase";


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


export default function AdminProducts() {

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [products, setProducts] =
    useState<Product[]>([]);

  const [search, setSearch] =
    useState("");


  // =====================================================
  // CHARGEMENT INITIAL
  // =====================================================

  useEffect(() => {

    loadProducts();

  }, []);


  // =====================================================
  // CHARGER LES PRODUITS
  // =====================================================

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


  // =====================================================
  // ACTUALISER
  // =====================================================

  function refreshProducts() {

    setRefreshing(true);

    loadProducts();

  }


  // =====================================================
  // STATISTIQUES
  // =====================================================

  const statistics =
    useMemo(() => {

      const total =
        products.length;


      const hidden =
        products.filter(
          (product) =>
            product.status === "hidden"
        ).length;


      const active =
        products.filter(
          (product) =>
            product.status !== "hidden"
        ).length;


      return {
        total,
        active,
        hidden,
      };

    }, [products]);


  // =====================================================
  // RECHERCHE
  // =====================================================

  const filteredProducts =
    useMemo(() => {

      const value =
        search
          .trim()
          .toLowerCase();


      if (!value) {

        return products;

      }


      return products.filter(
        (product) => {

          const text = [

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

            .toLowerCase();


          return text.includes(
            value
          );

        }
      );

    }, [
      products,
      search,
    ]);


  // =====================================================
  // FORMAT PRIX
  // =====================================================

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
        " • "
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


  // =====================================================
  // MASQUER PRODUIT
  // =====================================================

  function hideProduct(
    product: Product
  ) {

    Alert.alert(

      "Masquer le produit",

      `Voulez-vous masquer « ${
        product.nom ||
        "ce produit"
      } » ?`,

      [

        {
          text:
            "Annuler",

          style:
            "cancel",

        },

        {

          text:
            "Masquer",

          style:
            "destructive",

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


                Alert.alert(
                  "Produit masqué",
                  "Le produit n'est plus visible comme produit actif."
                );


                loadProducts();

              }

              catch (error) {

                console.log(
                  "ERREUR MASQUAGE :",
                  error
                );

              }

            },

        },

      ]

    );

  }


  // =====================================================
  // RÉACTIVER PRODUIT
  // =====================================================

  function activateProduct(
    product: Product
  ) {

    Alert.alert(

      "Réactiver le produit",

      `Voulez-vous réactiver « ${
        product.nom ||
        "ce produit"
      } » ?`,

      [

        {
          text:
            "Annuler",

          style:
            "cancel",

        },

        {

          text:
            "Réactiver",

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


                Alert.alert(
                  "Produit réactivé",
                  "Le produit est maintenant actif."
                );


                loadProducts();

              }

              catch (error) {

                console.log(
                  "ERREUR RÉACTIVATION :",
                  error
                );

              }

            },

        },

      ]

    );

  }


  // =====================================================
  // EFFACER RECHERCHE
  // =====================================================

  function clearSearch() {

    setSearch("");

  }


  // =====================================================
  // LOADING
  // =====================================================

  if (loading) {

    return (

      <View
        style={
          styles.loadingContainer
        }
      >

        <View
          style={
            styles.loadingIcon
          }
        >

          <Package
            size={30}
            color="#22C55E"
          />

        </View>


        <ActivityIndicator
          size="large"
          color="#22C55E"
        />


        <Text
          style={
            styles.loadingTitle
          }
        >
          Chargement des produits
        </Text>


        <Text
          style={
            styles.loadingSubtitle
          }
        >
          Veuillez patienter...
        </Text>

      </View>

    );

  }


  // =====================================================
  // RENDU
  // =====================================================

  return (

    <View
      style={
        styles.container
      }
    >

      {/* =================================================
          HEADER
      ================================================= */}

      <View
        style={
          styles.header
        }
      >

        <View
          style={
            styles.headerTextContainer
          }
        >

          <View
            style={
              styles.smallLabel
            }
          >

            <View
              style={
                styles.greenDot
              }
            />

            <Text
              style={
                styles.smallLabelText
              }
            >
              MARKETSEV
            </Text>

          </View>


          <Text
            style={
              styles.title
            }
          >
            Produits
          </Text>


          <Text
            style={
              styles.subtitle
            }
          >
            Gérez et surveillez les produits
            publiés sur la plateforme.
          </Text>

        </View>


        <View
          style={
            styles.headerIcon
          }
        >

          <Package
            size={25}
            color="#22C55E"
            strokeWidth={2.3}
          />

        </View>

      </View>


      {/* =================================================
          STATISTIQUES
      ================================================= */}

      <View
        style={
          styles.statsContainer
        }
      >

        {/* TOTAL */}

        <View
          style={
            styles.statCard
          }
        >

          <View
            style={[
              styles.statIcon,
              styles.statIconBlue,
            ]}
          >

            <Package
              size={19}
              color="#208AEF"
            />

          </View>


          <View
            style={
              styles.statTextContainer
            }
          >

            <Text
              style={
                styles.statNumber
              }
            >
              {statistics.total}
            </Text>

            <Text
              style={
                styles.statLabel
              }
            >
              Total
            </Text>

          </View>

        </View>


        {/* ACTIFS */}

        <View
          style={
            styles.statCard
          }
        >

          <View
            style={[
              styles.statIcon,
              styles.statIconGreen,
            ]}
          >

            <CheckCircle
              size={19}
              color="#16A34A"
            />

          </View>


          <View
            style={
              styles.statTextContainer
            }
          >

            <Text
              style={
                styles.statNumber
              }
            >
              {statistics.active}
            </Text>

            <Text
              style={
                styles.statLabel
              }
            >
              Actifs
            </Text>

          </View>

        </View>


        {/* MASQUÉS */}

        <View
          style={
            styles.statCard
          }
        >

          <View
            style={[
              styles.statIcon,
              styles.statIconRed,
            ]}
          >

            <EyeOff
              size={19}
              color="#DC2626"
            />

          </View>


          <View
            style={
              styles.statTextContainer
            }
          >

            <Text
              style={
                styles.statNumber
              }
            >
              {statistics.hidden}
            </Text>

            <Text
              style={
                styles.statLabel
              }
            >
              Masqués
            </Text>

          </View>

        </View>

      </View>


      {/* =================================================
          RECHERCHE
      ================================================= */}

      <View
        style={
          styles.searchContainer
        }
      >

        <Search
          size={20}
          color="#64748B"
          strokeWidth={2.2}
        />


        <TextInput

          style={
            styles.searchInput
          }

          placeholder={
            "Rechercher un produit, une boutique..."
          }

          placeholderTextColor="#94A3B8"

          value={
            search
          }

          onChangeText={
            setSearch
          }

          autoCapitalize="none"

          autoCorrect={
            false
          }

        />


        {search.length > 0 && (

          <TouchableOpacity
            onPress={
              clearSearch
            }

            style={
              styles.clearButton
            }
          >

            <X
              size={17}
              color="#64748B"
            />

          </TouchableOpacity>

        )}

      </View>


      {/* =================================================
          RESULTATS
      ================================================= */}

      <View
        style={
          styles.resultsHeader
        }
      >

        <View>

          <Text
            style={
              styles.resultsTitle
            }
          >
            Produits disponibles
          </Text>

          <Text
            style={
              styles.resultsSubtitle
            }
          >

            {filteredProducts.length} résultat
            {filteredProducts.length !== 1
              ? "s"
              : ""}

            {search
              ? ` pour « ${search} »`
              : ""}

          </Text>

        </View>


        <View
          style={
            styles.totalBadge
          }
        >

          <Text
            style={
              styles.totalBadgeText
            }
          >
            {products.length}
          </Text>

        </View>

      </View>


      {/* =================================================
          LISTE
      ================================================= */}

      <FlatList

        data={
          filteredProducts
        }

        keyExtractor={(
          item
        ) =>
          String(
            item.id
          )
        }

        showsVerticalScrollIndicator={
          false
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
              "#22C55E",
            ]}

            tintColor={
              "#22C55E"
            }

          />

        }

        contentContainerStyle={

          filteredProducts.length === 0
            ? styles.emptyContainer
            : styles.list

        }


        renderItem={({
          item,
        }) => {

          const hidden =
            item.status ===
            "hidden";


          return (

            <View
              style={
                styles.productCard
              }
            >

              {/* =================================================
                  IMAGE
              ================================================= */}

              <View
                style={
                  styles.imageWrapper
                }
              >

                {item.image1 ? (

                  <Image

                    source={{
                      uri:
                        item.image1,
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
                      color="#CBD5E1"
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

                <View
                  style={
                    styles.imageOverlay
                  }
                />


                {/* STATUT */}

                <View
                  style={[
                    styles.statusBadge,
                    hidden
                      ? styles.hiddenBadge
                      : styles.activeBadge,
                  ]}
                >

                  {hidden ? (

                    <EyeOff
                      size={14}
                      color="#FFFFFF"
                    />

                  ) : (

                    <CheckCircle
                      size={14}
                      color="#FFFFFF"
                    />

                  )}


                  <Text
                    style={
                      styles.statusBadgeText
                    }
                  >

                    {hidden
                      ? "Masqué"
                      : "Actif"}

                  </Text>

                </View>


                {/* MENU */}

                <View
                  style={
                    styles.imageMenu
                  }
                >

                  <MoreVertical
                    size={19}
                    color="#FFFFFF"
                  />

                </View>

              </View>


              {/* =================================================
                  CONTENU
              ================================================= */}

              <View
                style={
                  styles.productContent
                }
              >

                {/* NOM */}

                <Text
                  style={
                    styles.productName
                  }

                  numberOfLines={
                    2
                  }
                >

                  {item.nom ||
                    "Produit sans nom"}

                </Text>


                {/* PRIX */}

                <Text
                  style={
                    styles.price
                  }
                >

                  {formatPrice(
                    item
                  )}

                </Text>


                {/* INFOS */}

                <View
                  style={
                    styles.infoSection
                  }
                >

                  {/* BOUTIQUE */}

                  <View
                    style={
                      styles.infoLine
                    }
                  >

                    <View
                      style={[
                        styles.infoIcon,
                        styles.storeIcon,
                      ]}
                    >

                      <Store
                        size={15}
                        color="#208AEF"
                      />

                    </View>


                    <View
                      style={
                        styles.infoTextBlock
                      }
                    >

                      <Text
                        style={
                          styles.infoLabel
                        }
                      >
                        Boutique
                      </Text>


                      <Text
                        style={
                          styles.infoValue
                        }

                        numberOfLines={
                          1
                        }
                      >

                        {item.shop_name ||
                          "Boutique inconnue"}

                      </Text>

                    </View>

                  </View>


                  {/* LOCALISATION */}

                  <View
                    style={
                      styles.infoLine
                    }
                  >

                    <View
                      style={[
                        styles.infoIcon,
                        styles.locationIcon,
                      ]}
                    >

                      <MapPin
                        size={15}
                        color="#64748B"
                      />

                    </View>


                    <View
                      style={
                        styles.infoTextBlock
                      }
                    >

                      <Text
                        style={
                          styles.infoLabel
                        }
                      >
                        Localisation
                      </Text>


                      <Text
                        style={
                          styles.infoValue
                        }

                        numberOfLines={
                          1
                        }
                      >

                        {item.city ||
                          "Ville inconnue"}

                        {item.commune
                          ? ` • ${item.commune}`
                          : ""}

                      </Text>

                    </View>

                  </View>

                </View>


                {/* BADGES */}

                <View
                  style={
                    styles.badgesRow
                  }
                >

                  {item.categorie ? (

                    <View
                      style={
                        styles.categoryBadge
                      }
                    >

                      <Tag
                        size={13}
                        color="#208AEF"
                      />


                      <Text
                        style={
                          styles.categoryText
                        }

                        numberOfLines={
                          1
                        }
                      >

                        {item.categorie}

                      </Text>

                    </View>

                  ) : null}


                  <View
                    style={[
                      styles.availabilityBadge,
                      item.disponible
                        ? styles.availableBadge
                        : styles.unavailableBadge,
                    ]}
                  >

                    {item.disponible ? (

                      <CheckCircle
                        size={13}
                        color="#16A34A"
                      />

                    ) : (

                      <AlertTriangle
                        size={13}
                        color="#D97706"
                      />

                    )}


                    <Text
                      style={[
                        styles.availabilityText,
                        {
                          color:
                            item.disponible
                              ? "#16A34A"
                              : "#D97706",
                        },
                      ]}
                    >

                      {item.disponible
                        ? "Disponible"
                        : "Indisponible"}

                    </Text>

                  </View>

                </View>


                {/* =================================================
                    ACTION
                ================================================= */}

                {hidden ? (

                  <TouchableOpacity

                    activeOpacity={
                      0.8
                    }

                    style={
                      styles.activateButton
                    }

                    onPress={() =>
                      activateProduct(
                        item
                      )
                    }

                  >

                    <Eye
                      size={18}
                      color="#FFFFFF"
                      strokeWidth={2.3}
                    />


                    <Text
                      style={
                        styles.actionText
                      }
                    >
                      Réactiver le produit
                    </Text>

                  </TouchableOpacity>

                ) : (

                  <TouchableOpacity

                    activeOpacity={
                      0.8
                    }

                    style={
                      styles.hideButton
                    }

                    onPress={() =>
                      hideProduct(
                        item
                      )
                    }

                  >

                    <EyeOff
                      size={18}
                      color="#FFFFFF"
                      strokeWidth={2.3}
                    />


                    <Text
                      style={
                        styles.actionText
                      }
                    >
                      Masquer le produit
                    </Text>

                  </TouchableOpacity>

                )}

              </View>

            </View>

          );

        }}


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
                size={42}
                color="#94A3B8"
              />

            </View>


            <Text
              style={
                styles.emptyTitle
              }
            >
              Aucun produit trouvé
            </Text>


            <Text
              style={
                styles.emptyText
              }
            >

              {search
                ? "Aucun produit ne correspond à votre recherche."
                : "Aucun produit n'est encore disponible sur MarketSev."}

            </Text>


            {search && (

              <TouchableOpacity
                style={
                  styles.resetSearchButton
                }

                onPress={
                  clearSearch
                }
              >

                <Text
                  style={
                    styles.resetSearchText
                  }
                >
                  Effacer la recherche
                </Text>

              </TouchableOpacity>

            )}

          </View>

        }

      />

    </View>

  );

}


/* ============================================================
   STYLES
============================================================ */

const styles =
  StyleSheet.create({

    // =========================================================
    // CONTAINER
    // =========================================================

    container: {

      flex: 1,

      backgroundColor:
        "#F8FAFC",

      paddingHorizontal:
        18,

    },


    // =========================================================
    // LOADING
    // =========================================================

    loadingContainer: {

      flex: 1,

      justifyContent:
        "center",

      alignItems:
        "center",

      backgroundColor:
        "#F8FAFC",

    },


    loadingIcon: {

      width:
        64,

      height:
        64,

      borderRadius:
        20,

      backgroundColor:
        "#DCFCE7",

      justifyContent:
        "center",

      alignItems:
        "center",

      marginBottom:
        18,

    },


    loadingTitle: {

      marginTop:
        15,

      fontSize:
        17,

      fontWeight:
        "800",

      color:
        "#0F172A",

    },


    loadingSubtitle: {

      marginTop:
        5,

      fontSize:
        13,

      color:
        "#94A3B8",

    },


    // =========================================================
    // HEADER
    // =========================================================

    header: {

      paddingTop:
        22,

      paddingBottom:
        18,

      flexDirection:
        "row",

      justifyContent:
        "space-between",

      alignItems:
        "center",

    },


    headerTextContainer: {

      flex:
        1,

      paddingRight:
        15,

    },


    smallLabel: {

      flexDirection:
        "row",

      alignItems:
        "center",

      marginBottom:
        5,

    },


    greenDot: {

      width:
        7,

      height:
        7,

      borderRadius:
        4,

      backgroundColor:
        "#22C55E",

      marginRight:
        7,

    },


    smallLabelText: {

      fontSize:
        10,

      fontWeight:
        "900",

      letterSpacing:
        1.2,

      color:
        "#22C55E",

    },


    title: {

      fontSize:
        30,

      fontWeight:
        "900",

      color:
        "#0F172A",

      letterSpacing:
        -0.7,

    },


    subtitle: {

      marginTop:
        5,

      fontSize:
        13,

      lineHeight:
        19,

      color:
        "#64748B",

    },


    headerIcon: {

      width:
        54,

      height:
        54,

      borderRadius:
        18,

      backgroundColor:
        "#DCFCE7",

      justifyContent:
        "center",

      alignItems:
        "center",

    },


    // =========================================================
    // STATISTIQUES
    // =========================================================

    statsContainer: {

      flexDirection:
        "row",

      gap:
        9,

      marginBottom:
        15,

    },


    statCard: {

      flex:
        1,

      minHeight:
        78,

      backgroundColor:
        "#FFFFFF",

      borderRadius:
        17,

      padding:
        11,

      flexDirection:
        "row",

      alignItems:
        "center",

      borderWidth:
        1,

      borderColor:
        "#F1F5F9",

      shadowColor:
        "#000000",

      shadowOffset: {
        width: 0,
        height: 2,
      },

      shadowOpacity:
        0.035,

      shadowRadius:
        6,

      elevation:
        1,

    },


    statIcon: {

      width:
        37,

      height:
        37,

      borderRadius:
        12,

      justifyContent:
        "center",

      alignItems:
        "center",

    },


    statIconBlue: {

      backgroundColor:
        "#EFF6FF",

    },


    statIconGreen: {

      backgroundColor:
        "#F0FDF4",

    },


    statIconRed: {

      backgroundColor:
        "#FEF2F2",

    },


    statTextContainer: {

      marginLeft:
        8,

      flex:
        1,

    },


    statNumber: {

      fontSize:
        19,

      fontWeight:
        "900",

      color:
        "#0F172A",

    },


    statLabel: {

      marginTop:
        1,

      fontSize:
        10,

      fontWeight:
        "600",

      color:
        "#64748B",

    },


    // =========================================================
    // RECHERCHE
    // =========================================================

    searchContainer: {

      height:
        54,

      backgroundColor:
        "#FFFFFF",

      borderRadius:
        17,

      flexDirection:
        "row",

      alignItems:
        "center",

      paddingHorizontal:
        15,

      borderWidth:
        1,

      borderColor:
        "#E2E8F0",

      marginBottom:
        17,

      shadowColor:
        "#000000",

      shadowOffset: {
        width: 0,
        height: 2,
      },

      shadowOpacity:
        0.035,

      shadowRadius:
        6,

      elevation:
        1,

    },


    searchInput: {

      flex:
        1,

      marginLeft:
        10,

      fontSize:
        14,

      color:
        "#0F172A",

    },


    clearButton: {

      width:
        30,

      height:
        30,

      borderRadius:
        15,

      backgroundColor:
        "#F1F5F9",

      justifyContent:
        "center",

      alignItems:
        "center",

    },


    // =========================================================
    // RESULTATS
    // =========================================================

    resultsHeader: {

      flexDirection:
        "row",

      justifyContent:
        "space-between",

      alignItems:
        "center",

      marginBottom:
        12,

    },


    resultsTitle: {

      fontSize:
        16,

      fontWeight:
        "900",

      color:
        "#0F172A",

    },


    resultsSubtitle: {

      marginTop:
        3,

      fontSize:
        11,

      color:
        "#94A3B8",

    },


    totalBadge: {

      minWidth:
        35,

      height:
        35,

      borderRadius:
        12,

      paddingHorizontal:
        9,

      backgroundColor:
        "#0F172A",

      justifyContent:
        "center",

      alignItems:
        "center",

    },


    totalBadgeText: {

      color:
        "#FFFFFF",

      fontSize:
        13,

      fontWeight:
        "900",

    },


    // =========================================================
    // LISTE
    // =========================================================

    list: {

      paddingBottom:
        30,

    },


    // =========================================================
    // CARTE PRODUIT
    // =========================================================

    productCard: {

      backgroundColor:
        "#FFFFFF",

      borderRadius:
        22,

      marginBottom:
        16,

      overflow:
        "hidden",

      borderWidth:
        1,

      borderColor:
        "#EEF2F7",

      shadowColor:
        "#000000",

      shadowOffset: {
        width: 0,
        height: 3,
      },

      shadowOpacity:
        0.055,

      shadowRadius:
        10,

      elevation:
        2,

    },


    // =========================================================
    // IMAGE
    // =========================================================

    imageWrapper: {

      height:
        205,

      backgroundColor:
        "#F1F5F9",

      position:
        "relative",

    },


    productImage: {

      width:
        "100%",

      height:
        "100%",

    },


    imageOverlay: {

      position:
        "absolute",

      left:
        0,

      right:
        0,

      bottom:
        0,

      height:
        70,

      backgroundColor:
        "rgba(0,0,0,0.10)",

    },


    noImage: {

      flex:
        1,

      justifyContent:
        "center",

      alignItems:
        "center",

    },


    noImageText: {

      marginTop:
        7,

      fontSize:
        12,

      color:
        "#94A3B8",

      fontWeight:
        "600",

    },


    // =========================================================
    // STATUT IMAGE
    // =========================================================

    statusBadge: {

      position:
        "absolute",

      top:
        12,

      left:
        12,

      flexDirection:
        "row",

      alignItems:
        "center",

      paddingHorizontal:
        11,

      paddingVertical:
        7,

      borderRadius:
        20,

      gap:
        5,

    },


    activeBadge: {

      backgroundColor:
        "#16A34A",

    },


    hiddenBadge: {

      backgroundColor:
        "#DC2626",

    },


    statusBadgeText: {

      color:
        "#FFFFFF",

      fontSize:
        11,

      fontWeight:
        "900",

    },


    imageMenu: {

      position:
        "absolute",

      top:
        11,

      right:
        11,

      width:
        35,

      height:
        35,

      borderRadius:
        12,

      backgroundColor:
        "rgba(15,23,42,0.65)",

      justifyContent:
        "center",

      alignItems:
        "center",

    },


    // =========================================================
    // CONTENU
    // =========================================================

    productContent: {

      padding:
        16,

    },


    productName: {

      fontSize:
        19,

      lineHeight:
        24,

      fontWeight:
        "900",

      color:
        "#0F172A",

    },


    price: {

      marginTop:
        7,

      fontSize:
        16,

      fontWeight:
        "900",

      color:
        "#16A34A",

    },


    // =========================================================
    // INFORMATIONS
    // =========================================================

    infoSection: {

      marginTop:
        15,

      paddingTop:
        13,

      borderTopWidth:
        1,

      borderTopColor:
        "#F1F5F9",

      gap:
        11,

    },


    infoLine: {

      flexDirection:
        "row",

      alignItems:
        "center",

    },


    infoIcon: {

      width:
        34,

      height:
        34,

      borderRadius:
        11,

      justifyContent:
        "center",

      alignItems:
        "center",

    },


    storeIcon: {

      backgroundColor:
        "#EFF6FF",

    },


    locationIcon: {

      backgroundColor:
        "#F1F5F9",

    },


    infoTextBlock: {

      flex:
        1,

      marginLeft:
        9,

    },


    infoLabel: {

      fontSize:
        9,

      fontWeight:
        "700",

      textTransform:
        "uppercase",

      letterSpacing:
        0.6,

      color:
        "#94A3B8",

    },


    infoValue: {

      marginTop:
        2,

      fontSize:
        13,

      fontWeight:
        "700",

      color:
        "#334155",

    },


    // =========================================================
    // BADGES
    // =========================================================

    badgesRow: {

      flexDirection:
        "row",

      flexWrap:
        "wrap",

      alignItems:
        "center",

      gap:
        7,

      marginTop:
        14,

    },


    categoryBadge: {

      maxWidth:
        "60%",

      flexDirection:
        "row",

      alignItems:
        "center",

      gap:
        5,

      paddingHorizontal:
        9,

      paddingVertical:
        6,

      borderRadius:
        10,

      backgroundColor:
        "#EFF6FF",

    },


    categoryText: {

      flexShrink:
        1,

      fontSize:
        10,

      fontWeight:
        "800",

      color:
        "#208AEF",

    },


    availabilityBadge: {

      flexDirection:
        "row",

      alignItems:
        "center",

      gap:
        5,

      paddingHorizontal:
        9,

      paddingVertical:
        6,

      borderRadius:
        10,

    },


    availableBadge: {

      backgroundColor:
        "#F0FDF4",

    },


    unavailableBadge: {

      backgroundColor:
        "#FFFBEB",

    },


    availabilityText: {

      fontSize:
        10,

      fontWeight:
        "800",

    },


    // =========================================================
    // ACTIONS
    // =========================================================

    hideButton: {

      height:
        49,

      borderRadius:
        14,

      backgroundColor:
        "#EF4444",

      flexDirection:
        "row",

      alignItems:
        "center",

      justifyContent:
        "center",

      marginTop:
        15,

    },


    activateButton: {

      height:
        49,

      borderRadius:
        14,

      backgroundColor:
        "#22C55E",

      flexDirection:
        "row",

      alignItems:
        "center",

      justifyContent:
        "center",

      marginTop:
        15,

    },


    actionText: {

      marginLeft:
        8,

      color:
        "#FFFFFF",

      fontSize:
        13,

      fontWeight:
        "900",

    },


    // =========================================================
    // EMPTY
    // =========================================================

    emptyContainer: {

      flexGrow:
        1,

      justifyContent:
        "center",

    },


    empty: {

      alignItems:
        "center",

      paddingHorizontal:
        25,

      paddingVertical:
        50,

    },


    emptyIcon: {

      width:
        80,

      height:
        80,

      borderRadius:
        26,

      backgroundColor:
        "#F1F5F9",

      justifyContent:
        "center",

      alignItems:
        "center",

    },


    emptyTitle: {

      marginTop:
        18,

      fontSize:
        19,

      fontWeight:
        "900",

      color:
        "#334155",

    },


    emptyText: {

      marginTop:
        8,

      textAlign:
        "center",

      fontSize:
        13,

      lineHeight:
        20,

      color:
        "#94A3B8",

    },


    resetSearchButton: {

      marginTop:
        17,

      paddingHorizontal:
        17,

      paddingVertical:
        10,

      borderRadius:
        12,

      backgroundColor:
        "#DCFCE7",

    },


    resetSearchText: {

      fontSize:
        12,

      fontWeight:
        "800",

      color:
        "#16A34A",

    },

  });