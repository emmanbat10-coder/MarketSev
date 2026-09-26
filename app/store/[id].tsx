import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  followStore,
  unfollowStore,
} from "../../services/pushNotifications";

import React, {
  useEffect,
  useState,
} from "react";

import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Image,
  TouchableOpacity,
  Linking,
  Share,
  Alert,
} from "react-native";



import {
  useLocalSearchParams,
  router,
} from "expo-router";

import {
  supabase,
} from "../../services/supabase";

import {
  MapPin,
  MessageCircle,
  Phone,
  Heart,
  Share2,
  Package,
  Clock3,
  Store,
  ChevronRight,
} from "lucide-react-native";


// =======================================================
// FAVORIS
// =======================================================

const FAVORITES_KEY = "marketsev_favorites";

type FavoriteItem = {
  id: string;
  type: "product" | "store";
  nom: string;
  image?: string | null;
  prix?: number | null;
  prix_cdf?: number | null;
  monnaie?: string | null;
  store_id?: string | number | null;
  ville?: string | null;
  commune?: string | null;
  quartier?: string | null;
  avenue?: string | null;
  meuble?: string | null;
  numero_magasin?: string | null;
};


export default function PublicStore() {

  const { id } = useLocalSearchParams();

  const [loading, setLoading] =
    useState(true);

  const [store, setStore] =
    useState<any>(null);

  const [products, setProducts] =
    useState<any[]>([]);

  const [favorite, setFavorite] =
    useState(false);

  const [favoriteLoading, setFavoriteLoading] =
    useState(false);


  // =====================================================
  // CHARGEMENT
  // =====================================================

  useEffect(() => {

    loadStore();

  }, [id]);


  // =====================================================
  // VÉRIFIER SI LA BOUTIQUE EST DÉJÀ EN FAVORIS
  // =====================================================

  useEffect(() => {

    if (store?.id) {

      loadFavoriteStatus(
        String(store.id)
      );

    }

  }, [store?.id]);


  // =====================================================
  // CHARGER L'ÉTAT DU FAVORI
  // =====================================================

  async function loadFavoriteStatus(
    storeId: string
  ) {

    try {

      const storedFavorites =
        await AsyncStorage.getItem(
          FAVORITES_KEY
        );


      if (!storedFavorites) {

        setFavorite(false);

        return;

      }


      const favorites:
        FavoriteItem[] =
        JSON.parse(
          storedFavorites
        );


      const exists =
        favorites.some(
          (item) =>
            item.type === "store" &&
            String(item.id) ===
              String(storeId)
        );


      setFavorite(exists);

    }

    catch (error) {

      console.log(
        "Erreur chargement favori boutique:",
        error
      );

      setFavorite(false);

    }

  }


  // =====================================================
  // CHARGER LA BOUTIQUE
  // =====================================================

  async function loadStore() {

    try {

      setLoading(true);

      const {
        data: storeData,
        error: storeError,
      } = await supabase
        .from("stores")
        .select("*")
        .eq("id", id)
        .single();


      if (storeError) {

        console.log(
          "Erreur boutique:",
          storeError
        );

        setStore(null);

        return;
      }


      if (!storeData) {

        setStore(null);

        return;

      }


      setStore(storeData);


      // =================================================
      // PRODUITS
      // =================================================

      const {
        data: productsData,
        error: productsError,
      } = await supabase
        .from("products")
        .select("*")
        .eq("store_id", storeData.id)
        .eq("status", "active")
        .eq("disponible", true)
        .order(
          "created_at",
          {
            ascending: false,
          }
        );


      if (productsError) {

        console.log(
          "Erreur produits:",
          productsError
        );

      }


      setProducts(
        productsData || []
      );

    }

    catch (error) {

      console.log(
        "Erreur générale:",
        error
      );

      setStore(null);

    }

    finally {

      setLoading(false);

    }

  }


  // =====================================================
  // WHATSAPP
  // =====================================================

  function openWhatsApp() {

    if (!store?.whatsapp) {

      Alert.alert(
        "Information",
        "WhatsApp non disponible pour cette boutique."
      );

      return;
    }


    const phone =
      String(
        store.whatsapp
      ).replace(
        /\D/g,
        ""
      );


    if (!phone) {

      Alert.alert(
        "Information",
        "Numéro WhatsApp invalide."
      );

      return;
    }


    Linking.openURL(
      `https://wa.me/${phone}`
    );

  }


  // =====================================================
  // APPEL
  // =====================================================

  function callStore() {

    if (!store?.whatsapp) {

      Alert.alert(
        "Information",
        "Numéro de téléphone non disponible."
      );

      return;
    }


    Linking.openURL(
      `tel:${store.whatsapp}`
    );

  }


  // =====================================================
  // PARTAGER
  // =====================================================

  async function shareStore() {

    try {

      await Share.share({

        message:

          `🏪 ${store?.nom_boutique || "Boutique"}

📍 ${store?.ville || "RDC"}

Découvrez cette boutique sur MarketSev.`,

      });

    }

    catch (error) {

      console.log(
        "Erreur partage:",
        error
      );

    }

  }


  // =====================================================
  // FAVORIS
  // =====================================================

  async function toggleFavorite() {
  if (!store) {
    return;
  }

  try {
    const raw =
      await AsyncStorage.getItem(
        FAVORITES_KEY
      );

    const favorites =
      raw
        ? JSON.parse(raw)
        : [];

    const index =
      favorites.findIndex(
        (item: any) =>
          item.type ===
            "store" &&
          String(item.id) ===
            String(store.id)
      );

    /*
    ========================================================
    RETIRER DES FAVORIS
    ========================================================
    */

    if (index >= 0) {
      const nextFavorites =
        favorites.filter(
          (
            _item: any,
            itemIndex: number
          ) =>
            itemIndex !==
            index
        );

      await AsyncStorage.setItem(
        FAVORITES_KEY,
        JSON.stringify(
          nextFavorites
        )
      );

      setFavorite(false);

      /*
      Arrêter les notifications
      */

      await unfollowStore(
        store.id
      );

      Alert.alert(
        "Favoris",
        "Boutique retirée de vos favoris."
      );

      return;
    }

    /*
    ========================================================
    AJOUTER AUX FAVORIS
    ========================================================
    */

    const newFavorite = {
      id: String(
        store.id
      ),

      type: "store",

      nom:
        store.nom_boutique ||
        "Boutique",

      image:
        store.image ||
        null,

      ville:
        store.ville ||
        null,

      commune:
        store.commune ||
        null,

      quartier:
        store.quartier ||
        null,

      whatsapp:
        store.whatsapp ||
        null,
    };

    const nextFavorites =
      [
        newFavorite,
        ...favorites,
      ];

    await AsyncStorage.setItem(
      FAVORITES_KEY,
      JSON.stringify(
        nextFavorites
      )
    );

    setFavorite(true);

    /*
    ========================================================
    ACTIVER LES NOTIFICATIONS
    ========================================================
    */

    const notificationsEnabled =
      await followStore(
        store.id
      );

    if (
      notificationsEnabled
    ) {
      Alert.alert(
        "Boutique ajoutée ❤️",
        `${store.nom_boutique || "Cette boutique"} est maintenant dans vos favoris. Vous recevrez une notification lorsqu'un nouveau produit sera publié.`
      );
    } else {
      Alert.alert(
        "Boutique ajoutée ❤️",
        "La boutique est dans vos favoris. Les notifications n'ont pas été activées sur cet appareil."
      );
    }
  } catch (error) {
    console.log(
      "ERREUR FAVORIS :",
      error
    );

    Alert.alert(
      "Erreur",
      "Impossible de modifier les favoris pour le moment."
    );
  }
}


  // =====================================================
  // ADRESSE
  // =====================================================

  function buildAddress() {

    const parts = [

      store?.commune,

      store?.quartier,

      store?.avenue,

      store?.meuble,

      store?.numero_magasin,

    ]
      .filter(
        (item) =>
          item &&
          String(item).trim()
      )
      .map(
        (item) =>
          String(item).trim()
      );


    return parts.join(" • ");

  }


  // =====================================================
  // LOADING
  // =====================================================

  if (loading) {

    return (

      <View
        style={styles.loading}
      >

        <View
          style={styles.loadingIcon}
        >

          <Store
            size={32}
            color="#22C55E"
          />

        </View>


        <ActivityIndicator
          size="large"
          color="#22C55E"
        />


        <Text
          style={styles.loadingText}
        >
          Chargement de la boutique...
        </Text>

      </View>

    );

  }


  // =====================================================
  // BOUTIQUE INTROUVABLE
  // =====================================================

  if (!store) {

    return (

      <View
        style={styles.loading}
      >

        <View
          style={styles.notFoundIcon}
        >

          <Store
            size={40}
            color="#94A3B8"
          />

        </View>


        <Text
          style={styles.notFoundTitle}
        >
          Boutique introuvable
        </Text>


        <TouchableOpacity
          style={styles.backButton}
          onPress={() =>
            router.back()
          }
        >

          <Text
            style={styles.backButtonText}
          >
            Retour
          </Text>

        </TouchableOpacity>

      </View>

    );

  }


  // =====================================================
  // IMAGE
  // =====================================================

  const imageUrl =
    store.image
      ? `${store.image}${
          store.image.includes("?")
            ? "&"
            : "?"
        }v=${store.id}`
      : "";


  // =====================================================
  // ADRESSE
  // =====================================================

  const address =
    buildAddress();


  // =====================================================
  // INTERFACE
  // =====================================================

  return (

    <ScrollView

      style={styles.container}

      showsVerticalScrollIndicator={
        false
      }

    >

      {/* =================================================
          HEADER BOUTIQUE
      ================================================= */}

      <View
        style={styles.header}
      >

        {/* DÉCORATION */}

        <View
          style={styles.decorCircleOne}
        />

        <View
          style={styles.decorCircleTwo}
        />


        {/* RETOUR */}

        <TouchableOpacity

          style={styles.topBackButton}

          onPress={() =>
            router.back()
          }

          activeOpacity={0.8}

        >

          <Text
            style={styles.topBackText}
          >
            ‹
          </Text>

        </TouchableOpacity>


        {/* LOGO */}

        <View
          style={styles.logoContainer}
        >

          {imageUrl ? (

            <Image
              source={{
                uri: imageUrl,
              }}
              style={styles.logo}
            />

          ) : (

            <View
              style={styles.logoEmpty}
            >

              <Store
                size={46}
                color="#22C55E"
              />

            </View>

          )}

        </View>


        {/* NOM */}

        <Text
          style={styles.storeName}
          numberOfLines={2}
        >
          {store.nom_boutique ||
            "Boutique"}
        </Text>


        {/* STATUT */}

        <View
          style={styles.verified}
        >

          <View
            style={styles.verifiedDot}
          />

          <Text
            style={styles.verifiedText}
          >
            Boutique active
          </Text>

        </View>


        {/* VILLE */}

        <View
          style={styles.location}
        >

          <MapPin
            size={17}
            color="#64748B"
          />

          <Text
            style={styles.locationText}
          >
            {store.ville || "RDC"}
          </Text>

        </View>


        {/* ADRESSE */}

        {address ? (

          <View
            style={styles.addressBox}
          >

            <MapPin
              size={16}
              color="#22C55E"
            />

            <Text
              style={styles.address}
            >
              {address}
            </Text>

          </View>

        ) : null}


        {/* STATISTIQUES */}

        <View
          style={styles.stats}
        >

          <View
            style={styles.statBox}
          >

            <View
              style={styles.statIcon}
            >

              <Package
                size={17}
                color="#22C55E"
              />

            </View>

            <Text
              style={styles.statNumber}
            >
              {products.length}
            </Text>

            <Text
              style={styles.statLabel}
            >
              Produits
            </Text>

          </View>


          <View
            style={styles.statDivider}
          />


          <View
            style={styles.statBox}
          >

            <View
              style={[
                styles.statIcon,
                styles.favoriteStatIcon,
              ]}
            >

              <Heart
                size={17}
                color="#EF4444"
                fill={
                  favorite
                    ? "#EF4444"
                    : "transparent"
                }
              />

            </View>

            <Text
              style={styles.statNumber}
            >
              {favorite ? "1" : "0"}
            </Text>

            <Text
              style={styles.statLabel}
            >
              Favori
            </Text>

          </View>

        </View>

      </View>


      {/* =================================================
          ACTIONS
      ================================================= */}

      <View
        style={styles.actionsSection}
      >

        <View
          style={styles.actionRow}
        >

          {/* WHATSAPP */}

          <TouchableOpacity

            style={[
              styles.actionButton,
              styles.whatsapp,
            ]}

            onPress={
              openWhatsApp
            }

            activeOpacity={0.85}

          >

            <MessageCircle
              size={21}
              color="#FFFFFF"
            />

            <Text
              style={styles.actionText}
            >
              WhatsApp
            </Text>

          </TouchableOpacity>


          {/* APPELER */}

          <TouchableOpacity

            style={[
              styles.actionButton,
              styles.call,
            ]}

            onPress={
              callStore
            }

            activeOpacity={0.85}

          >

            <Phone
              size={21}
              color="#FFFFFF"
            />

            <Text
              style={styles.actionText}
            >
              Appeler
            </Text>

          </TouchableOpacity>

        </View>


        {/* PARTAGER */}

        <TouchableOpacity

          style={styles.shareButton}

          onPress={
            shareStore
          }

          activeOpacity={0.8}

        >

          <View
            style={styles.shareIcon}
          >

            <Share2
              size={19}
              color="#208AEF"
            />

          </View>

          <View
            style={styles.shareContent}
          >

            <Text
              style={styles.shareTitle}
            >
              Partager la boutique
            </Text>

            <Text
              style={styles.shareSubtitle}
            >
              Recommander cette boutique
            </Text>

          </View>

          <ChevronRight
            size={20}
            color="#94A3B8"
          />

        </TouchableOpacity>


        {/* FAVORIS */}

        <TouchableOpacity

          style={[
            styles.favoriteButton,
            favorite &&
              styles.favoriteButtonActive,
          ]}

          onPress={
            toggleFavorite
          }

          disabled={
            favoriteLoading
          }

          activeOpacity={0.8}

        >

          <View
            style={[
              styles.favoriteIcon,
              favorite &&
                styles.favoriteIconActive,
            ]}
          >

            {favoriteLoading ? (

              <ActivityIndicator
                size="small"
                color="#EF4444"
              />

            ) : (

              <Heart
                size={19}
                color={
                  favorite
                    ? "#EF4444"
                    : "#64748B"
                }
                fill={
                  favorite
                    ? "#EF4444"
                    : "transparent"
                }
              />

            )}

          </View>


          <Text
            style={[
              styles.favoriteText,
              favorite &&
                styles.favoriteTextActive,
            ]}
          >

            {favorite
              ? "Ajoutée aux favoris"
              : "Ajouter aux favoris"}

          </Text>


          <ChevronRight
            size={20}
            color="#94A3B8"
          />

        </TouchableOpacity>

      </View>


      {/* =================================================
          À PROPOS
      ================================================= */}

      <View
        style={styles.aboutCard}
      >

        <View
          style={styles.sectionHeader}
        >

          <View
            style={styles.sectionIcon}
          >

            <Store
              size={19}
              color="#22C55E"
            />

          </View>

          <Text
            style={styles.sectionTitle}
          >
            À propos de la boutique
          </Text>

        </View>


        <Text
          style={styles.aboutText}
        >

          {store.description
            ? store.description
            : "Cette boutique propose des produits de qualité sur MarketSev."}

        </Text>


        {/* HORAIRES */}

        <View
          style={styles.hoursBox}
        >

          <View
            style={styles.hoursIcon}
          >

            <Clock3
              size={19}
              color="#22C55E"
            />

          </View>


          <View
            style={styles.hoursContent}
          >

            <Text
              style={styles.hoursTitle}
            >
              Horaires d'ouverture
            </Text>

            <Text
              style={styles.hoursText}
            >

              {store.horaires
                ? store.horaires
                : "Horaires non renseignés"}

            </Text>

          </View>

        </View>

      </View>


      {/* =================================================
          ADRESSE DÉTAILLÉE
      ================================================= */}

      {address ? (

        <View
          style={styles.addressCard}
        >

          <View
            style={styles.sectionHeader}
          >

            <View
              style={[
                styles.sectionIcon,
                styles.addressSectionIcon,
              ]}
            >

              <MapPin
                size={19}
                color="#208AEF"
              />

            </View>

            <Text
              style={styles.sectionTitle}
            >
              Adresse de la boutique
            </Text>

          </View>


          <View
            style={styles.addressDetails}
          >

            {store.ville ? (

              <View
                style={styles.addressLine}
              >

                <Text
                  style={styles.addressLabel}
                >
                  Ville
                </Text>

                <Text
                  style={styles.addressValue}
                >
                  {store.ville}
                </Text>

              </View>

            ) : null}


            {store.commune ? (

              <View
                style={styles.addressLine}
              >

                <Text
                  style={styles.addressLabel}
                >
                  Commune
                </Text>

                <Text
                  style={styles.addressValue}
                >
                  {store.commune}
                </Text>

              </View>

            ) : null}


            {store.quartier ? (

              <View
                style={styles.addressLine}
              >

                <Text
                  style={styles.addressLabel}
                >
                  Quartier
                </Text>

                <Text
                  style={styles.addressValue}
                >
                  {store.quartier}
                </Text>

              </View>

            ) : null}


            {store.avenue ? (

              <View
                style={styles.addressLine}
              >

                <Text
                  style={styles.addressLabel}
                >
                  Avenue
                </Text>

                <Text
                  style={styles.addressValue}
                >
                  {store.avenue}
                </Text>

              </View>

            ) : null}


            {store.meuble ? (

              <View
                style={styles.addressLine}
              >

                <Text
                  style={styles.addressLabel}
                >
                  Immeuble
                </Text>

                <Text
                  style={styles.addressValue}
                >
                  {store.meuble}
                </Text>

              </View>

            ) : null}


            {store.numero_magasin ? (

              <View
                style={[
                  styles.addressLine,
                  styles.lastAddressLine,
                ]}
              >

                <Text
                  style={styles.addressLabel}
                >
                  N° magasin
                </Text>

                <Text
                  style={styles.addressValue}
                >
                  {store.numero_magasin}
                </Text>

              </View>

            ) : null}

          </View>

        </View>

      ) : null}


      {/* =================================================
          PRODUITS
      ================================================= */}

      <View
        style={styles.productsSection}
      >

        <View
          style={styles.productsHeader}
        >

          <View>

            <Text
              style={styles.productsTitle}
            >
              Produits de la boutique
            </Text>

            <Text
              style={styles.productsSubtitle}
            >
              Découvrez les produits disponibles
            </Text>

          </View>


          <View
            style={styles.productCountBadge}
          >

            <Package
              size={15}
              color="#22C55E"
            />

            <Text
              style={styles.productCountText}
            >
              {products.length}
            </Text>

          </View>

        </View>


        {/* GRILLE */}

        <View
          style={styles.productGrid}
        >

          {products.length > 0 ? (

            products.map(
              (product) => (

                <TouchableOpacity

                  key={product.id}

                  style={styles.productCard}

                  onPress={() => {

                    router.push(
                      `/product/${product.id}`
                    );

                  }}

                  activeOpacity={0.85}

                >

                  {/* IMAGE */}

                  <View
                    style={styles.productImageContainer}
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
                          styles.productEmpty
                        }
                      >

                        <Package
                          size={36}
                          color="#22C55E"
                        />

                      </View>

                    )}


                    {/* DISPONIBLE */}

                    <View
                      style={
                        styles.availableBadge
                      }
                    >

                      <View
                        style={
                          styles.availableDot
                        }
                      />

                      <Text
                        style={
                          styles.availableText
                        }
                      >
                        Disponible
                      </Text>

                    </View>

                  </View>


                  {/* NOM */}

                  <Text

                    style={
                      styles.productName
                    }

                    numberOfLines={2}

                  >
                    {product.nom ||
                      "Produit"}
                  </Text>


                  {/* PRIX */}

                  <Text
                    style={
                      styles.productPrice
                    }
                  >

                    {product.prix}

                    {" "}

                    {product.currency ||
                      "USD"}

                  </Text>


                  {/* VOIR */}

                  <View
                    style={
                      styles.productFooter
                    }
                  >

                    <Text
                      style={
                        styles.productView
                      }
                    >
                      Voir le produit
                    </Text>

                    <ChevronRight
                      size={15}
                      color="#22C55E"
                    />

                  </View>

                </TouchableOpacity>

              )
            )

          ) : (

            <View
              style={styles.emptyProducts}
            >

              <View
                style={styles.emptyProductsIcon}
              >

                <Package
                  size={38}
                  color="#94A3B8"
                />

              </View>


              <Text
                style={styles.emptyTitle}
              >
                Aucun produit disponible
              </Text>


              <Text
                style={styles.emptyText}
              >
                Cette boutique n'a pas encore ajouté
                de produits disponibles.
              </Text>

            </View>

          )}

        </View>

      </View>


      {/* =================================================
          FOOTER
      ================================================= */}

      <View
        style={styles.footer}
      >

        <View
          style={styles.footerIcon}
        >

          <Store
            size={18}
            color="#22C55E"
          />

        </View>

        <Text
          style={styles.footerText}
        >
          Boutique présente sur MarketSev
        </Text>

      </View>


    </ScrollView>

  );

}


// =======================================================
// STYLES
// =======================================================

const styles =
  StyleSheet.create({

    // ===================================================
    // LOADING
    // ===================================================

    loading: {

      flex: 1,

      justifyContent:
        "center",

      alignItems:
        "center",

      backgroundColor:
        "#F8FAFC",

      padding:
        20,

    },


    loadingIcon: {

      width: 68,

      height: 68,

      borderRadius: 22,

      backgroundColor:
        "#DCFCE7",

      justifyContent:
        "center",

      alignItems:
        "center",

      marginBottom:
        16,

    },


    loadingText: {

      marginTop:
        12,

      color:
        "#64748B",

      fontSize:
        14,

      fontWeight:
        "500",

    },


    notFoundIcon: {

      width: 80,

      height: 80,

      borderRadius: 25,

      backgroundColor:
        "#F1F5F9",

      justifyContent:
        "center",

      alignItems:
        "center",

    },


    notFoundTitle: {

      marginTop:
        15,

      fontSize:
        19,

      fontWeight:
        "800",

      color:
        "#0F172A",

    },


    backButton: {

      marginTop:
        18,

      backgroundColor:
        "#22C55E",

      paddingHorizontal:
        24,

      paddingVertical:
        12,

      borderRadius:
        14,

    },


    backButtonText: {

      color:
        "#FFFFFF",

      fontWeight:
        "800",

    },


    // ===================================================
    // CONTAINER
    // ===================================================

    container: {

      flex: 1,

      backgroundColor:
        "#F8FAFC",

    },


    // ===================================================
    // HEADER
    // ===================================================

    header: {

      backgroundColor:
        "#FFFFFF",

      alignItems:
        "center",

      paddingTop:
        55,

      paddingBottom:
        24,

      paddingHorizontal:
        20,

      borderBottomLeftRadius:
        32,

      borderBottomRightRadius:
        32,

      overflow:
        "hidden",

      position:
        "relative",

    },


    decorCircleOne: {

      position:
        "absolute",

      width:
        180,

      height:
        180,

      borderRadius:
        90,

      backgroundColor:
        "#DCFCE7",

      top:
        -105,

      right:
        -60,

    },


    decorCircleTwo: {

      position:
        "absolute",

      width:
        120,

      height:
        120,

      borderRadius:
        60,

      backgroundColor:
        "#EFF6FF",

      top:
        35,

      left:
        -70,

    },


    topBackButton: {

      position:
        "absolute",

      top:
        48,

      left:
        18,

      width:
        42,

      height:
        42,

      borderRadius:
        14,

      backgroundColor:
        "rgba(255,255,255,0.9)",

      justifyContent:
        "center",

      alignItems:
        "center",

      zIndex:
        10,

      elevation:
        2,

    },


    topBackText: {

      fontSize:
        34,

      lineHeight:
        34,

      color:
        "#0F172A",

      marginTop:
        -3,

    },


    // ===================================================
    // LOGO
    // ===================================================

    logoContainer: {

      width:
        126,

      height:
        126,

      borderRadius:
        63,

      backgroundColor:
        "#FFFFFF",

      padding:
        5,

      borderWidth:
        2,

      borderColor:
        "#DCFCE7",

      elevation:
        5,

      shadowColor:
        "#000000",

      shadowOffset: {
        width:
          0,
        height:
          3,
      },

      shadowOpacity:
        0.08,

      shadowRadius:
        8,

    },


    logo: {

      width:
        "100%",

      height:
        "100%",

      borderRadius:
        63,

    },


    logoEmpty: {

      flex: 1,

      borderRadius:
        60,

      backgroundColor:
        "#DCFCE7",

      justifyContent:
        "center",

      alignItems:
        "center",

    },


    // ===================================================
    // NOM
    // ===================================================

    storeName: {

      fontSize:
        25,

      fontWeight:
        "900",

      color:
        "#0F172A",

      marginTop:
        14,

      textAlign:
        "center",

      maxWidth:
        "90%",

    },


    // ===================================================
    // STATUT
    // ===================================================

    verified: {

      flexDirection:
        "row",

      alignItems:
        "center",

      backgroundColor:
        "#DCFCE7",

      paddingHorizontal:
        13,

      paddingVertical:
        7,

      borderRadius:
        20,

      marginTop:
        9,

    },


    verifiedDot: {

      width:
        7,

      height:
        7,

      borderRadius:
        4,

      backgroundColor:
        "#22C55E",

      marginRight:
        6,

    },


    verifiedText: {

      color:
        "#16A34A",

      fontWeight:
        "800",

      fontSize:
        12,

    },


    // ===================================================
    // LOCALISATION
    // ===================================================

    location: {

      flexDirection:
        "row",

      alignItems:
        "center",

      marginTop:
        13,

    },


    locationText: {

      marginLeft:
        5,

      color:
        "#475569",

      fontSize:
        14,

      fontWeight:
        "600",

    },


    addressBox: {

      flexDirection:
        "row",

      alignItems:
        "center",

      marginTop:
        8,

      paddingHorizontal:
        12,

      paddingVertical:
        8,

      backgroundColor:
        "#F8FAFC",

      borderRadius:
        12,

      maxWidth:
        "94%",

    },


    address: {

      marginLeft:
        6,

      color:
        "#64748B",

      fontSize:
        11,

      lineHeight:
        16,

      textAlign:
        "center",

      flexShrink:
        1,

    },


    // ===================================================
    // STATS
    // ===================================================

    stats: {

      flexDirection:
        "row",

      alignItems:
        "center",

      marginTop:
        20,

      backgroundColor:
        "#F8FAFC",

      borderRadius:
        18,

      paddingHorizontal:
        22,

      paddingVertical:
        12,

    },


    statBox: {

      alignItems:
        "center",

      minWidth:
        90,

    },


    statIcon: {

      width:
        30,

      height:
        30,

      borderRadius:
        10,

      backgroundColor:
        "#DCFCE7",

      justifyContent:
        "center",

      alignItems:
        "center",

      marginBottom:
        4,

    },


    favoriteStatIcon: {

      backgroundColor:
        "#FEF2F2",

    },


    statNumber: {

      fontSize:
        18,

      fontWeight:
        "900",

      color:
        "#0F172A",

    },


    statLabel: {

      color:
        "#64748B",

      fontSize:
        11,

      fontWeight:
        "600",

      marginTop:
        1,

    },


    statDivider: {

      width:
        1,

      height:
        45,

      backgroundColor:
        "#E2E8F0",

      marginHorizontal:
        12,

    },


    // ===================================================
    // ACTIONS
    // ===================================================

    actionsSection: {

      padding:
        18,

    },


    actionRow: {

      flexDirection:
        "row",

      gap:
        10,

    },


    actionButton: {

      flex:
        1,

      height:
        55,

      borderRadius:
        17,

      justifyContent:
        "center",

      alignItems:
        "center",

      flexDirection:
        "row",

      elevation:
        2,

    },


    whatsapp: {

      backgroundColor:
        "#25D366",

    },


    call: {

      backgroundColor:
        "#208AEF",

    },


    actionText: {

      color:
        "#FFFFFF",

      fontWeight:
        "800",

      marginLeft:
        8,

      fontSize:
        14,

    },


    shareButton: {

      marginTop:
        11,

      minHeight:
        62,

      borderRadius:
        17,

      backgroundColor:
        "#FFFFFF",

      flexDirection:
        "row",

      alignItems:
        "center",

      paddingHorizontal:
        13,

      borderWidth:
        1,

      borderColor:
        "#E2E8F0",

    },


    shareIcon: {

      width:
        40,

      height:
        40,

      borderRadius:
        13,

      backgroundColor:
        "#EFF6FF",

      justifyContent:
        "center",

      alignItems:
        "center",

    },


    shareContent: {

      flex:
        1,

      marginLeft:
        11,

    },


    shareTitle: {

      color:
        "#0F172A",

      fontSize:
        14,

      fontWeight:
        "800",

    },


    shareSubtitle: {

      marginTop:
        2,

      color:
        "#94A3B8",

      fontSize:
        11,

    },


    favoriteButton: {

      marginTop:
        9,

      minHeight:
        55,

      borderRadius:
        17,

      backgroundColor:
        "#FFFFFF",

      flexDirection:
        "row",

      alignItems:
        "center",

      paddingHorizontal:
        13,

      borderWidth:
        1,

      borderColor:
        "#E2E8F0",

    },


    favoriteButtonActive: {

      backgroundColor:
        "#FFF7F7",

      borderColor:
        "#FECACA",

    },


    favoriteIcon: {

      width:
        40,

      height:
        40,

      borderRadius:
        13,

      backgroundColor:
        "#F1F5F9",

      justifyContent:
        "center",

      alignItems:
        "center",

    },


    favoriteIconActive: {

      backgroundColor:
        "#FEE2E2",

    },


    favoriteText: {

      flex:
        1,

      marginLeft:
        11,

      color:
        "#475569",

      fontWeight:
        "700",

      fontSize:
        13,

    },


    favoriteTextActive: {

      color:
        "#EF4444",

    },


    // ===================================================
    // À PROPOS
    // ===================================================

    aboutCard: {

      marginHorizontal:
        18,

      marginBottom:
        15,

      backgroundColor:
        "#FFFFFF",

      borderRadius:
        22,

      padding:
        18,

      borderWidth:
        1,

      borderColor:
        "#E2E8F0",

    },


    sectionHeader: {

      flexDirection:
        "row",

      alignItems:
        "center",

      marginBottom:
        12,

    },


    sectionIcon: {

      width:
        40,

      height:
        40,

      borderRadius:
        13,

      backgroundColor:
        "#DCFCE7",

      justifyContent:
        "center",

      alignItems:
        "center",

    },


    addressSectionIcon: {

      backgroundColor:
        "#EFF6FF",

    },


    sectionTitle: {

      flex:
        1,

      marginLeft:
        10,

      fontSize:
        17,

      fontWeight:
        "900",

      color:
        "#0F172A",

    },


    aboutText: {

      color:
        "#64748B",

      fontSize:
        14,

      lineHeight:
        22,

    },


    // ===================================================
    // HORAIRES
    // ===================================================

    hoursBox: {

      marginTop:
        16,

      padding:
        13,

      borderRadius:
        15,

      backgroundColor:
        "#F8FAFC",

      flexDirection:
        "row",

      alignItems:
        "center",

    },


    hoursIcon: {

      width:
        38,

      height:
        38,

      borderRadius:
        12,

      backgroundColor:
        "#DCFCE7",

      justifyContent:
        "center",

      alignItems:
        "center",

    },


    hoursContent: {

      flex:
        1,

      marginLeft:
        10,

    },


    hoursTitle: {

      color:
        "#0F172A",

      fontWeight:
        "800",

      fontSize:
        13,

    },


    hoursText: {

      marginTop:
        3,

      color:
        "#64748B",

      fontSize:
        12,

      lineHeight:
        18,

    },


    // ===================================================
    // ADRESSE DÉTAILLÉE
    // ===================================================

    addressCard: {

      marginHorizontal:
        18,

      marginBottom:
        18,

      backgroundColor:
        "#FFFFFF",

      borderRadius:
        22,

      padding:
        18,

      borderWidth:
        1,

      borderColor:
        "#E2E8F0",

    },


    addressDetails: {

      backgroundColor:
        "#F8FAFC",

      borderRadius:
        15,

      paddingHorizontal:
        13,

    },


    addressLine: {

      minHeight:
        44,

      flexDirection:
        "row",

      alignItems:
        "center",

      justifyContent:
        "space-between",

      borderBottomWidth:
        1,

      borderBottomColor:
        "#E2E8F0",

    },


    lastAddressLine: {

      borderBottomWidth:
        0,

    },


    addressLabel: {

      color:
        "#94A3B8",

      fontSize:
        12,

      fontWeight:
        "600",

    },


    addressValue: {

      color:
        "#334155",

      fontSize:
        13,

      fontWeight:
        "700",

      textAlign:
        "right",

      flexShrink:
        1,

      marginLeft:
        15,

    },


    // ===================================================
    // PRODUITS
    // ===================================================

    productsSection: {

      paddingHorizontal:
        18,

      paddingBottom:
        25,

    },


    productsHeader: {

      flexDirection:
        "row",

      alignItems:
        "center",

      justifyContent:
        "space-between",

      marginBottom:
        15,

    },


    productsTitle: {

      fontSize:
        20,

      fontWeight:
        "900",

      color:
        "#0F172A",

    },


    productsSubtitle: {

      marginTop:
        3,

      color:
        "#94A3B8",

      fontSize:
        11,

    },


    productCountBadge: {

      minWidth:
        38,

      height:
        34,

      paddingHorizontal:
        9,

      borderRadius:
        12,

      backgroundColor:
        "#DCFCE7",

      flexDirection:
        "row",

      alignItems:
        "center",

      justifyContent:
        "center",

    },


    productCountText: {

      marginLeft:
        4,

      color:
        "#16A34A",

      fontWeight:
        "900",

      fontSize:
        12,

    },


    productGrid: {

      flexDirection:
        "row",

      flexWrap:
        "wrap",

      justifyContent:
        "space-between",

    },


    productCard: {

      width:
        "48.2%",

      backgroundColor:
        "#FFFFFF",

      borderRadius:
        19,

      padding:
        9,

      marginBottom:
        13,

      borderWidth:
        1,

      borderColor:
        "#E2E8F0",

      elevation:
        2,

      shadowColor:
        "#000000",

      shadowOffset: {
        width:
          0,
        height:
          2,
      },

      shadowOpacity:
        0.04,

      shadowRadius:
        6,

    },


    productImageContainer: {

      width:
        "100%",

      height:
        135,

      borderRadius:
        14,

      overflow:
        "hidden",

      position:
        "relative",

      backgroundColor:
        "#DCFCE7",

    },


    productImage: {

      width:
        "100%",

      height:
        "100%",

    },


    productEmpty: {

      flex:
        1,

      justifyContent:
        "center",

      alignItems:
        "center",

      backgroundColor:
        "#DCFCE7",

    },


    availableBadge: {

      position:
        "absolute",

      left:
        7,

      bottom:
        7,

      backgroundColor:
        "rgba(255,255,255,0.94)",

      paddingHorizontal:
        7,

      paddingVertical:
        4,

      borderRadius:
        8,

      flexDirection:
        "row",

      alignItems:
        "center",

    },


    availableDot: {

      width:
        6,

      height:
        6,

      borderRadius:
        3,

      backgroundColor:
        "#22C55E",

      marginRight:
        4,

    },


    availableText: {

      color:
        "#16A34A",

      fontSize:
        9,

      fontWeight:
        "800",

    },


    productName: {

      fontSize:
        13,

      fontWeight:
        "800",

      color:
        "#0F172A",

      marginTop:
        9,

      lineHeight:
        18,

      minHeight:
        36,

    },


    productPrice: {

      color:
        "#22C55E",

      fontSize:
        15,

      fontWeight:
        "900",

      marginTop:
        5,

    },


    productFooter: {

      marginTop:
        7,

      paddingTop:
        7,

      borderTopWidth:
        1,

      borderTopColor:
        "#F1F5F9",

      flexDirection:
        "row",

      alignItems:
        "center",

    },


    productView: {

      flex:
        1,

      color:
        "#64748B",

      fontSize:
        10,

      fontWeight:
        "700",

    },


    // ===================================================
    // PRODUITS VIDES
    // ===================================================

    emptyProducts: {

      width:
        "100%",

      alignItems:
        "center",

      justifyContent:
        "center",

      backgroundColor:
        "#FFFFFF",

      borderRadius:
        20,

      padding:
        28,

      borderWidth:
        1,

      borderColor:
        "#E2E8F0",

    },


    emptyProductsIcon: {

      width:
        70,

      height:
        70,

      borderRadius:
        23,

      backgroundColor:
        "#F1F5F9",

      justifyContent:
        "center",

      alignItems:
        "center",

    },


    emptyTitle: {

      marginTop:
        13,

      fontSize:
        16,

      fontWeight:
        "800",

      color:
        "#334155",

      textAlign:
        "center",

    },


    emptyText: {

      marginTop:
        7,

      color:
        "#94A3B8",

      fontSize:
        12,

      lineHeight:
        18,

      textAlign:
        "center",

    },


    // ===================================================
    // FOOTER
    // ===================================================

    footer: {

      marginHorizontal:
        18,

      marginBottom:
        35,

      padding:
        15,

      borderRadius:
        16,

      backgroundColor:
        "#F0FDF4",

      flexDirection:
        "row",

      alignItems:
        "center",

      justifyContent:
        "center",

    },


    footerIcon: {

      width:
        30,

      height:
        30,

      borderRadius:
        10,

      backgroundColor:
        "#DCFCE7",

      justifyContent:
        "center",

      alignItems:
        "center",

    },


    footerText: {

      marginLeft:
        8,

      color:
        "#16A34A",

      fontSize:
        11,

      fontWeight:
        "700",

    },

  });