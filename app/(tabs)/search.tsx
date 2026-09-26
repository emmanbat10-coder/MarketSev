import React, {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
  ScrollView,
  Image,
} from "react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  Search,
  Clock3,
  Flame,
  Eye,
  SlidersHorizontal,
  X,
  Package,
  Camera,
} from "lucide-react-native";

import {
  router,
  useLocalSearchParams,
} from "expo-router";

import { supabase } from "../../services/supabase";

import ProductCard from "../../components/ProductCard";

import {
  intelligentSearch,
} from "../../services/intelligentSearch";


export default function SearchScreen() {

  /*
  ==========================================================
  PARAMÈTRES DE NAVIGATION
  ==========================================================

  /search?category=Téléphones

  ou

  /search?q=Samsung

  ==========================================================
  */

  const params =
    useLocalSearchParams<{
      category?: string | string[];
      q?: string | string[];
    }>();


  /*
  ==========================================================
  ÉTATS
  ==========================================================
  */

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    searchText,
    setSearchText,
  ] = useState("");

  const [
    products,
    setProducts,
  ] = useState<any[]>([]);

  const [
    history,
    setHistory,
  ] = useState<string[]>([]);

  const [
    recentProducts,
    setRecentProducts,
  ] = useState<any[]>([]);

  const [
    showResults,
    setShowResults,
  ] = useState(false);


  /*
  ==========================================================
  RECHERCHES FRÉQUENTES
  ==========================================================
  */

  const frequentSearches = [
    "Téléphones",
    "Samsung",
    "iPhone",
    "Ordinateurs",
    "Télévisions",
    "Chaussures",
    "Mode",
    "Alimentation",
  ];


  /*
  ==========================================================
  CHARGEMENT INITIAL
  ==========================================================
  */

  useEffect(() => {

    loadProducts();
    loadHistory();
    loadRecentProducts();

  }, []);


  /*
  ==========================================================
  PARAMÈTRES DE RECHERCHE
  ==========================================================
  */

  useEffect(() => {

    let value = "";

    /*
    --------------------------------------------------------
    PRIORITÉ À q
    --------------------------------------------------------
    */

    if (
      Array.isArray(params.q)
    ) {

      value =
        params.q[0] || "";

    } else if (
      params.q
    ) {

      value =
        params.q;

    }


    /*
    --------------------------------------------------------
    SINON category
    --------------------------------------------------------
    */

    if (!value) {

      if (
        Array.isArray(
          params.category
        )
      ) {

        value =
          params.category[0] ||
          "";

      } else {

        value =
          params.category ||
          "";

      }

    }


    value =
      String(
        value
      ).trim();


    if (!value) {
      return;
    }


    setSearchText(
      value
    );

    setShowResults(
      true
    );

  }, [
    params.q,
    params.category,
  ]);


  /*
  ==========================================================
  CHARGER UNIQUEMENT LES PRODUITS DES BOUTIQUES ACTIVES
  ==========================================================
  */

  async function loadProducts() {

    setLoading(true);

    try {

      /*
      --------------------------------------------------------
      BOUTIQUES ACTIVES
      --------------------------------------------------------
      */

      const {
        data: activeStores,
        error: activeStoresError,
      } = await supabase.rpc(
        "get_active_store_ids"
      );


      console.log(
        "BOUTIQUES ACTIVES RECHERCHE :",
        activeStores
      );


      console.log(
        "ERREUR BOUTIQUES ACTIVES RECHERCHE :",
        activeStoresError
      );


      if (
        activeStoresError
      ) {

        console.log(
          "ERREUR RPC BOUTIQUES ACTIVES :",
          activeStoresError
        );

        setProducts([]);

        return;
      }


      /*
      --------------------------------------------------------
      EXTRAIRE LES IDS
      --------------------------------------------------------
      */

      const activeStoreIds =
        (activeStores || [])
          .map(
            (item: any) =>
              Number(
                item.store_id
              )
          )
          .filter(
            (id: number) =>
              Number.isFinite(id)
          );


      console.log(
        "STORE IDS ACTIFS RECHERCHE :",
        activeStoreIds
      );


      /*
      --------------------------------------------------------
      AUCUNE BOUTIQUE ACTIVE
      --------------------------------------------------------
      */

      if (
        activeStoreIds.length === 0
      ) {

        setProducts([]);

        return;
      }


      /*
      --------------------------------------------------------
      PRODUITS ACTIFS + BOUTIQUES
      --------------------------------------------------------
      */

      const {
        data,
        error,
      } = await supabase
        .from("products")
        .select(`
          *,
          stores (
            id,
            nom_boutique,
            image,
            ville,
            commune,
            quartier
          )
        `)
        .eq(
          "disponible",
          true
        )
        .eq(
          "status",
          "active"
        )
        .in(
          "store_id",
          activeStoreIds
        )
        .order(
          "created_at",
          {
            ascending: false,
          }
        );


      console.log(
        "PRODUITS DISPONIBLES RECHERCHE :",
        data
      );


      console.log(
        "ERREUR PRODUITS RECHERCHE :",
        error
      );


      if (error) {

        console.log(
          "ERREUR CHARGEMENT PRODUITS RECHERCHE :",
          error
        );

        setProducts([]);

        return;
      }


      /*
      --------------------------------------------------------
      NORMALISER LES DONNÉES DE BOUTIQUE
      --------------------------------------------------------
      */

      const normalizedProducts =
        (data || []).map(
          (item: any) => {

            const store =
              Array.isArray(
                item.stores
              )
                ? item.stores[0] ??
                  null
                : item.stores ??
                  null;


            return {
              ...item,

              shop_name:
                store?.nom_boutique ??
                item.shop_name ??
                "",

              city:
                store?.ville ??
                item.city ??
                "",

              commune:
                store?.commune ??
                item.commune ??
                "",

              quartier:
                store?.quartier ??
                item.quartier ??
                "",

              store_info:
                store,

            };

          }
        );


      setProducts(
        normalizedProducts
      );


    } catch (error) {

      console.log(
        "ERREUR GÉNÉRALE RECHERCHE :",
        error
      );

      setProducts([]);

    } finally {

      setLoading(false);

    }

  }


  /*
  ==========================================================
  HISTORIQUE
  ==========================================================
  */

  async function loadHistory() {

    try {

      const saved =
        await AsyncStorage.getItem(
          "search_history"
        );


      if (saved) {

        const parsed =
          JSON.parse(saved);


        if (
          Array.isArray(parsed)
        ) {

          setHistory(
            parsed
          );

        }

      }

    } catch (error) {

      console.log(
        "Erreur historique :",
        error
      );

    }

  }


  /*
  ==========================================================
  PRODUITS RÉCENTS
  ==========================================================
  */

  async function loadRecentProducts() {

    try {

      const saved =
        await AsyncStorage.getItem(
          "recent_products"
        );


      if (saved) {

        const parsed =
          JSON.parse(saved);


        if (
          Array.isArray(parsed)
        ) {

          setRecentProducts(
            parsed
          );

        }

      }

    } catch (error) {

      console.log(
        "Erreur produits récents :",
        error
      );

    }

  }


  /*
  ==========================================================
  RECHERCHE INTELLIGENTE
  ==========================================================
  */

  const searchResults =
    useMemo(() => {

      const value =
        searchText.trim();


      if (!value) {

        return [];

      }


      return intelligentSearch(
        products,
        value
      );

    }, [
      products,
      searchText,
    ]);


  /*
  ==========================================================
  SUGGESTIONS
  ==========================================================
  */

  const suggestions =
    useMemo(() => {

      if (
        !searchText.trim()
      ) {

        return [];

      }


      return searchResults.slice(
        0,
        5
      );

    }, [
      searchResults,
      searchText,
    ]);


  /*
  ==========================================================
  SAUVEGARDER UNE RECHERCHE
  ==========================================================
  */

  async function saveSearch(
    value: string
  ) {

    const cleanValue =
      value.trim();


    if (!cleanValue) {
      return;
    }


    const updated = [
      cleanValue,

      ...history.filter(
        (item) =>
          item.toLowerCase() !==
          cleanValue.toLowerCase()
      ),
    ].slice(
      0,
      10
    );


    setHistory(
      updated
    );


    try {

      await AsyncStorage.setItem(
        "search_history",
        JSON.stringify(
          updated
        )
      );

    } catch (error) {

      console.log(
        "Erreur sauvegarde recherche :",
        error
      );

    }

  }


  /*
  ==========================================================
  EFFACER HISTORIQUE
  ==========================================================
  */

  async function clearHistory() {

    setHistory([]);

    try {

      await AsyncStorage.removeItem(
        "search_history"
      );

    } catch (error) {

      console.log(
        "Erreur suppression historique :",
        error
      );

    }

  }


  /*
  ==========================================================
  TEXTE DE RECHERCHE
  ==========================================================
  */

  function handleSearch(
    value: string
  ) {

    setSearchText(
      value
    );

    setShowResults(
      false
    );

  }


  /*
  ==========================================================
  OUVRIR RECHERCHE IMAGE
  ==========================================================
  */

  function openImageSearch() {

    router.push(
      "/search/image-search"
    );

  }


  /*
  ==========================================================
  OUVRIR PRODUIT
  ==========================================================
  */

  async function openProduct(
    product: any
  ) {

    const updated = [

      product,

      ...recentProducts.filter(
        (item) =>
          item.id !==
          product.id
      ),

    ].slice(
      0,
      10
    );


    setRecentProducts(
      updated
    );


    try {

      await AsyncStorage.setItem(
        "recent_products",
        JSON.stringify(
          updated
        )
      );

    } catch (error) {

      console.log(
        "Erreur sauvegarde produit récent :",
        error
      );

    }


    router.push({

      pathname:
        "/product/[id]",

      params: {
        id: String(
          product.id
        ),
      },

    });

  }


  /*
  ==========================================================
  VALIDER LA RECHERCHE
  ==========================================================
  */

  function validateSearch() {

    const value =
      searchText.trim();


    if (!value) {
      return;
    }


    saveSearch(
      value
    );

    setShowResults(
      true
    );

  }


  /*
  ==========================================================
  RECHERCHE FRÉQUENTE
  ==========================================================
  */

  function selectFrequentSearch(
    value: string
  ) {

    setSearchText(
      value
    );

    setShowResults(
      true
    );

    saveSearch(
      value
    );

  }


  /*
  ==========================================================
  HISTORIQUE
  ==========================================================
  */

  function selectHistorySearch(
    value: string
  ) {

    setSearchText(
      value
    );

    setShowResults(
      true
    );

  }


  /*
  ==========================================================
  SUGGESTION
  ==========================================================
  */

  function selectSuggestion(
    product: any
  ) {

    const value =
      product.nom ||
      "";


    setSearchText(
      value
    );

    setShowResults(
      true
    );


    if (value) {

      saveSearch(
        value
      );

    }

  }


  /*
  ==========================================================
  LOADING
  ==========================================================
  */

  if (loading) {

    return (

      <View
        style={
          styles.loading
        }
      >

        <ActivityIndicator
          size="large"
          color="#22C55E"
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


  /*
  ==========================================================
  INTERFACE
  ==========================================================
  */

  return (

    <View
      style={
        styles.container
      }
    >

      {/* ==================================================
          BARRE DE RECHERCHE
          ================================================== */}

      <View
        style={
          styles.searchContainer
        }
      >

        <View
          style={
            styles.searchBox
          }
        >

          <Search
            size={22}
            color="#64748B"
          />


          <TextInput

            placeholder="Rechercher un produit..."

            placeholderTextColor="#94A3B8"

            style={
              styles.input
            }

            value={
              searchText
            }

            onChangeText={
              handleSearch
            }

            onSubmitEditing={
              validateSearch
            }

            returnKeyType="search"

            autoCorrect={false}

          />


          {searchText.length > 0 && (

            <TouchableOpacity

              onPress={() => {

                setSearchText(
                  ""
                );

                setShowResults(
                  false
                );

              }}

              style={
                styles.clearButton
              }

            >

              <X
                size={19}
                color="#64748B"
              />

            </TouchableOpacity>

          )}


          {/* SÉPARATEUR */}

          <View
            style={
              styles.searchDivider
            }
          />


          {/* RECHERCHE PAR IMAGE */}

          <TouchableOpacity

            activeOpacity={0.75}

            onPress={
              openImageSearch
            }

            style={
              styles.cameraButton
            }

          >

            <Camera
              size={21}
              color="#22C55E"
              strokeWidth={2.2}
            />

          </TouchableOpacity>

        </View>


        {/* FILTRE */}

        <TouchableOpacity

          style={
            styles.filterButton
          }

          activeOpacity={0.8}

        >

          <SlidersHorizontal
            size={22}
            color="#22C55E"
          />

        </TouchableOpacity>

      </View>


      {/* ==================================================
          ACCUEIL RECHERCHE
          ================================================== */}

      {!searchText.trim() &&
        !showResults && (

          <ScrollView

            showsVerticalScrollIndicator={
              false
            }

            contentContainerStyle={
              styles.scrollContent
            }

          >

            {/* RECHERCHES FRÉQUENTES */}

            <View
              style={
                styles.section
              }
            >

              <View
                style={
                  styles.titleRow
                }
              >

                <Flame
                  size={22}
                  color="#EF4444"
                />

                <Text
                  style={
                    styles.title
                  }
                >
                  Recherches fréquentes
                </Text>

              </View>


              <ScrollView

                horizontal

                showsHorizontalScrollIndicator={
                  false
                }

              >

                {frequentSearches.map(
                  (
                    item,
                    index
                  ) => (

                    <TouchableOpacity

                      key={index}

                      style={
                        styles.tag
                      }

                      activeOpacity={
                        0.7
                      }

                      onPress={() =>
                        selectFrequentSearch(
                          item
                        )
                      }

                    >

                      <Text
                        style={
                          styles.tagText
                        }
                      >
                        {item}
                      </Text>

                    </TouchableOpacity>

                  )
                )}

              </ScrollView>

            </View>


            {/* HISTORIQUE */}

            {history.length > 0 && (

              <View
                style={
                  styles.section
                }
              >

                <View
                  style={
                    styles.titleRow
                  }
                >

                  <Clock3
                    size={22}
                    color="#208AEF"
                  />

                  <Text
                    style={
                      styles.title
                    }
                  >
                    Historique
                  </Text>


                  <TouchableOpacity
                    onPress={
                      clearHistory
                    }
                  >

                    <Text
                      style={
                        styles.clearText
                      }
                    >
                      Effacer
                    </Text>

                  </TouchableOpacity>

                </View>


                {history.map(
                  (
                    item,
                    index
                  ) => (

                    <TouchableOpacity

                      key={`${item}-${index}`}

                      style={
                        styles.historyItem
                      }

                      activeOpacity={
                        0.7
                      }

                      onPress={() =>
                        selectHistorySearch(
                          item
                        )
                      }

                    >

                      <Clock3
                        size={18}
                        color="#64748B"
                      />

                      <Text

                        style={
                          styles.historyText
                        }

                        numberOfLines={
                          1
                        }

                      >
                        {item}
                      </Text>

                    </TouchableOpacity>

                  )
                )}

              </View>

            )}


            {/* PRODUITS RÉCENTS */}

            {recentProducts.length > 0 && (

              <View
                style={
                  styles.section
                }
              >

                <View
                  style={
                    styles.titleRow
                  }
                >

                  <Eye
                    size={22}
                    color="#22C55E"
                  />

                  <Text
                    style={
                      styles.title
                    }
                  >
                    Produits récemment consultés
                  </Text>

                </View>


                <ScrollView

                  horizontal

                  showsHorizontalScrollIndicator={
                    false
                  }

                >

                  {recentProducts.map(
                    (
                      item
                    ) => (

                      <TouchableOpacity

                        key={
                          String(
                            item.id
                          )
                        }

                        style={
                          styles.recentItem
                        }

                        activeOpacity={
                          0.8
                        }

                        onPress={() =>
                          openProduct(
                            item
                          )
                        }

                      >

                        {item.image1 ? (

                          <Image

                            source={{
                              uri:
                                item.image1,
                            }}

                            style={
                              styles.recentImage
                            }

                          />

                        ) : (

                          <View

                            style={[
                              styles.recentImage,
                              styles.imagePlaceholder,
                            ]}

                          >

                            <Package
                              size={30}
                              color="#94A3B8"
                            />

                          </View>

                        )}


                        <Text

                          numberOfLines={
                            1
                          }

                          style={
                            styles.recentName
                          }

                        >
                          {item.nom ||
                            "Produit"}

                        </Text>

                      </TouchableOpacity>

                    )
                  )}

                </ScrollView>

              </View>

            )}

          </ScrollView>

        )}


      {/* ==================================================
          SUGGESTIONS
          ================================================== */}

      {searchText.trim() &&
        !showResults && (

          <ScrollView

            showsVerticalScrollIndicator={
              false
            }

            contentContainerStyle={
              styles.scrollContent
            }

          >

            <View
              style={
                styles.section
              }
            >

              <Text
                style={
                  styles.suggestionTitle
                }
              >
                Suggestions
              </Text>


              {suggestions.length === 0 ? (

                <View
                  style={
                    styles.emptyBox
                  }
                >

                  <Search
                    size={45}
                    color="#CBD5E1"
                  />

                  <Text
                    style={
                      styles.emptyTitle
                    }
                  >
                    Aucun produit correspondant
                  </Text>

                  <Text
                    style={
                      styles.emptyText
                    }
                  >
                    Essayez un autre mot
                    ou une autre façon
                    de rechercher.
                  </Text>

                </View>

              ) : (

                suggestions.map(
                  (
                    item
                  ) => (

                    <TouchableOpacity

                      key={
                        String(
                          item.id
                        )
                      }

                      style={
                        styles.suggestionCard
                      }

                      activeOpacity={
                        0.8
                      }

                      onPress={() =>
                        selectSuggestion(
                          item
                        )
                      }

                    >

                      {item.image1 ? (

                        <Image

                          source={{
                            uri:
                              item.image1,
                          }}

                          style={
                            styles.suggestionImage
                          }

                        />

                      ) : (

                        <View

                          style={[
                            styles.suggestionImage,
                            styles.imagePlaceholder,
                          ]}

                        >

                          <Search
                            size={25}
                            color="#94A3B8"
                          />

                        </View>

                      )}


                      <View
                        style={
                          styles.suggestionContent
                        }
                      >

                        <Text

                          numberOfLines={
                            1
                          }

                          style={
                            styles.suggestionName
                          }

                        >
                          {item.nom ||
                            "Produit"}

                        </Text>


                        <Text

                          numberOfLines={
                            1
                          }

                          style={
                            styles.suggestionInfo
                          }

                        >
                          {item.shop_name ||
                            "Boutique"}

                        </Text>


                        <Text

                          numberOfLines={
                            1
                          }

                          style={
                            styles.suggestionInfo
                          }

                        >
                          {item.city ||
                            "RDC"}

                        </Text>

                      </View>

                    </TouchableOpacity>

                  )
                )

              )}

            </View>

          </ScrollView>

        )}


      {/* ==================================================
          RÉSULTATS
          ================================================== */}

      {showResults && (

        <View
          style={
            styles.resultsContainer
          }
        >

          <View
            style={
              styles.titleRow
            }
          >

            <Search
              size={21}
              color="#22C55E"
            />

            <Text
              style={
                styles.resultTitle
              }
            >

              {searchResults.length}

              {" produit(s) trouvé(s)"}

            </Text>

          </View>


          {searchResults.length === 0 ? (

            <View
              style={
                styles.emptyBox
              }
            >

              <Search
                size={45}
                color="#CBD5E1"
              />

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
                Aucun produit actif ne
                correspond à votre recherche.
              </Text>

              <Text
                style={
                  styles.emptyText
                }
              >
                Essayez un autre terme.
              </Text>

            </View>

          ) : (

            <FlatList

              data={
                searchResults
              }

              keyExtractor={(
                item
              ) =>
                String(
                  item.id
                )
              }

              numColumns={2}

              showsVerticalScrollIndicator={
                false
              }

              columnWrapperStyle={
                styles.columnWrapper
              }

              contentContainerStyle={
                styles.resultsContent
              }

              renderItem={({
                item,
              }) => (

                <TouchableOpacity

                  style={
                    styles.productBox
                  }

                  activeOpacity={
                    0.85
                  }

                  onPress={() =>
                    openProduct(
                      item
                    )
                  }

                >

                  <ProductCard
  product={
    item as any
  }
/>

                </TouchableOpacity>

              )}

            />

          )}

        </View>

      )}

    </View>

  );
}


/*
===========================================================
STYLES
===========================================================
*/

const styles =
  StyleSheet.create({

    loading: {

      flex: 1,

      justifyContent:
        "center",

      alignItems:
        "center",

      backgroundColor:
        "#F8FAFC",

    },


    loadingText: {

      marginTop: 12,

      fontSize: 14,

      color:
        "#64748B",

    },


    container: {

      flex: 1,

      backgroundColor:
        "#F8FAFC",

      paddingTop: 45,

      paddingHorizontal: 15,

    },


    scrollContent: {

      paddingBottom: 30,

    },


    searchContainer: {

      flexDirection:
        "row",

      alignItems:
        "center",

      marginBottom: 15,

    },


    searchBox: {

      flex: 1,

      height: 55,

      backgroundColor:
        "#FFFFFF",

      borderRadius: 18,

      flexDirection:
        "row",

      alignItems:
        "center",

      paddingLeft: 15,

      paddingRight: 7,

      borderWidth: 1,

      borderColor:
        "#E2E8F0",

    },


    input: {

      flex: 1,

      marginLeft: 10,

      fontSize: 15,

      color:
        "#111827",

      paddingVertical: 0,

    },


    clearButton: {

      width: 30,

      height: 40,

      justifyContent:
        "center",

      alignItems:
        "center",

    },


    searchDivider: {

      width: 1,

      height: 30,

      marginHorizontal: 6,

      backgroundColor:
        "#E2E8F0",

    },


    cameraButton: {

      width: 40,

      height: 40,

      borderRadius: 13,

      justifyContent:
        "center",

      alignItems:
        "center",

      backgroundColor:
        "#ECFDF3",

    },


    filterButton: {

      width: 55,

      height: 55,

      marginLeft: 10,

      backgroundColor:
        "#FFFFFF",

      borderRadius: 18,

      justifyContent:
        "center",

      alignItems:
        "center",

      borderWidth: 1,

      borderColor:
        "#E2E8F0",

    },


    section: {

      marginTop: 20,

    },


    titleRow: {

      flexDirection:
        "row",

      alignItems:
        "center",

      marginBottom: 12,

    },


    title: {

      flex: 1,

      marginLeft: 8,

      fontSize: 18,

      fontWeight:
        "bold",

      color:
        "#111827",

    },


    clearText: {

      color:
        "#EF4444",

      fontWeight:
        "bold",

      fontSize: 14,

    },


    tag: {

      backgroundColor:
        "#FFFFFF",

      paddingHorizontal:
        16,

      paddingVertical:
        10,

      borderRadius: 25,

      marginRight: 10,

      borderWidth: 1,

      borderColor:
        "#E2E8F0",

    },


    tagText: {

      color:
        "#334155",

      fontWeight:
        "600",

      fontSize: 14,

    },


    historyItem: {

      flexDirection:
        "row",

      alignItems:
        "center",

      backgroundColor:
        "#FFFFFF",

      padding: 14,

      borderRadius: 14,

      marginBottom: 10,

      borderWidth: 1,

      borderColor:
        "#F1F5F9",

    },


    historyText: {

      flex: 1,

      marginLeft: 10,

      color:
        "#475569",

      fontSize: 14,

    },


    recentItem: {

      width: 130,

      backgroundColor:
        "#FFFFFF",

      borderRadius: 15,

      padding: 8,

      marginRight: 12,

      borderWidth: 1,

      borderColor:
        "#F1F5F9",

    },


    recentImage: {

      width: "100%",

      height: 90,

      borderRadius: 12,

    },


    imagePlaceholder: {

      backgroundColor:
        "#E2E8F0",

      justifyContent:
        "center",

      alignItems:
        "center",

    },


    recentName: {

      marginTop: 8,

      fontSize: 14,

      fontWeight:
        "600",

      color:
        "#111827",

    },


    suggestionTitle: {

      fontSize: 18,

      fontWeight:
        "bold",

      marginBottom: 12,

      color:
        "#111827",

    },


    suggestionCard: {

      backgroundColor:
        "#FFFFFF",

      flexDirection:
        "row",

      alignItems:
        "center",

      padding: 12,

      borderRadius: 15,

      marginBottom: 10,

      borderWidth: 1,

      borderColor:
        "#F1F5F9",

    },


    suggestionImage: {

      width: 60,

      height: 60,

      borderRadius: 12,

    },


    suggestionContent: {

      flex: 1,

      marginLeft: 12,

    },


    suggestionName: {

      fontSize: 16,

      fontWeight:
        "bold",

      color:
        "#111827",

    },


    suggestionInfo: {

      color:
        "#64748B",

      marginTop: 5,

      fontSize: 12,

    },


    resultsContainer: {

      flex: 1,

    },


    resultTitle: {

      flex: 1,

      fontSize: 17,

      fontWeight:
        "bold",

      color:
        "#111827",

      marginLeft: 8,

    },


    resultsContent: {

      paddingBottom: 30,

    },


    columnWrapper: {

      justifyContent:
        "space-between",

    },


    productBox: {

      width: "48%",

      marginBottom: 15,

    },


    emptyBox: {

      alignItems:
        "center",

      justifyContent:
        "center",

      marginTop: 60,

      paddingHorizontal: 25,

    },


    emptyTitle: {

      marginTop: 15,

      fontSize: 18,

      fontWeight:
        "bold",

      color:
        "#111827",

      textAlign:
        "center",

    },


    emptyText: {

      marginTop: 8,

      color:
        "#64748B",

      fontSize: 14,

      textAlign:
        "center",

      lineHeight: 20,

    },

  });