import React, {
  useCallback,
  useMemo,
  useState,
} from "react";

import {
  View,
  Text,
  StyleSheet,
  TextInput,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Image,
} from "react-native";

import {
  Search,
  Store,
  MapPin,
  Package,
  X,
  Sparkles,
  ArrowUpRight,
} from "lucide-react-native";

import {
  router,
  useFocusEffect,
} from "expo-router";

import {
  supabase,
} from "../../services/supabase";


/*
============================================================
STORES - MARKETSEV
============================================================

FONCTIONNALITÉS :

1. Toutes les boutiques avec abonnement actif sont affichées.

2. Une boutique avec 0 produit reste visible si son abonnement
   est actif.

3. Le classement interne des boutiques est conservé.

4. Aucun badge "Top 1", "Top 2", etc. n'est affiché.

5. Le bloc "Les boutiques les plus populaires" est supprimé.

6. Recherche intelligente :
   - nom boutique
   - ville
   - commune
   - quartier
   - avenue
   - description
   - recherche sans accents
   - tolérance aux petites différences d'écriture

7. Les abonnements expirés ne sont jamais affichés.

8. Décoration moderne de l'écran.

============================================================
*/


export default function StoresScreen() {

  /*
  ==========================================================
  BOUTIQUES
  ==========================================================
  */

  const [
    stores,
    setStores,
  ] = useState<any[]>([]);


  /*
  ==========================================================
  PRODUITS
  ==========================================================
  */

  const [
    products,
    setProducts,
  ] = useState<any[]>([]);


  /*
  ==========================================================
  CHARGEMENT
  ==========================================================
  */

  const [
    loading,
    setLoading,
  ] = useState(true);


  /*
  ==========================================================
  RECHERCHE
  ==========================================================
  */

  const [
    searchText,
    setSearchText,
  ] = useState("");


  /*
  ==========================================================
  RECHARGEMENT À CHAQUE OUVERTURE
  ==========================================================
  */

  useFocusEffect(
    useCallback(() => {

      loadStores();

    }, [])
  );


  /*
  ==========================================================
  NORMALISER LE TEXTE
  ==========================================================
  */

  function normalizeText(
    value: any
  ): string {

    return String(
      value || ""
    )
      .normalize("NFD")
      .replace(
        /[\u0300-\u036f]/g,
        ""
      )
      .toLowerCase()
      .trim();

  }


  /*
  ==========================================================
  DISTANCE DE LEVENSHTEIN
  ==========================================================
  */

  function levenshtein(
    a: string,
    b: string
  ): number {

    if (a === b) {
      return 0;
    }

    if (!a.length) {
      return b.length;
    }

    if (!b.length) {
      return a.length;
    }

    const matrix: number[][] =
      [];

    for (
      let i = 0;
      i <= b.length;
      i++
    ) {

      matrix[i] = [i];

    }

    for (
      let j = 0;
      j <= a.length;
      j++
    ) {

      matrix[0][j] = j;

    }

    for (
      let i = 1;
      i <= b.length;
      i++
    ) {

      for (
        let j = 1;
        j <= a.length;
        j++
      ) {

        if (
          b.charAt(i - 1) ===
          a.charAt(j - 1)
        ) {

          matrix[i][j] =
            matrix[i - 1][j - 1];

        } else {

          matrix[i][j] =
            Math.min(

              matrix[i - 1][j - 1] + 1,

              matrix[i][j - 1] + 1,

              matrix[i - 1][j] + 1

            );

        }

      }

    }

    return matrix[b.length][a.length];

  }


  /*
  ==========================================================
  SCORE DE RECHERCHE
  ==========================================================
  */

  function getSearchScore(
    store: any,
    query: string
  ): number {

    const search =
      normalizeText(query);

    if (!search) {
      return 0;
    }


    const name =
      normalizeText(
        store.nom_boutique
      );

    const ville =
      normalizeText(
        store.ville
      );

    const commune =
      normalizeText(
        store.commune
      );

    const quartier =
      normalizeText(
        store.quartier
      );

    const avenue =
      normalizeText(
        store.avenue
      );

    const description =
      normalizeText(
        store.description
      );


    const fields = [

      {
        value: name,
        exactScore: 100,
        containsScore: 80,
      },

      {
        value: ville,
        exactScore: 70,
        containsScore: 55,
      },

      {
        value: commune,
        exactScore: 65,
        containsScore: 50,
      },

      {
        value: quartier,
        exactScore: 60,
        containsScore: 45,
      },

      {
        value: avenue,
        exactScore: 55,
        containsScore: 40,
      },

      {
        value: description,
        exactScore: 30,
        containsScore: 25,
      },

    ];


    let bestScore = 0;


    for (
      const field of fields
    ) {

      const value =
        field.value;

      if (!value) {
        continue;
      }


      /*
      --------------------------------------------------------
      CORRESPONDANCE EXACTE
      --------------------------------------------------------
      */

      if (
        value === search
      ) {

        bestScore =
          Math.max(
            bestScore,
            field.exactScore
          );

        continue;

      }


      /*
      --------------------------------------------------------
      LE TEXTE CONTIENT LA RECHERCHE
      --------------------------------------------------------
      */

      if (
        value.includes(search)
      ) {

        bestScore =
          Math.max(
            bestScore,
            field.containsScore
          );

        continue;

      }


      /*
      --------------------------------------------------------
      RECHERCHE PAR MOT
      --------------------------------------------------------
      */

      const words =
        value.split(
          /\s+/
        );


      for (
        const word of words
      ) {

        if (
          !word ||
          word.length < 2
        ) {
          continue;
        }


        const distance =
          levenshtein(
            search,
            word
          );


        const maxDistance =
          search.length <= 4
            ? 1
            : 2;


        if (
          distance <=
          maxDistance
        ) {

          bestScore =
            Math.max(
              bestScore,
              field.containsScore - 5
            );

        }

      }

    }


    return bestScore;

  }


  /*
  ==========================================================
  CHARGER LES BOUTIQUES
  ==========================================================
  */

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
      } = await supabase.rpc(
        "get_active_store_ids"
      );


      if (
        activeStoresError
      ) {

        console.log(
          "ERREUR get_active_store_ids :",
          activeStoresError
        );

        setStores([]);
        setProducts([]);

        return;

      }


      /*
      ========================================================
      2. IDS ACTIFS
      ========================================================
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


      /*
      ========================================================
      AUCUNE BOUTIQUE ACTIVE
      ========================================================
      */

      if (
        activeStoreIds.length === 0
      ) {

        setStores([]);
        setProducts([]);

        return;

      }


      /*
      ========================================================
      3. CHARGER LES BOUTIQUES
      ========================================================
      */

      const {
        data: storesData,
        error: storesError,
      } = await supabase
        .from("stores")
        .select(
          `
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
          `
        )
        .in(
          "id",
          activeStoreIds
        );


      if (
        storesError
      ) {

        console.log(
          "ERREUR STORES :",
          storesError
        );

        setStores([]);
        setProducts([]);

        return;

      }


      /*
      ========================================================
      4. CHARGER LES PRODUITS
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
        .in(
          "store_id",
          activeStoreIds
        );


      if (
        productsError
      ) {

        console.log(
          "ERREUR PRODUITS :",
          productsError
        );

      }


      const allProducts =
        productsData || [];


      /*
      ========================================================
      5. NOMBRE DE PRODUITS
      ========================================================
      */

      const productCounts:
        Record<
          string,
          number
        > = {};


      allProducts.forEach(
        (product: any) => {

          const storeId =
            String(
              product.store_id
            );


          if (
            product.disponible === true &&
            product.status === "active"
          ) {

            productCounts[
              storeId
            ] =
              (
                productCounts[
                  storeId
                ] || 0
              ) + 1;

          }

        }
      );


      /*
      ========================================================
      6. CALCUL INTERNE DE POPULARITÉ
      ========================================================

      Le classement reste conservé pour garder le
      fonctionnement existant.

      Il n'est simplement plus affiché à l'utilisateur.

      ========================================================
      */

      const storesWithScore =
        (
          storesData || []
        ).map(
          (
            store: any
          ) => {

            const productCount =
              productCounts[
                String(
                  store.id
                )
              ] || 0;


            const productScore =
              productCount * 10;


            let ageScore = 0;


            if (
              store.created_at
            ) {

              const created =
                new Date(
                  store.created_at
                ).getTime();


              const now =
                Date.now();


              const days =
                Math.max(
                  0,
                  (
                    now -
                    created
                  ) /
                    (
                      1000 *
                      60 *
                      60 *
                      24
                    )
                );


              ageScore =
                Math.min(
                  20,
                  days / 7
                );

            }


            const popularityScore =
              productScore +
              ageScore;


            return {

              ...store,

              productCount,

              popularityScore,

            };

          }
        );


      /*
      ========================================================
      7. TRI INTERNE
      ========================================================
      */

      storesWithScore.sort(
        (
          a: any,
          b: any
        ) => {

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

        }
      );


      /*
      ========================================================
      8. CONSERVER LE CLASSEMENT INTERNE
      ========================================================
      */

      const finalStores =
        storesWithScore.map(
          (
            store: any,
            index: number
          ) => ({

            ...store,

            isPopular:
              index < 10,

            popularityRank:
              index < 10
                ? index + 1
                : null,

          })
        );


      /*
      ========================================================
      9. ENREGISTRER
      ========================================================
      */

      setStores(
        finalStores
      );

      setProducts(
        allProducts
      );


    } catch (
      error
    ) {

      console.log(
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

  const filteredStores =
    useMemo(() => {

      const query =
        normalizeText(
          searchText
        );


      /*
      --------------------------------------------------------
      PAS DE RECHERCHE
      --------------------------------------------------------
      */

      if (!query) {

        return stores;

      }


      /*
      --------------------------------------------------------
      CALCULER LES SCORES
      --------------------------------------------------------
      */

      const results =
        stores
          .map(
            (
              store: any
            ) => ({

              ...store,

              searchScore:
                getSearchScore(
                  store,
                  query
                ),

            })
          )
          .filter(
            (
              store: any
            ) =>
              store.searchScore >
              0
          );


      /*
      --------------------------------------------------------
      TRIER LES RÉSULTATS
      --------------------------------------------------------
      */

      results.sort(
        (
          a: any,
          b: any
        ) => {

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

        }
      );


      return results;

    }, [
      stores,
      searchText,
    ]);


  /*
  ==========================================================
  NOMBRE DE PRODUITS
  ==========================================================
  */

  function getProductCount(
    storeId: number
  ): number {

    return products.filter(
      (
        product: any
      ) =>
        Number(
          product.store_id
        ) ===
        Number(
          storeId
        ) &&
        product.disponible ===
          true &&
        product.status ===
          "active"
    ).length;

  }


  /*
  ==========================================================
  OUVRIR BOUTIQUE
  ==========================================================
  */

  function openStore(
    store: any
  ) {

    router.push({

      pathname:
        "/store/[id]",

      params: {
        id: String(
          store.id
        ),
      },

    });

  }


  /*
  ==========================================================
  EFFACER RECHERCHE
  ==========================================================
  */

  function clearSearch() {

    setSearchText("");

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

        <View
          style={
            styles.loadingDecorationOne
          }
        />

        <View
          style={
            styles.loadingDecorationTwo
          }
        />


        <View
          style={
            styles.loadingIcon
          }
        >

          <Store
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
            styles.loadingText
          }
        >
          Chargement des boutiques...
        </Text>

      </View>

    );

  }


  /*
  ==========================================================
  AFFICHAGE
  ==========================================================
  */

  return (

    <View
      style={
        styles.container
      }
    >

      {/* ==================================================
          DÉCORATIONS ARRIÈRE-PLAN
      ================================================== */}

      <View
        pointerEvents="none"
        style={
          styles.backgroundCircleOne
        }
      />

      <View
        pointerEvents="none"
        style={
          styles.backgroundCircleTwo
        }
      />

      <View
        pointerEvents="none"
        style={
          styles.backgroundCircleThree
        }
      />


      {/* ==================================================
          HEADER
      ================================================== */}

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
              styles.smallHeaderLabel
            }
          >

            <Sparkles
              size={13}
              color="#22C55E"
            />

            <Text
              style={
                styles.smallHeaderLabelText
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
            Boutiques
          </Text>


          <Text
            style={
              styles.subtitle
            }
          >
            Découvrez les boutiques actives
            {"\n"}
            disponibles sur MarketSev
          </Text>

        </View>


        <View
          style={
            styles.headerIconOuter
          }
        >

          <View
            style={
              styles.headerIcon
            }
          >

            <Store
              size={25}
              color="#22C55E"
            />

          </View>

        </View>

      </View>


      {/* ==================================================
          RECHERCHE
      ================================================== */}

      <View
        style={
          styles.searchWrapper
        }
      >

        <View
          style={
            styles.searchBox
          }
        >

          <View
            style={
              styles.searchIconBox
            }
          >

            <Search
              size={20}
              color="#22C55E"
            />

          </View>


          <TextInput
            style={
              styles.input
            }

            placeholder="Rechercher une boutique..."
            placeholderTextColor="#94A3B8"

            value={
              searchText
            }

            onChangeText={
              setSearchText
            }

            autoCapitalize="none"

            autoCorrect={false}

            returnKeyType="search"

          />


          {searchText.length > 0 && (

            <TouchableOpacity
              onPress={
                clearSearch
              }

              style={
                styles.clearButton
              }

              activeOpacity={0.7}
            >

              <X
                size={17}
                color="#64748B"
              />

            </TouchableOpacity>

          )}

        </View>

      </View>


      {/* ==================================================
          INDICATEUR RECHERCHE
      ================================================== */}

      {searchText.trim().length > 0 && (

        <View
          style={
            styles.searchResultHeader
          }
        >

          <View
            style={
              styles.searchResultLeft
            }
          >

            <View
              style={
                styles.resultIcon
              }
            >

              <Search
                size={14}
                color="#22C55E"
              />

            </View>


            <Text
              style={
                styles.searchResultText
              }
            >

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

            </Text>

          </View>

        </View>

      )}


      {/* ==================================================
          PETIT INDICATEUR NORMAL
      ================================================== */}

      {!searchText.trim() &&
        filteredStores.length > 0 && (

          <View
            style={
              styles.discoverBanner
            }
          >

            <View
              style={
                styles.discoverIcon
              }
            >

              <Store
                size={17}
                color="#22C55E"
              />

            </View>


            <View
              style={
                styles.discoverTextContainer
              }
            >

              <Text
                style={
                  styles.discoverTitle
                }
              >
                Explorez les boutiques
              </Text>

              <Text
                style={
                  styles.discoverSubtitle
                }
              >
                Trouvez facilement ce que vous recherchez.
              </Text>

            </View>


            <ArrowUpRight
              size={19}
              color="#94A3B8"
            />

          </View>

        )}


      {/* ==================================================
          LISTE
      ================================================== */}

      <FlatList

        data={
          filteredStores
        }

        keyExtractor={(
          item: any
        ) =>
          String(
            item.id
          )
        }

        showsVerticalScrollIndicator={
          false
        }

        contentContainerStyle={
          styles.listContent
        }

        keyboardShouldPersistTaps="handled"


        ListEmptyComponent={

          <View
            style={
              styles.emptyBox
            }
          >

            <View
              style={
                styles.emptyDecorationOne
              }
            />

            <View
              style={
                styles.emptyIcon
              }
            >

              <Store
                size={42}
                color="#94A3B8"
              />

            </View>


            <Text
              style={
                styles.emptyTitle
              }
            >
              Aucune boutique trouvée
            </Text>


            <Text
              style={
                styles.emptyText
              }
            >

              {searchText.trim()
                ? "Essayez un autre nom, une autre ville ou un autre quartier."
                : "Aucune boutique avec un abonnement actif pour le moment."}

            </Text>

          </View>

        }


        renderItem={({
          item,
        }) => {

          /*
          ====================================================
          IMAGE
          ====================================================
          */

          const imageUrl =
            item.image
              ? `${item.image}${
                  item.image.includes(
                    "?"
                  )
                    ? "&"
                    : "?"
                }v=${item.id}`
              : "";


          /*
          ====================================================
          NOMBRE DE PRODUITS
          ====================================================
          */

          const productCount =
            getProductCount(
              item.id
            );


          return (

            <TouchableOpacity

              style={
                styles.card
              }

              onPress={() =>
                openStore(
                  item
                )
              }

              activeOpacity={0.88}

            >

              {/* =================================================
                  PETIT ACCENT VISUEL
              ================================================= */}

              <View
                style={
                  styles.cardAccent
                }
              />


              {/* =================================================
                  LOGO
              ================================================= */}

              <View
                style={
                  styles.logoOuter
                }
              >

                <View
                  style={
                    styles.logoBox
                  }
                >

                  {imageUrl ? (

                    <Image
                      source={{
                        uri:
                          imageUrl,
                      }}

                      style={
                        styles.logo
                      }

                      resizeMode="cover"

                    />

                  ) : (

                    <Store
                      size={34}
                      color="#22C55E"
                    />

                  )}

                </View>

              </View>


              {/* =================================================
                  INFORMATIONS
              ================================================= */}

              <View
                style={
                  styles.info
                }
              >

                {/* NOM */}

                <Text
                  style={
                    styles.name
                  }

                  numberOfLines={
                    1
                  }
                >
                  {item.nom_boutique ||
                    "Boutique"}
                </Text>


                {/* VILLE */}

                <View
                  style={
                    styles.row
                  }
                >

                  <MapPin
                    size={14}
                    color="#64748B"
                  />

                  <Text
                    style={
                      styles.text
                    }

                    numberOfLines={
                      1
                    }
                  >

                    {item.ville ||
                      "RDC"}

                  </Text>

                </View>


                {/* ADRESSE */}

                {(item.commune ||
                  item.quartier ||
                  item.avenue) && (

                  <Text
                    style={
                      styles.address
                    }

                    numberOfLines={
                      2
                    }
                  >

                    {item.commune ||
                      ""}

                    {item.commune &&
                    item.quartier
                      ? " • "
                      : ""}

                    {item.quartier ||
                      ""}

                    {(item.commune ||
                      item.quartier) &&
                    item.avenue
                      ? " • "
                      : ""}

                    {item.avenue ||
                      ""}

                  </Text>

                )}


                {/* =================================================
                    PRODUITS + ACTIVE
                ================================================= */}

                <View
                  style={
                    styles.productRow
                  }
                >

                  <View
                    style={
                      styles.productIcon
                    }
                  >

                    <Package
                      size={13}
                      color="#22C55E"
                    />

                  </View>


                  <Text
                    style={
                      styles.products
                    }
                  >

                    {productCount}{" "}
                    produit
                    {productCount !==
                    1
                      ? "s"
                      : ""}

                  </Text>


                  {/* BOUTIQUE ACTIVE */}

                  <View
                    style={
                      styles.activeBadge
                    }
                  >

                    <View
                      style={
                        styles.activeDot
                      }
                    />

                    <Text
                      style={
                        styles.activeText
                      }
                    >
                      Active
                    </Text>

                  </View>

                </View>


                {/* =================================================
                    BOUTON VOIR
                ================================================= */}

                <View
                  style={
                    styles.viewButton
                  }
                >

                  <Text
                    style={
                      styles.viewButtonText
                    }
                  >
                    Voir la boutique
                  </Text>

                  <ArrowUpRight
                    size={13}
                    color="#16A34A"
                  />

                </View>

              </View>

            </TouchableOpacity>

          );

        }}

      />

    </View>

  );

}


/*
============================================================
STYLES
============================================================
*/

const styles =
  StyleSheet.create({

    /*
    ========================================================
    LOADING
    ========================================================
    */

    loading: {

      flex: 1,

      justifyContent:
        "center",

      alignItems:
        "center",

      backgroundColor:
        "#F8FAFC",

      position:
        "relative",

      overflow:
        "hidden",

    },


    loadingDecorationOne: {

      position:
        "absolute",

      width: 220,

      height: 220,

      borderRadius: 110,

      backgroundColor:
        "#DCFCE7",

      opacity: 0.55,

      top: -100,

      right: -70,

    },


    loadingDecorationTwo: {

      position:
        "absolute",

      width: 180,

      height: 180,

      borderRadius: 90,

      backgroundColor:
        "#DBEAFE",

      opacity: 0.45,

      bottom: -70,

      left: -60,

    },


    loadingIcon: {

      width: 64,

      height: 64,

      borderRadius: 20,

      backgroundColor:
        "#DCFCE7",

      justifyContent:
        "center",

      alignItems:
        "center",

      marginBottom: 15,

    },


    loadingText: {

      marginTop: 12,

      color:
        "#64748B",

      fontSize: 14,

      fontWeight:
        "600",

    },


    /*
    ========================================================
    CONTAINER
    ========================================================
    */

    container: {

      flex: 1,

      backgroundColor:
        "#F8FAFC",

      paddingTop: 42,

      paddingHorizontal: 15,

      position:
        "relative",

      overflow:
        "hidden",

    },


    /*
    ========================================================
    DÉCORATIONS ARRIÈRE-PLAN
    ========================================================
    */

    backgroundCircleOne: {

      position:
        "absolute",

      width: 190,

      height: 190,

      borderRadius: 95,

      backgroundColor:
        "#DCFCE7",

      opacity: 0.45,

      top: -90,

      right: -80,

    },


    backgroundCircleTwo: {

      position:
        "absolute",

      width: 150,

      height: 150,

      borderRadius: 75,

      backgroundColor:
        "#DBEAFE",

      opacity: 0.35,

      top: 250,

      left: -90,

    },


    backgroundCircleThree: {

      position:
        "absolute",

      width: 210,

      height: 210,

      borderRadius: 105,

      backgroundColor:
        "#DCFCE7",

      opacity: 0.25,

      bottom: -120,

      right: -100,

    },


    /*
    ========================================================
    HEADER
    ========================================================
    */

    header: {

      flexDirection:
        "row",

      alignItems:
        "center",

      justifyContent:
        "space-between",

      marginBottom: 18,

      zIndex: 2,

    },


    headerTextContainer: {

      flex: 1,

    },


    smallHeaderLabel: {

      flexDirection:
        "row",

      alignItems:
        "center",

      marginBottom: 4,

    },


    smallHeaderLabelText: {

      marginLeft: 5,

      fontSize: 10,

      fontWeight:
        "900",

      color:
        "#16A34A",

      letterSpacing: 1.2,

    },


    title: {

      fontSize: 29,

      fontWeight:
        "900",

      color:
        "#111827",

      letterSpacing:
        -0.5,

    },


    subtitle: {

      marginTop: 5,

      color:
        "#64748B",

      fontSize: 13,

      lineHeight: 19,

      fontWeight:
        "500",

    },


    headerIconOuter: {

      width: 64,

      height: 64,

      borderRadius: 22,

      backgroundColor:
        "rgba(255,255,255,0.75)",

      justifyContent:
        "center",

      alignItems:
        "center",

      borderWidth: 1,

      borderColor:
        "#DCFCE7",

    },


    headerIcon: {

      width: 48,

      height: 48,

      borderRadius: 16,

      backgroundColor:
        "#DCFCE7",

      justifyContent:
        "center",

      alignItems:
        "center",

    },


    /*
    ========================================================
    RECHERCHE
    ========================================================
    */

    searchWrapper: {

      marginBottom: 12,

      zIndex: 3,

    },


    searchBox: {

      height: 58,

      backgroundColor:
        "#FFFFFF",

      borderRadius: 20,

      flexDirection:
        "row",

      alignItems:
        "center",

      paddingHorizontal: 10,

      borderWidth: 1,

      borderColor:
        "#E2E8F0",

      shadowColor:
        "#000",

      shadowOffset: {
        width: 0,
        height: 4,
      },

      shadowOpacity:
        0.05,

      shadowRadius:
        10,

      elevation: 3,

    },


    searchIconBox: {

      width: 38,

      height: 38,

      borderRadius: 13,

      backgroundColor:
        "#F0FDF4",

      justifyContent:
        "center",

      alignItems:
        "center",

    },


    input: {

      flex: 1,

      marginLeft: 10,

      fontSize: 15,

      color:
        "#111827",

      fontWeight:
        "500",

    },


    clearButton: {

      width: 34,

      height: 34,

      borderRadius: 17,

      justifyContent:
        "center",

      alignItems:
        "center",

      backgroundColor:
        "#F1F5F9",

    },


    /*
    ========================================================
    RÉSULTAT RECHERCHE
    ========================================================
    */

    searchResultHeader: {

      flexDirection:
        "row",

      alignItems:
        "center",

      marginBottom: 11,

    },


    searchResultLeft: {

      flexDirection:
        "row",

      alignItems:
        "center",

    },


    resultIcon: {

      width: 28,

      height: 28,

      borderRadius: 10,

      backgroundColor:
        "#DCFCE7",

      justifyContent:
        "center",

      alignItems:
        "center",

    },


    searchResultText: {

      marginLeft: 7,

      color:
        "#64748B",

      fontSize: 12,

      fontWeight:
        "700",

    },


    /*
    ========================================================
    BANNIÈRE DÉCOUVERTE
    ========================================================
    */

    discoverBanner: {

      flexDirection:
        "row",

      alignItems:
        "center",

      backgroundColor:
        "#FFFFFF",

      borderRadius: 18,

      paddingHorizontal: 12,

      paddingVertical: 11,

      marginBottom: 13,

      borderWidth: 1,

      borderColor:
        "#E2E8F0",

      shadowColor:
        "#000",

      shadowOffset: {
        width: 0,
        height: 2,
      },

      shadowOpacity:
        0.025,

      shadowRadius:
        6,

      elevation: 1,

    },


    discoverIcon: {

      width: 38,

      height: 38,

      borderRadius: 13,

      backgroundColor:
        "#DCFCE7",

      justifyContent:
        "center",

      alignItems:
        "center",

    },


    discoverTextContainer: {

      flex: 1,

      marginLeft: 10,

    },


    discoverTitle: {

      fontSize: 13,

      fontWeight:
        "800",

      color:
        "#111827",

    },


    discoverSubtitle: {

      marginTop: 2,

      fontSize: 10,

      color:
        "#64748B",

    },


    /*
    ========================================================
    LISTE
    ========================================================
    */

    listContent: {

      paddingTop: 1,

      paddingBottom: 40,

    },


    /*
    ========================================================
    CARTE
    ========================================================
    */

    card: {

      backgroundColor:
        "#FFFFFF",

      borderRadius: 22,

      padding: 15,

      flexDirection:
        "row",

      alignItems:
        "center",

      marginBottom: 13,

      borderWidth: 1,

      borderColor:
        "#E2E8F0",

      shadowColor:
        "#000",

      shadowOffset: {
        width: 0,
        height: 3,
      },

      shadowOpacity:
        0.045,

      shadowRadius:
        9,

      elevation: 2,

      position:
        "relative",

      overflow:
        "hidden",

    },


    cardAccent: {

      position:
        "absolute",

      left: 0,

      top: 18,

      bottom: 18,

      width: 4,

      borderTopRightRadius: 4,

      borderBottomRightRadius: 4,

      backgroundColor:
        "#22C55E",

    },


    /*
    ========================================================
    LOGO
    ========================================================
    */

    logoOuter: {

      width: 80,

      height: 80,

      borderRadius: 40,

      backgroundColor:
        "#F0FDF4",

      justifyContent:
        "center",

      alignItems:
        "center",

      marginLeft: 3,

    },


    logoBox: {

      width: 70,

      height: 70,

      borderRadius: 35,

      backgroundColor:
        "#DCFCE7",

      justifyContent:
        "center",

      alignItems:
        "center",

      overflow:
        "hidden",

      borderWidth: 2,

      borderColor:
        "#FFFFFF",

    },


    logo: {

      width: 70,

      height: 70,

      borderRadius: 35,

    },


    /*
    ========================================================
    INFORMATIONS
    ========================================================
    */

    info: {

      marginLeft: 13,

      flex: 1,

      paddingRight: 2,

    },


    name: {

      fontSize: 17,

      fontWeight:
        "900",

      color:
        "#111827",

      marginBottom: 2,

      paddingRight: 5,

    },


    row: {

      flexDirection:
        "row",

      alignItems:
        "center",

      marginTop: 3,

    },


    text: {

      marginLeft: 5,

      color:
        "#64748B",

      fontSize: 13,

      flex: 1,

      fontWeight:
        "500",

    },


    address: {

      marginTop: 5,

      color:
        "#94A3B8",

      fontSize: 11,

      lineHeight: 16,

      paddingRight: 4,

    },


    /*
    ========================================================
    PRODUITS
    ========================================================
    */

    productRow: {

      flexDirection:
        "row",

      alignItems:
        "center",

      marginTop: 8,

    },


    productIcon: {

      width: 25,

      height: 25,

      borderRadius: 8,

      backgroundColor:
        "#DCFCE7",

      justifyContent:
        "center",

      alignItems:
        "center",

    },


    products: {

      marginLeft: 5,

      color:
        "#22C55E",

      fontWeight:
        "800",

      fontSize: 12,

    },


    /*
    ========================================================
    BOUTIQUE ACTIVE
    ========================================================
    */

    activeBadge: {

      flexDirection:
        "row",

      alignItems:
        "center",

      marginLeft: 9,

      backgroundColor:
        "#F0FDF4",

      paddingHorizontal: 7,

      paddingVertical: 4,

      borderRadius: 8,

    },


    activeDot: {

      width: 6,

      height: 6,

      borderRadius: 3,

      backgroundColor:
        "#22C55E",

      marginRight: 4,

    },


    activeText: {

      color:
        "#16A34A",

      fontSize: 9,

      fontWeight:
        "800",

    },


    /*
    ========================================================
    BOUTON
    ========================================================
    */

    viewButton: {

      marginTop: 9,

      alignSelf:
        "flex-start",

      backgroundColor:
        "#F0FDF4",

      borderRadius: 10,

      paddingHorizontal: 10,

      paddingVertical: 7,

      flexDirection:
        "row",

      alignItems:
        "center",

    },


    viewButtonText: {

      color:
        "#16A34A",

      fontSize: 10,

      fontWeight:
        "800",

      marginRight: 3,

    },


    /*
    ========================================================
    VIDE
    ========================================================
    */

    emptyBox: {

      alignItems:
        "center",

      justifyContent:
        "center",

      paddingTop: 65,

      paddingHorizontal: 25,

      position:
        "relative",

    },


    emptyDecorationOne: {

      position:
        "absolute",

      width: 130,

      height: 130,

      borderRadius: 65,

      backgroundColor:
        "#DCFCE7",

      opacity: 0.4,

    },


    emptyIcon: {

      width: 84,

      height: 84,

      borderRadius: 28,

      backgroundColor:
        "#F1F5F9",

      justifyContent:
        "center",

      alignItems:
        "center",

      borderWidth: 1,

      borderColor:
        "#E2E8F0",

    },


    emptyTitle: {

      marginTop: 16,

      fontSize: 18,

      fontWeight:
        "800",

      color:
        "#111827",

      textAlign:
        "center",

    },


    emptyText: {

      marginTop: 8,

      color:
        "#64748B",

      textAlign:
        "center",

      fontSize: 13,

      lineHeight: 20,

    },

  });