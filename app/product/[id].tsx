import React, {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  Alert,
  Share,
  Modal,
  Pressable,
  Dimensions,
  Animated,
  PanResponder,
} from "react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  ArrowLeft,
  Heart,
  MessageCircle,
  Phone,
  Store,
  MapPin,
  Share2,
  ChevronRight,
  X,
  Package,
} from "lucide-react-native";

import {
  router,
  useLocalSearchParams,
} from "expo-router";

import { supabase } from "../../services/supabase";

import ProductCard from "../../components/ProductCard";

// =======================================================
// DIMENSIONS
// =======================================================

const {
  width: SCREEN_WIDTH,
} = Dimensions.get("window");

// =======================================================
// FAVORIS
// =======================================================

const FAVORITES_KEY = "marketsev_favorites";

// =======================================================
// TYPES
// =======================================================

type FavoriteItem = {
  id: string;

  type: "product" | "store";

  nom: string;

  image?: string | null;

  prix?: number | null;

  prix_cdf?: number | null;

  monnaie?: string | null;

  shop_name?: string | null;

  store_id?: number | string | null;

  ville?: string | null;

  commune?: string | null;

  quartier?: string | null;

  avenue?: string | null;
};

type Product = {
  id: string;

  nom: string;

  prix: number;

  prix_cdf?: number | null;

  monnaie?: string | null;

  image1?: string | null;

  disponible?: boolean | null;

  description?: string | null;

  categorie?: string | null;

  shop_name?: string | null;

  city?: string | null;

  commune?: string | null;

  quartier?: string | null;

  avenue?: string | null;

  building_name?: string | null;

  store_number?: string | null;

  merchant_phone?: string | null;

  whatsapp?: string | null;

  store_id?: number | string | null;

  status?: string | null;
};

type StoreData = {
  id: number | string;

  nom_boutique?: string | null;

  image?: string | null;

  ville?: string | null;

  commune?: string | null;

  quartier?: string | null;

  avenue?: string | null;

  numero_magasin?: string | null;
};

// =======================================================
// COMPOSANT PRINCIPAL
// =======================================================

export default function ProductDetails() {

  const params =
    useLocalSearchParams();

  const id =
    Array.isArray(params.id)
      ? params.id[0]
      : params.id;

  // =====================================================
  // ÉTATS
  // =====================================================

  const [product, setProduct] =
    useState<Product | null>(null);

  const [store, setStore] =
    useState<StoreData | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [loadingSimilar, setLoadingSimilar] =
    useState(false);

  const [similarProducts, setSimilarProducts] =
    useState<Product[]>([]);

  const [imageModalVisible, setImageModalVisible] =
    useState(false);

  const [imageError, setImageError] =
    useState(false);

  // =====================================================
  // FAVORIS
  // =====================================================

  const [isFavorite, setIsFavorite] =
    useState(false);

  const [favoriteLoading, setFavoriteLoading] =
    useState(false);

  // =====================================================
  // ZOOM IMAGE
  // =====================================================

  const zoomScale =
    useRef(
      new Animated.Value(1)
    ).current;

  const lastDistance =
    useRef<number | null>(
      null
    );

  const currentScale =
    useRef(1);

  // =====================================================
  // GESTES ZOOM
  // =====================================================

  const panResponder =
    useRef(
      PanResponder.create({

        onStartShouldSetPanResponder:
          () => true,

        onMoveShouldSetPanResponder:
          () => true,

        onPanResponderGrant:
          (event) => {

            const touches =
              event.nativeEvent.touches;

            if (
              touches.length === 2
            ) {

              const dx =
                touches[0].pageX -
                touches[1].pageX;

              const dy =
                touches[0].pageY -
                touches[1].pageY;

              lastDistance.current =
                Math.sqrt(
                  dx * dx +
                  dy * dy
                );
            }
          },

        onPanResponderMove:
          (event) => {

            const touches =
              event.nativeEvent.touches;

            if (
              touches.length !== 2
            ) {
              return;
            }

            const dx =
              touches[0].pageX -
              touches[1].pageX;

            const dy =
              touches[0].pageY -
              touches[1].pageY;

            const distance =
              Math.sqrt(
                dx * dx +
                dy * dy
              );

            if (
              lastDistance.current !== null
            ) {

              const difference =
                distance -
                lastDistance.current;

              let nextScale =
                currentScale.current +
                difference / 250;

              nextScale =
                Math.max(
                  1,
                  Math.min(
                    4,
                    nextScale
                  )
                );

              currentScale.current =
                nextScale;

              zoomScale.setValue(
                nextScale
              );
            }

            lastDistance.current =
              distance;
          },

        onPanResponderRelease:
          () => {

            lastDistance.current =
              null;
          },

        onPanResponderTerminate:
          () => {

            lastDistance.current =
              null;
          },

      })
    ).current;

  // =====================================================
  // OUVRIR IMAGE
  // =====================================================

  function openImageZoom() {

    if (!product?.image1) {
      return;
    }

    currentScale.current =
      1;

    zoomScale.setValue(
      1
    );

    setImageModalVisible(
      true
    );
  }

  // =====================================================
  // FERMER IMAGE
  // =====================================================

  function closeImageZoom() {

    currentScale.current =
      1;

    lastDistance.current =
      null;

    zoomScale.setValue(
      1
    );

    setImageModalVisible(
      false
    );
  }

  // =====================================================
  // CHARGEMENT
  // =====================================================

  useEffect(() => {

    if (id) {
      loadProduct();
    }

  }, [id]);

  // =====================================================
  // VÉRIFIER SI PRODUIT EST DANS LES FAVORIS
  // =====================================================

  useEffect(() => {

    if (product?.id) {
      loadFavoriteStatus(
        String(product.id)
      );
    }

  }, [product?.id]);

  // =====================================================
  // CHARGER ÉTAT FAVORI
  // =====================================================

  async function loadFavoriteStatus(
    productId: string
  ) {

    try {

      const storedFavorites =
        await AsyncStorage.getItem(
          FAVORITES_KEY
        );

      if (!storedFavorites) {

        setIsFavorite(false);

        return;
      }

      const favorites:
        FavoriteItem[] =
        JSON.parse(
          storedFavorites
        );

      const exists =
        favorites.some(
          (favorite) =>
            favorite.type ===
              "product" &&
            String(
              favorite.id
            ) ===
              String(
                productId
              )
        );

      setIsFavorite(
        exists
      );

    } catch (error) {

      console.log(
        "ERREUR LECTURE FAVORIS :",
        error
      );

      setIsFavorite(
        false
      );
    }
  }

  // =====================================================
  // AJOUTER / RETIRER FAVORI
  // =====================================================

  async function toggleProductFavorite() {

    if (
      !product ||
      favoriteLoading
    ) {
      return;
    }

    try {

      setFavoriteLoading(
        true
      );

      const storedFavorites =
        await AsyncStorage.getItem(
          FAVORITES_KEY
        );

      let favorites:
        FavoriteItem[] =
        storedFavorites
          ? JSON.parse(
              storedFavorites
            )
          : [];

      const existingIndex =
        favorites.findIndex(
          (favorite) =>
            favorite.type ===
              "product" &&
            String(
              favorite.id
            ) ===
              String(
                product.id
              )
        );

      // =================================================
      // RETIRER DES FAVORIS
      // =================================================

      if (
        existingIndex >= 0
      ) {

        favorites.splice(
          existingIndex,
          1
        );

        await AsyncStorage.setItem(
          FAVORITES_KEY,
          JSON.stringify(
            favorites
          )
        );

        setIsFavorite(
          false
        );

        Alert.alert(
          "Favoris",
          "Produit retiré de vos favoris."
        );

        return;
      }

      // =================================================
      // AJOUTER AUX FAVORIS
      // =================================================

      const favoriteProduct:
        FavoriteItem = {

        id:
          String(
            product.id
          ),

        type:
          "product",

        nom:
          product.nom,

        image:
          product.image1 ??
          null,

        prix:
          product.prix ??
          null,

        prix_cdf:
          product.prix_cdf ??
          null,

        monnaie:
          product.monnaie ??
          null,

        shop_name:
          store?.nom_boutique ||
          product.shop_name ||
          null,

        store_id:
          product.store_id ??
          null,

        ville:
          store?.ville ||
          product.city ||
          null,

        commune:
          store?.commune ||
          product.commune ||
          null,

        quartier:
          store?.quartier ||
          product.quartier ||
          null,

        avenue:
          store?.avenue ||
          product.avenue ||
          null,

      };

      favorites.unshift(
        favoriteProduct
      );

      await AsyncStorage.setItem(
        FAVORITES_KEY,
        JSON.stringify(
          favorites
        )
      );

      setIsFavorite(
        true
      );

      Alert.alert(
        "Favoris",
        "Produit ajouté à vos favoris."
      );

    } catch (error) {

      console.log(
        "ERREUR FAVORIS :",
        error
      );

      Alert.alert(
        "Erreur",
        "Impossible de modifier vos favoris pour le moment."
      );

    } finally {

      setFavoriteLoading(
        false
      );
    }
  }

  // =====================================================
  // CHARGER PRODUIT
  // =====================================================

  async function loadProduct() {

    try {

      setLoading(true);

      setProduct(null);

      setStore(null);

      setSimilarProducts([]);

      setImageError(false);

      setIsFavorite(false);

      if (!id) {

        setLoading(false);

        return;
      }

      // =================================================
      // PRODUIT
      // =================================================

      const {
        data,
        error,
      } =
        await supabase
          .from("products")
          .select("*")
          .eq(
            "id",
            id
          )
          .single();

      if (error) {

        console.log(
          "ERREUR PRODUIT :",
          error
        );

        setLoading(false);

        return;
      }

      if (!data) {

        setLoading(false);

        return;
      }

      const productData: Product = {

        ...data,

        id:
          String(
            data.id
          ),
      };

      setProduct(
        productData
      );

      // =================================================
      // BOUTIQUE
      // =================================================

      if (
        productData.store_id !==
          undefined &&
        productData.store_id !==
          null
      ) {

        const {
          data: storeData,
          error: storeError,
        } =
          await supabase
            .from("stores")
            .select(`
              id,
              nom_boutique,
              image,
              ville,
              commune,
              quartier,
              avenue,
              numero_magasin
            `)
            .eq(
              "id",
              productData.store_id
            )
            .maybeSingle();

        if (storeError) {

          console.log(
            "ERREUR BOUTIQUE :",
            storeError
          );
        }

        if (
          !storeError &&
          storeData
        ) {

          setStore(
            storeData
          );
        }
      }

      // =================================================
      // PRODUITS SIMILAIRES
      // =================================================

      await loadSimilarProducts(
        productData
      );

    } catch (error) {

      console.log(
        "ERREUR CHARGEMENT :",
        error
      );

    } finally {

      setLoading(false);

    }
  }

  // =====================================================
  // NORMALISER TEXTE
  // =====================================================

  function normalizeText(
    value?: string | null
  ): string {

    if (!value) {
      return "";
    }

    return value
      .toLowerCase()
      .normalize("NFD")
      .replace(
        /[\u0300-\u036f]/g,
        ""
      )
      .replace(
        /[^a-z0-9\s]/g,
        " "
      )
      .replace(
        /\s+/g,
        " "
      )
      .trim();
  }

  // =====================================================
  // MOTS IMPORTANTS
  // =====================================================

  function getImportantWords(
    value?: string | null
  ): string[] {

    const text =
      normalizeText(
        value
      );

    if (!text) {
      return [];
    }

    const stopWords =
      new Set([
        "avec",
        "pour",
        "dans",
        "sur",
        "les",
        "des",
        "une",
        "un",
        "est",
        "en",
        "et",
        "ou",
        "du",
        "de",
        "la",
        "le",
        "a",
        "au",
        "aux",
        "tres",
        "bon",
        "bonne",
        "etat",
        "neuf",
        "nouveau",
        "nouvelle",
        "disponible",
        "produit",
        "qualite",
      ]);

    return Array.from(
      new Set(
        text
          .split(/\s+/)
          .filter(
            (word) =>
              word.length >= 3 &&
              !stopWords.has(word)
          )
      )
    );
  }

  // =====================================================
  // SIMILARITÉ ENTRE MOTS
  // =====================================================

  function wordSimilarity(
    wordA: string,
    wordB: string
  ): number {

    if (!wordA || !wordB) {
      return 0;
    }

    if (
      wordA === wordB
    ) {
      return 1;
    }

    if (
      wordA.length >= 4 &&
      wordB.length >= 4
    ) {

      if (
        wordA.includes(wordB) ||
        wordB.includes(wordA)
      ) {
        return 0.85;
      }
    }

    const minLength =
      Math.min(
        wordA.length,
        wordB.length
      );

    let common = 0;

    for (
      let i = 0;
      i < minLength;
      i++
    ) {

      if (
        wordA[i] ===
        wordB[i]
      ) {

        common++;

      } else {

        break;
      }
    }

    const prefixRatio =
      common /
      Math.max(
        wordA.length,
        wordB.length
      );

    if (
      prefixRatio >= 0.65
    ) {
      return 0.70;
    }

    return 0;
  }

  // =====================================================
  // SIMILARITÉ ENTRE DEUX TEXTES
  // =====================================================

  function textSimilarity(
    textA?: string | null,
    textB?: string | null
  ): number {

    const wordsA =
      getImportantWords(
        textA
      );

    const wordsB =
      getImportantWords(
        textB
      );

    if (
      wordsA.length === 0 ||
      wordsB.length === 0
    ) {
      return 0;
    }

    let matchedScore = 0;

    const usedIndexes =
      new Set<number>();

    for (
      const wordA of wordsA
    ) {

      let bestScore = 0;

      let bestIndex = -1;

      wordsB.forEach(
        (
          wordB,
          index
        ) => {

          if (
            usedIndexes.has(
              index
            )
          ) {
            return;
          }

          const similarity =
            wordSimilarity(
              wordA,
              wordB
            );

          if (
            similarity >
            bestScore
          ) {

            bestScore =
              similarity;

            bestIndex =
              index;
          }
        }
      );

      if (
        bestScore >= 0.70 &&
        bestIndex >= 0
      ) {

        matchedScore +=
          bestScore;

        usedIndexes.add(
          bestIndex
        );
      }
    }

    const denominator =
      Math.max(
        wordsA.length,
        wordsB.length
      );

    return Math.min(
      1,
      matchedScore /
        denominator
    );
  }

  // =====================================================
  // SIMILARITÉ NOM
  // =====================================================

  function nameSimilarity(
    nameA?: string | null,
    nameB?: string | null
  ): number {

    const a =
      normalizeText(
        nameA
      );

    const b =
      normalizeText(
        nameB
      );

    if (!a || !b) {
      return 0;
    }

    if (
      a === b
    ) {
      return 1;
    }

    if (
      a.includes(b) ||
      b.includes(a)
    ) {
      return 0.90;
    }

    return textSimilarity(
      a,
      b
    );
  }

  // =====================================================
  // SIMILARITÉ CATÉGORIE
  // =====================================================

  function categorySimilarity(
    categoryA?: string | null,
    categoryB?: string | null
  ): number {

    const a =
      normalizeText(
        categoryA
      );

    const b =
      normalizeText(
        categoryB
      );

    if (!a || !b) {
      return 0;
    }

    if (
      a === b
    ) {
      return 1;
    }

    return textSimilarity(
      a,
      b
    );
  }

  // =====================================================
  // SIMILARITÉ DESCRIPTION
  // =====================================================

  function descriptionSimilarity(
    descriptionA?: string | null,
    descriptionB?: string | null
  ): number {

    const a =
      normalizeText(
        descriptionA
      );

    const b =
      normalizeText(
        descriptionB
      );

    if (!a || !b) {
      return 0;
    }

    if (
      a === b
    ) {
      return 1;
    }

    return textSimilarity(
      a,
      b
    );
  }

  // =====================================================
  // BOUTIQUES ACTIVES
  // =====================================================

  async function getActiveStoreIds(): Promise<
    string[]
  > {

    try {

      const {
        data,
        error,
      } =
        await supabase.rpc(
          "get_active_store_ids"
        );

      if (error) {

        console.log(
          "ERREUR BOUTIQUES ACTIVES :",
          error
        );

        return [];
      }

      if (!data) {
        return [];
      }

      const ids =
        data
          .map(
            (
              item: any
            ) => {

              if (
                typeof item ===
                  "object" &&
                item !== null
              ) {

                return String(
                  item.store_id
                );
              }

              return String(
                item
              );
            }
          )
          .filter(
            (
              value: string
            ) =>
              value !==
                "undefined" &&
              value !==
                "null"
          );

      return ids;

    } catch (error) {

      console.log(
        "ERREUR ACTIVE STORES :",
        error
      );

      return [];
    }
  }

  // =====================================================
  // PRODUITS SIMILAIRES
  // =====================================================

  async function loadSimilarProducts(
    currentProduct: Product
  ) {

    try {

      setLoadingSimilar(
        true
      );

      setSimilarProducts(
        []
      );

      const currentId =
        String(
          currentProduct.id
        );

      const activeStoreIds =
        await getActiveStoreIds();

      if (
        activeStoreIds.length ===
        0
      ) {

        setSimilarProducts(
          []
        );

        return;
      }

      const {
        data,
        error,
      } =
        await supabase
          .from("products")
          .select(`
            id,
            nom,
            prix,
            prix_cdf,
            monnaie,
            image1,
            disponible,
            description,
            categorie,
            shop_name,
            city,
            commune,
            quartier,
            avenue,
            building_name,
            store_number,
            merchant_phone,
            whatsapp,
            store_id,
            status
          `)
          .in(
            "store_id",
            activeStoreIds
          )
          .eq(
            "status",
            "active"
          )
          .eq(
            "disponible",
            true
          )
          .neq(
            "id",
            currentId
          )
          .limit(
            100
          );

      if (error) {

        console.log(
          "ERREUR PRODUITS SIMILAIRES :",
          error
        );

        setSimilarProducts(
          []
        );

        return;
      }

      if (
        !data ||
        data.length === 0
      ) {

        setSimilarProducts(
          []
        );

        return;
      }

      const products: Product[] =
        data.map(
          (
            item: any
          ) => ({

            ...item,

            id:
              String(
                item.id
              ),

          })
        );

      // =================================================
      // CALCUL SIMILARITÉ
      // =================================================

      const scoredProducts =
        products.map(
          (
            item: Product
          ) => {

            const nameScore =
              nameSimilarity(
                currentProduct.nom,
                item.nom
              );

            const categoryScore =
              categorySimilarity(
                currentProduct.categorie,
                item.categorie
              );

            const descriptionScore =
              descriptionSimilarity(
                currentProduct.description,
                item.description
              );

            let score = 0;

            // NOM
            if (
              nameScore >= 0.90
            ) {

              score += 60;

            } else if (
              nameScore >= 0.70
            ) {

              score += 45;

            } else if (
              nameScore >= 0.50
            ) {

              score += 30;
            }

            // DESCRIPTION
            if (
              descriptionScore >= 0.80
            ) {

              score += 35;

            } else if (
              descriptionScore >= 0.60
            ) {

              score += 25;

            } else if (
              descriptionScore >= 0.40
            ) {

              score += 15;
            }

            // CATÉGORIE
            if (
              categoryScore >= 0.90
            ) {

              score += 15;

            } else if (
              categoryScore >= 0.70
            ) {

              score += 10;
            }

            const hasStrongName =
              nameScore >= 0.50;

            const hasStrongDescription =
              descriptionScore >= 0.40;

            const sameCategory =
              categoryScore >= 0.90;

            if (
              sameCategory &&
              nameScore < 0.35 &&
              descriptionScore < 0.25
            ) {

              score = 0;
            }

            if (
              !hasStrongName &&
              !hasStrongDescription
            ) {

              score = 0;
            }

            if (
              nameScore >= 0.80
            ) {

              score += 25;
            }

            if (
              nameScore >= 0.50 &&
              categoryScore >= 0.90
            ) {

              score += 20;
            }

            if (
              nameScore >= 0.50 &&
              descriptionScore >= 0.40
            ) {

              score += 20;
            }

            return {

              product: item,

              score,

              nameScore,

              categoryScore,

              descriptionScore,

            };
          }
        );

      // =================================================
      // FILTRAGE STRICT
      // =================================================

      const filteredProducts =
        scoredProducts.filter(
          (
            item
          ) => {

            const {
              score,
              nameScore,
              categoryScore,
              descriptionScore,
            } = item;

            if (
              nameScore >= 0.70
            ) {
              return true;
            }

            if (
              nameScore >= 0.50 &&
              categoryScore >= 0.90
            ) {
              return true;
            }

            if (
              descriptionScore >= 0.60 &&
              categoryScore >= 0.70
            ) {
              return true;
            }

            if (
              nameScore >= 0.40 &&
              descriptionScore >= 0.40
            ) {
              return true;
            }

            if (
              score >= 65
            ) {
              return true;
            }

            return false;
          }
        );

      // =================================================
      // TRI
      // =================================================

      const sortedProducts =
        filteredProducts
          .sort(
            (
              a,
              b
            ) => {

              if (
                b.nameScore !==
                a.nameScore
              ) {

                return (
                  b.nameScore -
                  a.nameScore
                );
              }

              if (
                b.descriptionScore !==
                a.descriptionScore
              ) {

                return (
                  b.descriptionScore -
                  a.descriptionScore
                );
              }

              if (
                b.categoryScore !==
                a.categoryScore
              ) {

                return (
                  b.categoryScore -
                  a.categoryScore
                );
              }

              return (
                b.score -
                a.score
              );
            }
          )
          .slice(
            0,
            10
          )
          .map(
            (
              item
            ) =>
              item.product
          );

      setSimilarProducts(
        sortedProducts
      );

    } catch (error) {

      console.log(
        "ERREUR SIMILAIRES :",
        error
      );

      setSimilarProducts(
        []
      );

    } finally {

      setLoadingSimilar(
        false
      );

    }
  }

  // =====================================================
  // FORMAT PRIX
  // =====================================================

  function formatPrice() {

    if (!product) {
      return null;
    }

    const hasCDF =
      product.prix_cdf !==
        undefined &&
      product.prix_cdf !==
        null &&
      Number(
        product.prix_cdf
      ) > 0;

    if (hasCDF) {

      return (

        <View>

          <Text
            style={
              styles.priceUSD
            }
          >
            {product.prix} $
          </Text>

          <Text
            style={
              styles.priceCDF
            }
          >
            {product.prix_cdf} FC
          </Text>

        </View>
      );
    }

    return (

      <Text
        style={
          styles.priceUSD
        }
      >

        {product.prix}

        {
          product.monnaie ===
          "CDF"
            ? " FC"
            : " $"
        }

      </Text>
    );
  }

  // =====================================================
  // PRIX POUR PARTAGE
  // =====================================================

  function getSharePrice(): string {

    if (!product) {
      return "";
    }

    const hasCDF =
      product.prix_cdf !==
        undefined &&
      product.prix_cdf !==
        null &&
      Number(
        product.prix_cdf
      ) > 0;

    if (hasCDF) {

      return (
        `${product.prix} $ / ` +
        `${product.prix_cdf} FC`
      );
    }

    return (
      `${product.prix}` +
      (
        product.monnaie ===
        "CDF"
          ? " FC"
          : " $"
      )
    );
  }

  // =====================================================
  // ADRESSE PROFESSIONNELLE
  // =====================================================

  function getShareAddress(): string {

    const parts: string[] = [];

    const ville =
      store?.ville ||
      product?.city;

    const commune =
      store?.commune ||
      product?.commune;

    const quartier =
      store?.quartier ||
      product?.quartier;

    const avenue =
      store?.avenue ||
      product?.avenue;

    const meuble =
      product?.building_name;

    const magasin =
      store?.numero_magasin ||
      product?.store_number;

    if (ville) {
      parts.push(ville);
    }

    if (commune) {
      parts.push(commune);
    }

    if (quartier) {
      parts.push(quartier);
    }

    if (avenue) {
      parts.push(avenue);
    }

    if (meuble) {

      parts.push(
        `Meuble : ${meuble}`
      );
    }

    if (magasin) {

      parts.push(
        `Magasin : ${magasin}`
      );
    }

    if (
      parts.length === 0
    ) {

      return "Adresse non renseignée";
    }

    return parts.join(
      ", "
    );
  }

  // =====================================================
  // ADRESSE POUR AFFICHAGE
  // =====================================================

  function getProfessionalAddress(): string {

    const parts: string[] = [];

    const ville =
      store?.ville ||
      product?.city;

    const commune =
      store?.commune ||
      product?.commune;

    const quartier =
      store?.quartier ||
      product?.quartier;

    const avenue =
      store?.avenue ||
      product?.avenue;

    const meuble =
      product?.building_name;

    const magasin =
      store?.numero_magasin ||
      product?.store_number;

    if (ville) {
      parts.push(ville);
    }

    if (commune) {
      parts.push(commune);
    }

    if (quartier) {
      parts.push(quartier);
    }

    if (avenue) {
      parts.push(avenue);
    }

    if (meuble) {

      parts.push(
        meuble
      );
    }

    if (magasin) {

      parts.push(
        `Magasin ${magasin}`
      );
    }

    if (
      parts.length === 0
    ) {

      return "Adresse non renseignée";
    }

    return parts.join(
      " • "
    );
  }

  // =====================================================
  // WHATSAPP
  // =====================================================

  async function openWhatsApp() {

    if (!product?.whatsapp) {

      Alert.alert(
        "WhatsApp",
        "Ce commerçant n'a pas renseigné son numéro."
      );

      return;
    }

    let phone =
      String(
        product.whatsapp
      ).replace(
        /\D/g,
        ""
      );

    if (
      phone.startsWith("0")
    ) {

      phone =
        "243" +
        phone.substring(1);
    }

    if (
      !phone.startsWith("243") &&
      phone.length <= 9
    ) {

      phone =
        "243" +
        phone;
    }

    if (!phone) {

      Alert.alert(
        "WhatsApp",
        "Numéro WhatsApp invalide."
      );

      return;
    }

    const url =
      `https://wa.me/${phone}`;

    try {

      const supported =
        await Linking.canOpenURL(
          url
        );

      if (supported) {

        await Linking.openURL(
          url
        );

      } else {

        Alert.alert(
          "WhatsApp",
          "Impossible d'ouvrir WhatsApp."
        );
      }

    } catch (error) {

      console.log(
        "ERREUR WHATSAPP :",
        error
      );

      Alert.alert(
        "Erreur",
        "Impossible d'ouvrir WhatsApp."
      );
    }
  }

  // =====================================================
  // APPEL
  // =====================================================

  async function callMerchant() {

    if (!product?.merchant_phone) {

      Alert.alert(
        "Téléphone",
        "Numéro indisponible."
      );

      return;
    }

    try {

      await Linking.openURL(
        `tel:${product.merchant_phone}`
      );

    } catch (error) {

      console.log(
        "ERREUR APPEL :",
        error
      );

      Alert.alert(
        "Erreur",
        "Impossible de lancer l'appel."
      );
    }
  }

  // =====================================================
  // PARTAGER
  // =====================================================

  async function shareProduct() {

    if (!product) {
      return;
    }

    try {

      const storeName =
        store?.nom_boutique ||
        product.shop_name ||
        "Boutique MarketSev";

      const address =
        getShareAddress();

      const price =
        getSharePrice();

      const message =
        `🛍️ ${product.nom}\n\n` +
        `💰 Prix : ${price}\n\n` +
        `🏪 Boutique : ${storeName}\n\n` +
        `📍 Adresse : ${address}\n\n` +
        `📱 Trouvé sur MarketSev`;

      await Share.share({

        title:
          product.nom,

        message,

      });

    } catch (error) {

      console.log(
        "ERREUR PARTAGE :",
        error
      );
    }
  }

  // =====================================================
  // OUVRIR BOUTIQUE
  // =====================================================

  function openStore() {

    if (!store?.id) {

      Alert.alert(
        "Boutique",
        "Cette boutique n'est pas disponible."
      );

      return;
    }

    router.push({

      pathname:
        "/store/[id]",

      params: {

        id:
          String(
            store.id
          ),

      },

    });
  }

  // =====================================================
  // CHARGEMENT
  // =====================================================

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
          Chargement du produit...
        </Text>

      </View>
    );
  }

  // =====================================================
  // PRODUIT INTROUVABLE
  // =====================================================

  if (!product) {

    return (

      <View
        style={
          styles.loading
        }
      >

        <Store
          size={45}
          color="#94A3B8"
        />

        <Text
          style={
            styles.notFound
          }
        >
          Produit introuvable
        </Text>

        <TouchableOpacity
          style={
            styles.backSimpleButton
          }
          onPress={() =>
            router.back()
          }
        >

          <Text
            style={
              styles.backSimpleText
            }
          >
            Retour
          </Text>

        </TouchableOpacity>

      </View>
    );
  }

  // =====================================================
  // DONNÉES
  // =====================================================

  const productImage =
    product.image1 ||
    "";

  const storeName =
    store?.nom_boutique ||
    product.shop_name ||
    "Boutique MarketSev";

  const storeImage =
    store?.image ||
    "";

  const professionalAddress =
    getProfessionalAddress();

  // =====================================================
  // INTERFACE
  // =====================================================

  return (

    <View
      style={
        styles.container
      }
    >

      {/* =================================================
          IMAGE PRODUIT
          ================================================= */}

      <View
        style={
          styles.imageContainer
        }
      >

        <TouchableOpacity
          activeOpacity={0.95}
          style={
            styles.imageTouchable
          }
          onPress={
            openImageZoom
          }
        >

          {productImage &&
          !imageError ? (

            <Image
              source={{
                uri:
                  productImage,
              }}
              style={
                styles.image
              }
              resizeMode="cover"
              onError={() =>
                setImageError(
                  true
                )
              }
            />

          ) : (

            <View
              style={
                styles.imagePlaceholder
              }
            >

              <Package
                size={45}
                color="#94A3B8"
              />

              <Text
                style={
                  styles.imagePlaceholderText
                }
              >
                Image indisponible
              </Text>

            </View>
          )}

        </TouchableOpacity>

        {/* =================================================
            RETOUR
            ================================================= */}

        <TouchableOpacity
          style={
            styles.floatingBack
          }
          onPress={() =>
            router.back()
          }
        >

          <ArrowLeft
            size={22}
            color="#111827"
          />

        </TouchableOpacity>

        {/* =================================================
            ACTIONS
            ================================================= */}

        <View
          style={
            styles.floatingActions
          }
        >

          {/* FAVORI */}

          <TouchableOpacity
            style={[
              styles.floatingButton,
              isFavorite &&
                styles.floatingFavoriteButton,
            ]}
            onPress={
              toggleProductFavorite
            }
            activeOpacity={0.8}
            disabled={
              favoriteLoading
            }
          >

            {favoriteLoading ? (

              <ActivityIndicator
                size="small"
                color="#EF4444"
              />

            ) : (

              <Heart
                size={20}
                color={
                  isFavorite
                    ? "#EF4444"
                    : "#64748B"
                }
                fill={
                  isFavorite
                    ? "#EF4444"
                    : "transparent"
                }
              />

            )}

          </TouchableOpacity>

          {/* PARTAGE */}

          <TouchableOpacity
            style={
              styles.floatingButton
            }
            onPress={
              shareProduct
            }
          >

            <Share2
              size={20}
              color="#208AEF"
            />

          </TouchableOpacity>

        </View>

      </View>

      {/* =================================================
          CONTENU
          ================================================= */}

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
            styles.content
          }
        >

          {/* NOM */}

          <Text
            style={
              styles.productName
            }
          >
            {product.nom}
          </Text>

          {/* PRIX */}

          {formatPrice()}

          {/* DISPONIBILITÉ */}

          <View
            style={[
              styles.badge,
              {
                backgroundColor:
                  product.disponible
                    ? "#DCFCE7"
                    : "#FEE2E2",
              },
            ]}
          >

            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor:
                    product.disponible
                      ? "#16A34A"
                      : "#DC2626",
                },
              ]}
            />

            <Text
              style={{
                color:
                  product.disponible
                    ? "#16A34A"
                    : "#DC2626",

                fontWeight:
                  "800",
              }}
            >

              {product.disponible
                ? "Disponible"
                : "Indisponible"}

            </Text>

          </View>

          {/* CATÉGORIE */}

          {product.categorie && (

            <View
              style={
                styles.categoryBadge
              }
            >

              <Text
                style={
                  styles.categoryBadgeText
                }
              >
                Catégorie :{" "}
                {product.categorie}
              </Text>

            </View>
          )}

          {/* =================================================
              BOUTIQUE
              ================================================= */}

          <TouchableOpacity
            style={
              styles.storeCard
            }
            onPress={
              openStore
            }
            activeOpacity={0.8}
            disabled={
              !store?.id
            }
          >

            <View
              style={
                styles.storeLogoBox
              }
            >

              {storeImage ? (

                <Image
                  source={{
                    uri:
                      storeImage,
                  }}
                  style={
                    styles.storeLogo
                  }
                />

              ) : (

                <Store
                  size={24}
                  color="#22C55E"
                />

              )}

            </View>

            <View
              style={
                styles.storeInfo
              }
            >

              <Text
                style={
                  styles.storeLabel
                }
              >
                Boutique
              </Text>

              <Text
                style={
                  styles.storeName
                }
                numberOfLines={
                  1
                }
              >
                {storeName}
              </Text>

            </View>

            {store?.id && (

              <View
                style={
                  styles.storeArrow
                }
              >

                <ChevronRight
                  size={22}
                  color="#64748B"
                />

              </View>
            )}

          </TouchableOpacity>

          {/* =================================================
              ADRESSE PROFESSIONNELLE
              ================================================= */}

          <View
            style={
              styles.addressCard
            }
          >

            <View
              style={
                styles.addressHeader
              }
            >

              <View
                style={
                  styles.addressIconBox
                }
              >

                <MapPin
                  size={21}
                  color="#208AEF"
                />

              </View>

              <View
                style={
                  styles.addressHeaderText
                }
              >

                <Text
                  style={
                    styles.addressTitle
                  }
                >
                  Adresse de la boutique
                </Text>

                <Text
                  style={
                    styles.addressSubtitle
                  }
                >
                  Retrouvez facilement ce produit
                </Text>

              </View>

            </View>

            <View
              style={
                styles.addressDivider
              }
            />

            {/* ADRESSE PRINCIPALE */}

            <View
              style={
                styles.professionalAddressBox
              }
            >

              <MapPin
                size={19}
                color="#208AEF"
              />

              <Text
                style={
                  styles.professionalAddressText
                }
              >
                {professionalAddress}
              </Text>

            </View>

            {/* DÉTAILS */}

            <View
              style={
                styles.addressGrid
              }
            >

              <AddressItem
                label="Ville"
                value={
                  store?.ville ||
                  product.city
                }
              />

              <AddressItem
                label="Commune"
                value={
                  store?.commune ||
                  product.commune
                }
              />

              <AddressItem
                label="Quartier"
                value={
                  store?.quartier ||
                  product.quartier
                }
              />

              <AddressItem
                label="Avenue"
                value={
                  store?.avenue ||
                  product.avenue
                }
              />

              {product.building_name && (

                <AddressItem
                  label="Meuble"
                  value={
                    product.building_name
                  }
                />

              )}

              {(store?.numero_magasin ||
                product.store_number) && (

                <AddressItem
                  label="Meuble / numéro du magasin"
                  value={
                    store?.numero_magasin ||
                    product.store_number
                  }
                />

              )}

            </View>

          </View>

          {/* =================================================
              DESCRIPTION
              ================================================= */}

          <View
            style={
              styles.card
            }
          >

            <Text
              style={
                styles.cardTitleSimple
              }
            >
              Description
            </Text>

            <Text
              style={
                styles.description
              }
            >
              {product.description ||
                "Aucune description disponible pour ce produit."}
            </Text>

          </View>

          {/* =================================================
              CONTACT
              ================================================= */}

          <View
            style={
              styles.contactRow
            }
          >

            <TouchableOpacity
              style={
                styles.whatsappButton
              }
              onPress={
                openWhatsApp
              }
              activeOpacity={0.8}
            >

              <MessageCircle
                size={21}
                color="#FFFFFF"
              />

              <Text
                style={
                  styles.whatsappText
                }
              >
                WhatsApp
              </Text>

            </TouchableOpacity>

            <TouchableOpacity
              style={
                styles.callButton
              }
              onPress={
                callMerchant
              }
              activeOpacity={0.8}
            >

              <Phone
                size={21}
                color="#208AEF"
              />

              <Text
                style={
                  styles.callText
                }
              >
                Appeler
              </Text>

            </TouchableOpacity>

          </View>

          {/* =================================================
              PRODUITS SIMILAIRES
              ================================================= */}

          {(
            loadingSimilar ||
            similarProducts.length > 0
          ) && (

            <View
              style={
                styles.similarSection
              }
            >

              <Text
                style={
                  styles.similarTitle
                }
              >
                Produits similaires
              </Text>

              <Text
                style={
                  styles.similarSubtitle
                }
              >
                Produits réellement proches de ce produit
              </Text>

              {loadingSimilar ? (

                <View
                  style={
                    styles.similarLoading
                  }
                >

                  <ActivityIndicator
                    size="small"
                    color="#22C55E"
                  />

                  <Text
                    style={
                      styles.similarLoadingText
                    }
                  >
                    Recherche de produits similaires...
                  </Text>

                </View>

              ) : (

                <View
                  style={
                    styles.similarGrid
                  }
                >

                  {similarProducts.map(
                    (
                      item: Product
                    ) => (

                      <View
                        key={
                          String(
                            item.id
                          )
                        }
                        style={
                          styles.similarItem
                        }
                      >

                        <ProductCard
                          product={{

                            id:
                              String(
                                item.id
                              ),

                            nom:
                              item.nom,

                            prix:
                              item.prix,

                            prix_cdf:
                              item.prix_cdf ??
                              undefined,

                            monnaie:
                              item.monnaie ??
                              undefined,

                            image1:
                              item.image1 ??
                              undefined,

                            shop_name:
                              item.shop_name ??
                              undefined,

                            city:
                              item.city ??
                              undefined,

                            disponible:
                              item.disponible ??
                              false,

                          }}
                        />

                      </View>
                    )
                  )}

                </View>
              )}

            </View>
          )}

          <View
            style={
              styles.bottomSpace
            }
          />

        </View>

      </ScrollView>

      {/* =================================================
          MODAL ZOOM
          ================================================= */}

      <Modal
        visible={
          imageModalVisible
        }
        transparent
        animationType="fade"
        onRequestClose={
          closeImageZoom
        }
      >

        <View
          style={
            styles.modalContainer
          }
        >

          <Pressable
            style={
              styles.modalBackground
            }
            onPress={
              closeImageZoom
            }
          />

          {/* FERMER */}

          <TouchableOpacity
            style={
              styles.closeModal
            }
            onPress={
              closeImageZoom
            }
          >

            <X
              size={25}
              color="#FFFFFF"
            />

          </TouchableOpacity>

          {/* ZONE ZOOM */}

          <View
            style={
              styles.zoomArea
            }
            {...panResponder.panHandlers}
          >

            <Animated.Image
              source={{
                uri:
                  productImage,
              }}
              style={[
                styles.fullImage,
                {
                  transform: [
                    {
                      scale:
                        zoomScale,
                    },
                  ],
                },
              ]}
              resizeMode="contain"
            />

          </View>

        </View>

      </Modal>

    </View>
  );
}

// =======================================================
// COMPOSANT ADRESSE
// =======================================================

function AddressItem({
  label,
  value,
}: {
  label: string;
  value?: string | null;
}) {

  if (!value) {
    return null;
  }

  return (

    <View
      style={
        styles.addressItem
      }
    >

      <Text
        style={
          styles.addressLabel
        }
      >
        {label}
      </Text>

      <Text
        style={
          styles.addressValue
        }
        numberOfLines={
          2
        }
      >
        {value}
      </Text>

    </View>
  );
}

// =======================================================
// STYLES
// =======================================================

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
      marginTop: 10,
      fontSize: 13,
      color:
        "#64748B",
    },

    notFound: {
      marginTop: 15,
      fontSize: 18,
      fontWeight:
        "700",
      color:
        "#111827",
    },

    backSimpleButton: {
      marginTop: 20,
      paddingHorizontal: 25,
      paddingVertical: 12,
      borderRadius: 12,
      backgroundColor:
        "#22C55E",
    },

    backSimpleText: {
      color:
        "#FFFFFF",
      fontWeight:
        "700",
    },

    container: {
      flex: 1,
      backgroundColor:
        "#F8FAFC",
    },

    scrollContent: {
      paddingBottom: 20,
    },

    // ===================================================
    // IMAGE
    // ===================================================

    imageContainer: {
      width: "100%",
      height: 330,
      position:
        "relative",
      backgroundColor:
        "#E5E7EB",
      borderRadius: 28,
      overflow:
        "hidden",
    },

    imageTouchable: {
      width: "100%",
      height: "100%",
    },

    image: {
      width: "100%",
      height: "100%",
      backgroundColor:
        "#E5E7EB",
      borderRadius: 28,
    },

    imagePlaceholder: {
      width: "100%",
      height: "100%",
      justifyContent:
        "center",
      alignItems:
        "center",
      backgroundColor:
        "#E2E8F0",
      borderRadius: 28,
    },

    imagePlaceholderText: {
      marginTop: 10,
      color:
        "#64748B",
      fontWeight:
        "600",
    },

    // ===================================================
    // BOUTONS FLOTTANTS
    // ===================================================

    floatingBack: {
      position:
        "absolute",
      top: 45,
      left: 15,
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor:
        "#FFFFFF",
      justifyContent:
        "center",
      alignItems:
        "center",
      elevation: 5,
      shadowOpacity:
        0.12,
      shadowRadius:
        8,
      shadowOffset: {
        width: 0,
        height: 3,
      },
    },

    floatingActions: {
      position:
        "absolute",
      top: 45,
      right: 15,
      flexDirection:
        "row",
    },

    floatingButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor:
        "#FFFFFF",
      justifyContent:
        "center",
      alignItems:
        "center",
      marginLeft: 8,
      elevation: 5,
      shadowOpacity:
        0.12,
      shadowRadius:
        8,
      shadowOffset: {
        width: 0,
        height: 3,
      },
    },

    floatingFavoriteButton: {
      backgroundColor:
        "#FEF2F2",
    },

    // ===================================================
    // CONTENU
    // ===================================================

    content: {
      paddingHorizontal: 18,
      paddingTop: 20,
    },

    productName: {
      fontSize: 27,
      fontWeight:
        "800",
      color:
        "#111827",
    },

    priceUSD: {
      fontSize: 30,
      fontWeight:
        "800",
      color:
        "#22C55E",
      marginTop: 10,
    },

    priceCDF: {
      fontSize: 25,
      fontWeight:
        "800",
      color:
        "#208AEF",
      marginTop: 4,
    },

    badge: {
      alignSelf:
        "flex-start",
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 20,
      marginTop: 14,
      flexDirection:
        "row",
      alignItems:
        "center",
    },

    statusDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      marginRight: 7,
    },

    // ===================================================
    // CATÉGORIE
    // ===================================================

    categoryBadge: {
      alignSelf:
        "flex-start",
      backgroundColor:
        "#EFF6FF",
      borderRadius: 14,
      paddingHorizontal: 12,
      paddingVertical: 7,
      marginTop: 10,
      borderWidth: 1,
      borderColor:
        "#DBEAFE",
    },

    categoryBadgeText: {
      fontSize: 12,
      color:
        "#208AEF",
      fontWeight:
        "700",
    },

    // ===================================================
    // BOUTIQUE
    // ===================================================

    storeCard: {
      backgroundColor:
        "#FFFFFF",
      borderRadius: 20,
      padding: 14,
      marginTop: 20,
      flexDirection:
        "row",
      alignItems:
        "center",
      borderWidth: 1,
      borderColor:
        "#E2E8F0",
      elevation: 2,
      shadowOpacity:
        0.05,
      shadowRadius:
        6,
      shadowOffset: {
        width: 0,
        height: 2,
      },
    },

    storeLogoBox: {
      width: 58,
      height: 58,
      borderRadius: 17,
      backgroundColor:
        "#DCFCE7",
      justifyContent:
        "center",
      alignItems:
        "center",
      overflow:
        "hidden",
    },

    storeLogo: {
      width: 58,
      height: 58,
      borderRadius: 17,
    },

    storeInfo: {
      flex: 1,
      marginLeft: 13,
    },

    storeLabel: {
      fontSize: 13,
      color:
        "#64748B",
      fontWeight:
        "600",
      marginBottom: 3,
    },

    storeName: {
      fontSize: 18,
      color:
        "#111827",
      fontWeight:
        "800",
    },

    storeArrow: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor:
        "#F1F5F9",
      justifyContent:
        "center",
      alignItems:
        "center",
      marginLeft: 8,
    },

    // ===================================================
    // ADRESSE
    // ===================================================

    addressCard: {
      backgroundColor:
        "#FFFFFF",
      borderRadius: 20,
      padding: 18,
      marginTop: 18,
      borderWidth: 1,
      borderColor:
        "#E2E8F0",
      elevation: 2,
      shadowOpacity:
        0.05,
      shadowRadius:
        7,
      shadowOffset: {
        width: 0,
        height: 3,
      },
    },

    addressHeader: {
      flexDirection:
        "row",
      alignItems:
        "center",
    },

    addressIconBox: {
      width: 45,
      height: 45,
      borderRadius: 15,
      backgroundColor:
        "#EFF6FF",
      justifyContent:
        "center",
      alignItems:
        "center",
      marginRight: 12,
    },

    addressHeaderText: {
      flex: 1,
    },

    addressTitle: {
      fontSize: 17,
      fontWeight:
        "800",
      color:
        "#111827",
    },

    addressSubtitle: {
      fontSize: 12,
      color:
        "#94A3B8",
      marginTop: 3,
    },

    addressDivider: {
      height: 1,
      backgroundColor:
        "#E2E8F0",
      marginVertical: 15,
    },

    // ===================================================
    // ADRESSE PRINCIPALE
    // ===================================================

    professionalAddressBox: {
      flexDirection:
        "row",
      alignItems:
        "flex-start",
      backgroundColor:
        "#F8FAFC",
      borderRadius: 15,
      padding: 13,
      marginBottom: 14,
      borderWidth: 1,
      borderColor:
        "#E2E8F0",
    },

    professionalAddressText: {
      flex: 1,
      marginLeft: 9,
      fontSize: 14,
      lineHeight: 21,
      color:
        "#334155",
      fontWeight:
        "700",
    },

    addressGrid: {
      flexDirection:
        "row",
      flexWrap:
        "wrap",
      justifyContent:
        "space-between",
    },

    addressItem: {
      width: "48%",
      backgroundColor:
        "#F8FAFC",
      borderRadius: 13,
      padding: 11,
      marginBottom: 9,
    },

    addressLabel: {
      fontSize: 11,
      color:
        "#94A3B8",
      fontWeight:
        "700",
      marginBottom: 4,
    },

    addressValue: {
      fontSize: 14,
      color:
        "#334155",
      fontWeight:
        "700",
    },

    // ===================================================
    // DESCRIPTION
    // ===================================================

    card: {
      backgroundColor:
        "#FFFFFF",
      borderRadius: 20,
      padding: 18,
      marginTop: 18,
      borderWidth: 1,
      borderColor:
        "#E2E8F0",
      elevation: 2,
      shadowOpacity:
        0.05,
      shadowRadius:
        7,
      shadowOffset: {
        width: 0,
        height: 3,
      },
    },

    cardTitleSimple: {
      fontSize: 18,
      fontWeight:
        "800",
      color:
        "#111827",
    },

    description: {
      fontSize: 15,
      color:
        "#475569",
      lineHeight: 25,
      marginTop: 10,
    },

    // ===================================================
    // CONTACT
    // ===================================================

    contactRow: {
      flexDirection:
        "row",
      marginTop: 22,
      gap: 10,
    },

    whatsappButton: {
      flex: 1,
      height: 54,
      backgroundColor:
        "#22C55E",
      borderRadius: 14,
      flexDirection:
        "row",
      justifyContent:
        "center",
      alignItems:
        "center",
    },

    whatsappText: {
      color:
        "#FFFFFF",
      fontWeight:
        "800",
      fontSize: 14,
      marginLeft: 7,
    },

    callButton: {
      flex: 1,
      height: 54,
      backgroundColor:
        "#FFFFFF",
      borderRadius: 14,
      borderWidth: 2,
      borderColor:
        "#208AEF",
      flexDirection:
        "row",
      justifyContent:
        "center",
      alignItems:
        "center",
    },

    callText: {
      color:
        "#208AEF",
      fontWeight:
        "800",
      fontSize: 14,
      marginLeft: 7,
    },

    // ===================================================
    // PRODUITS SIMILAIRES
    // ===================================================

    similarSection: {
      marginTop: 30,
    },

    similarTitle: {
      fontSize: 21,
      fontWeight:
        "800",
      color:
        "#111827",
    },

    similarSubtitle: {
      fontSize: 12,
      color:
        "#64748B",
      marginTop: 4,
      marginBottom: 15,
    },

    similarGrid: {
      width: "100%",
      flexDirection:
        "row",
      flexWrap:
        "wrap",
      justifyContent:
        "space-between",
    },

    similarItem: {
      width: "48%",
      marginBottom: 14,
    },

    similarLoading: {
      alignItems:
        "center",
      justifyContent:
        "center",
      flexDirection:
        "row",
      paddingVertical: 20,
    },

    similarLoadingText: {
      marginLeft: 8,
      fontSize: 12,
      color:
        "#64748B",
    },

    noSimilar: {
      backgroundColor:
        "#FFFFFF",
      borderRadius: 18,
      padding: 25,
      alignItems:
        "center",
      justifyContent:
        "center",
      borderWidth: 1,
      borderColor:
        "#E2E8F0",
    },

    noSimilarText: {
      marginTop: 10,
      textAlign:
        "center",
      fontSize: 13,
      color:
        "#64748B",
      lineHeight: 20,
    },

    bottomSpace: {
      height: 35,
    },

    // ===================================================
    // MODAL ZOOM
    // ===================================================

    modalContainer: {
      flex: 1,
      justifyContent:
        "center",
      alignItems:
        "center",
      backgroundColor:
        "#000000",
    },

    modalBackground: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor:
        "#000000",
    },

    zoomArea: {
      width: "100%",
      height: "82%",
      justifyContent:
        "center",
      alignItems:
        "center",
      overflow:
        "hidden",
    },

    fullImage: {
      width:
        SCREEN_WIDTH,
      height:
        SCREEN_WIDTH,
    },

    closeModal: {
      position:
        "absolute",
      top: 50,
      right: 20,
      width: 45,
      height: 45,
      borderRadius: 23,
      backgroundColor:
        "rgba(255,255,255,0.18)",
      justifyContent:
        "center",
      alignItems:
        "center",
      zIndex: 10,
    },

  });