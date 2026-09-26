
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useRef,
} from "react";

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  Image,
  Linking,
  ActivityIndicator,
  Animated,
  Easing,
} from "react-native";

import {
  Bell,
  Search,
  Store,
  Sparkles,
  Package,
  Smartphone,
  Laptop,
  Shirt,
  Home as HomeIcon,
  Apple,
  Car,
  Footprints,
  ShoppingBag,
  Headphones,
  Refrigerator,
  Dumbbell,
  Baby,
  Watch,
  BookOpen,
  Wrench,
  Sofa,
  WifiOff,
  AlertTriangle,
  LayoutGrid,
  TrendingUp,
} from "lucide-react-native";

import {
  router,
  useFocusEffect,
} from "expo-router";

import { supabase } from "../../services/supabase";

import ProductCard from "../../components/ProductCard";

import NetInfo, {
  NetInfoState,
} from "@react-native-community/netinfo";


/*
============================================================
HOME MARKETSEV
============================================================

Fonctionnalités :

- Produits populaires
- Produits récents
- Boutiques populaires
- Boutiques actives uniquement
- Boutiques sans produit exclues
- Classement des boutiques selon le nombre de produits
- Notifications
- Badge notifications synchronisé avec les notifications
- Notifications personnelles
- Notifications globales envoyées par l'administration
- Marquage des notifications comme lues
- Recherche
- Catégories
- Footer MarketSev
- Contact Email
- Groupe WhatsApp
- Interface responsive
- Détection de connexion Internet
============================================================
*/


export default function Home() {

  /*
  ==========================================================
  PRODUITS
  ==========================================================
  */

  const [
    popularProducts,
    setPopularProducts,
  ] = useState<any[]>([]);

  const [
    recentProducts,
    setRecentProducts,
  ] = useState<any[]>([]);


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
  CHARGEMENT
  ==========================================================
  */

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    refreshing,
    setRefreshing,
  ] = useState(false);


  /*
  ==========================================================
  NOTIFICATIONS
  ==========================================================
  */

  const [
    unreadNotifications,
    setUnreadNotifications,
  ] = useState(0);

  /*
  ==========================================================
  ANIMATION DE LA CLOCHE
  ==========================================================
  */

  const bellRotation = useRef(
    new Animated.Value(0)
  ).current;

  useEffect(() => {
    if (unreadNotifications > 0) {
      bellRotation.setValue(0);

      const animation = Animated.loop(
        Animated.sequence([
          Animated.timing(bellRotation, {
            toValue: 1,
            duration: 90,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),

          Animated.timing(bellRotation, {
            toValue: -1,
            duration: 180,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),

          Animated.timing(bellRotation, {
            toValue: 1,
            duration: 180,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),

          Animated.timing(bellRotation, {
            toValue: -0.5,
            duration: 130,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),

          Animated.timing(bellRotation, {
            toValue: 0,
            duration: 120,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),

          Animated.delay(1800),
        ])
      );

      animation.start();

      return () => {
        animation.stop();
        bellRotation.stopAnimation();
        bellRotation.setValue(0);
      };
    }

    bellRotation.stopAnimation();
    bellRotation.setValue(0);
  }, [unreadNotifications, bellRotation]);


  /*
  ==========================================================
  CONNEXION INTERNET
  ==========================================================
  */

  const [
    isConnected,
    setIsConnected,
  ] = useState(true);

  const [
    isInternetReachable,
    setIsInternetReachable,
  ] = useState<boolean | null>(true);

  const [
    connectionType,
    setConnectionType,
  ] = useState<string>("unknown");

  const [
    showConnectionAlert,
    setShowConnectionAlert,
  ] = useState(false);


  /*
  ==========================================================
  SURVEILLANCE DE LA CONNEXION
  ==========================================================
  */

  useEffect(() => {

    let mounted = true;

    NetInfo.fetch().then(
      (state) => {

        if (!mounted) {
          return;
        }

        updateConnectionStatus(
          state
        );

      }
    );


    const unsubscribe =
      NetInfo.addEventListener(
        (state) => {

          if (!mounted) {
            return;
          }

          updateConnectionStatus(
            state
          );

        }
      );


    return () => {

      mounted = false;

      unsubscribe();

    };

  }, []);


  /*
  ==========================================================
  MISE À JOUR DE LA CONNEXION
  ==========================================================
  */

  function updateConnectionStatus(
    state: NetInfoState
  ) {

    const connected =
      state.isConnected === true;

    const reachable =
      state.isInternetReachable;


    setIsConnected(
      connected
    );

    setIsInternetReachable(
      reachable
    );

    setConnectionType(
      state.type || "unknown"
    );


    if (!connected) {

      setShowConnectionAlert(
        true
      );

      return;

    }


    if (
      reachable === false
    ) {

      setShowConnectionAlert(
        true
      );

      return;

    }


    if (
      connected &&
      (
        reachable === true ||
        reachable === null
      )
    ) {

      setShowConnectionAlert(
        false
      );

    }

  }


  /*
  ==========================================================
  CHARGEMENT INITIAL
  ==========================================================
  */

  useEffect(() => {

    loadHomeData(true);

  }, []);


  /*
  ==========================================================
  RETOUR SUR HOME
  ==========================================================
  */

  useFocusEffect(
    useCallback(() => {

      let isActive = true;

      async function refreshNotifications() {

        if (!isActive) {
          return;
        }

        await loadUnreadNotifications();

      }

      refreshNotifications();

      return () => {

        isActive = false;

      };

    }, [])
  );


  /*
  ==========================================================
  NOTIFICATIONS NON LUES / BADGE
  ==========================================================

  IMPORTANT :

  Le badge prend maintenant en compte :

  1. Les notifications personnelles :
     user_id = utilisateur connecté
     is_read = false

  2. Les notifications globales :
     user_id = null

  Pour les notifications globales, on vérifie
  notification_reads afin de ne pas compter celles
  que l'utilisateur a déjà lues.
  ==========================================================
  */

  async function loadUnreadNotifications() {

    try {

      /*
      ------------------------------------------------------
      RÉCUPÉRER LA SESSION
      ------------------------------------------------------
      */

      const {
        data: {
          session,
        },
      } =
        await supabase.auth.getSession();


      /*
      ------------------------------------------------------
      SI PAS DE SESSION
      ------------------------------------------------------
      */

      if (!session) {

        setUnreadNotifications(0);

        return;

      }


      const userId =
        session.user.id;

      const {
        data: debugNotifications,
        error: debugNotificationsError,
      } = await supabase
        .from("notifications")
        .select("id, user_id, title, type, is_read, created_at")
        .eq("user_id", userId)
        .order("created_at", {
          ascending: false,
        });

      console.log(
        "🔎 NOTIFICATIONS DU SUPER ADMIN :",
        debugNotifications
      );

      console.log(
        "🔎 ERREUR NOTIFICATIONS :",
        debugNotificationsError
      );


      console.log(
        "========================================"
      );

      console.log(
        "🔔 CALCUL BADGE NOTIFICATIONS"
      );

      console.log(
        "Utilisateur :",
        userId
      );


      /*
      ======================================================
      1. NOTIFICATIONS PERSONNELLES NON LUES
      ======================================================
      */

      const {
        data: personalNotifications,
        error: personalError,
      } =
        await supabase

          .from("notifications")

          .select("id")

          .eq(
            "user_id",
            userId
          )

          .eq(
            "is_read",
            false
          );


      if (personalError) {

        console.log(
          "❌ Erreur notifications personnelles :",
          personalError
        );

      }


      const personalCount =
        personalNotifications?.length || 0;


      /*
      ======================================================
      2. NOTIFICATIONS GLOBALES
      ======================================================
      */

      const {
        data: globalNotifications,
        error: globalError,
      } =
        await supabase

          .from("notifications")

          .select("id")

          .is(
            "user_id",
            null
          );


      if (globalError) {

        console.log(
          "❌ Erreur notifications globales :",
          globalError
        );

      }


      let globalUnreadCount = 0;


      /*
      ======================================================
      3. VÉRIFIER LES NOTIFICATIONS GLOBALES DÉJÀ LUES
      ======================================================
      */

      if (
        globalNotifications &&
        globalNotifications.length > 0
      ) {

        const globalNotificationIds =
          globalNotifications.map(
            (notification: any) =>
              notification.id
          );


        const {
          data: readNotifications,
          error: readError,
        } =
          await supabase

            .from("notification_reads")

            .select(
              "notification_id"
            )

            .eq(
              "user_id",
              userId
            )

            .in(
              "notification_id",
              globalNotificationIds
            );


        if (readError) {

          console.log(
            "❌ Erreur notification_reads :",
            readError
          );

          globalUnreadCount =
            globalNotifications.length;

        } else {

          const readIds =
            new Set(
              (readNotifications || []).map(
                (item: any) =>
                  String(
                    item.notification_id
                  )
              )
            );


          globalUnreadCount =
            globalNotifications.filter(
              (notification: any) =>
                !readIds.has(
                  String(
                    notification.id
                  )
                )
            ).length;

        }

      }


      /*
      ======================================================
      4. BADGE FINAL
      ======================================================
      */

      const totalUnread =
        personalCount +
        globalUnreadCount;


      setUnreadNotifications(
        totalUnread
      );


      console.log(
        "📩 Notifications personnelles non lues :",
        personalCount
      );

      console.log(
        "📢 Notifications globales non lues :",
        globalUnreadCount
      );

      console.log(
        "🔴 TOTAL BADGE :",
        totalUnread
      );

      console.log(
        "========================================"
      );


    } catch (error) {

      console.log(
        "❌ Erreur badge notifications :",
        error
      );

      setUnreadNotifications(0);

    }

  }


  /*
  ==========================================================
  MARQUER TOUTES LES NOTIFICATIONS COMME LUES
  ==========================================================
  */

  async function markAllNotificationsAsRead() {

    try {

      const {
        data: {
          session,
        },
      } =
        await supabase.auth.getSession();


      if (!session) {

        setUnreadNotifications(0);

        return;

      }


      const userId =
        session.user.id;


      /*
      ======================================================
      1. MARQUER LES NOTIFICATIONS PERSONNELLES COMME LUES
      ======================================================
      */

      const {
        error: personalUpdateError,
      } =
        await supabase

          .from("notifications")

          .update({
            is_read: true,
          })

          .eq(
            "user_id",
            userId
          )

          .eq(
            "is_read",
            false
          );


      if (personalUpdateError) {

        console.log(
          "❌ Erreur marquage notifications personnelles :",
          personalUpdateError
        );

      } else {

        console.log(
          "✅ Notifications personnelles marquées comme lues"
        );

      }


      /*
      ======================================================
      2. RÉCUPÉRER LES NOTIFICATIONS GLOBALES
      ======================================================
      */

      const {
        data: globalNotifications,
        error: globalError,
      } =
        await supabase

          .from("notifications")

          .select("id")

          .is(
            "user_id",
            null
          );


      if (globalError) {

        console.log(
          "❌ Erreur récupération notifications globales :",
          globalError
        );

      } else if (
        globalNotifications &&
        globalNotifications.length > 0
      ) {

        /*
        ====================================================
        3. CRÉER LES LECTURES DANS notification_reads
        ====================================================
        */

        const readRows =
          globalNotifications.map(
            (notification: any) => ({

              user_id:
                userId,

              notification_id:
                notification.id,

            })
          );


        const {
          error: readError,
        } =
          await supabase

            .from("notification_reads")

            .upsert(
              readRows,
              {
                onConflict:
                  "user_id,notification_id",
              }
            );


        if (readError) {

          console.log(
            "❌ Erreur marquage notifications globales :",
            readError
          );

        } else {

          console.log(
            "✅ Notifications globales marquées comme lues"
          );

        }

      }


      /*
      ======================================================
      4. EFFACER IMMÉDIATEMENT LE BADGE
      ======================================================
      */

      setUnreadNotifications(0);


      console.log(
        "🔔 Badge remis à zéro"
      );


    } catch (error) {

      console.log(
        "❌ Erreur markAllNotificationsAsRead :",
        error
      );

      setUnreadNotifications(0);

    }

  }


  /*
  ==========================================================
  CHARGEMENT HOME
  ==========================================================
  */

  async function loadHomeData(
    showFullLoading = true
  ) {

    try {

      if (showFullLoading) {

        setLoading(true);

      }


      const networkState =
        await NetInfo.fetch();


      updateConnectionStatus(
        networkState
      );


      if (
        networkState.isConnected === false ||
        networkState.isInternetReachable === false
      ) {

        setPopularProducts([]);
        setRecentProducts([]);
        setStores([]);

        return;

      }


      /*
      ------------------------------------------------------
      CHARGER LE BADGE
      ------------------------------------------------------
      */

      await loadUnreadNotifications();


      /*
      ========================================================
      1. BOUTIQUES ACTIVES
      ========================================================
      */

      const {
        data: activeStores,
        error: activeStoresError,
      } = await supabase.rpc(
        "get_active_store_ids"
      );


      console.log(
        "Boutiques actives :",
        activeStores
      );


      if (activeStoresError) {

        console.log(
          "Erreur boutiques actives :",
          activeStoresError
        );

        setPopularProducts([]);
        setRecentProducts([]);
        setStores([]);

        return;

      }


      /*
      ========================================================
      2. IDS BOUTIQUES ACTIVES
      ========================================================
      */

      const activeStoreIds =
        (activeStores || [])
          .map(
            (item: any) =>
              item.store_id
          )
          .filter(Boolean);


      console.log(
        "IDs boutiques actives :",
        activeStoreIds
      );


      if (
        activeStoreIds.length === 0
      ) {

        setPopularProducts([]);
        setRecentProducts([]);
        setStores([]);

        return;

      }


      /*
      ========================================================
      3. PRODUITS RÉCENTS
      ========================================================
      */

      const {
        data: recentData,
        error: recentError,
      } = await supabase

        .from("products")

        .select("*")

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
        )

        .limit(15);


      if (recentError) {

        console.log(
          "Erreur produits récents :",
          recentError
        );

        setRecentProducts([]);

      } else {

        setRecentProducts(
          recentData || []
        );

      }


      /*
      ========================================================
      4. PRODUITS POPULAIRES
      ========================================================
      */

      const {
        data: allProducts,
        error: popularError,
      } = await supabase

        .from("products")

        .select("*")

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
        )

        .limit(100);


      if (popularError) {

        console.log(
          "Erreur produits populaires :",
          popularError
        );

        setPopularProducts([]);

      } else {

        const popularKeywords = [

          "téléphone",
          "telephone",
          "smartphone",
          "iphone",
          "samsung",
          "tecno",
          "infinix",

          "ordinateur",
          "laptop",
          "pc",
          "macbook",

          "habit",
          "habits",
          "vêtement",
          "vetement",
          "mode",
          "chemise",
          "pantalon",
          "robe",

          "chaussure",
          "basket",
          "sac",

          "écouteur",
          "ecouteur",
          "casque",

          "tv",
          "télévision",
          "television",

          "maison",
          "meuble",
          "frigo",
          "réfrigérateur",
          "refrigerateur",

          "alimentation",

          "voiture",
          "auto",
          "moto",

        ];


        const scoredProducts =
          (allProducts || [])
            .map(
              (product: any) => {

                const text = [

                  product.nom,
                  product.name,
                  product.description,
                  product.category,
                  product.categorie,

                ]
                  .filter(Boolean)
                  .join(" ")
                  .toLowerCase();


                let score = 0;


                popularKeywords.forEach(
                  (keyword) => {

                    if (
                      text.includes(
                        keyword
                      )
                    ) {

                      score += 1;

                    }

                  }
                );


                return {

                  ...product,

                  popularityScore:
                    score,

                };

              }
            )

            .sort(
              (
                a,
                b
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
            )

            .slice(
              0,
              15
            );


        setPopularProducts(
          scoredProducts.length > 0
            ? scoredProducts
            : (
                allProducts || []
              ).slice(
                0,
                15
              )
        );

      }


      /*
      ========================================================
      5. RÉCUPÉRER LES BOUTIQUES
      ========================================================
      */

      const {
        data: storesData,
        error: storesError,
      } = await supabase

        .from("stores")

        .select(
          "id, nom_boutique, ville, image, created_at"
        )

        .in(
          "id",
          activeStoreIds
        );


      if (storesError) {

        console.log(
          "Erreur boutiques :",
          storesError
        );

        setStores([]);

      } else {

        /*
        ======================================================
        6. PRODUITS DES BOUTIQUES
        ======================================================
        */

        const {
          data: storeProducts,
          error: storeProductsError,
        } = await supabase

          .from("products")

          .select(
            "id, store_id"
          )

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
          );


        if (storeProductsError) {

          console.log(
            "Erreur comptage produits boutiques :",
            storeProductsError
          );

          setStores([]);

        } else {

          const productCounts:
            Record<string, number> = {};


          (storeProducts || []).forEach(
            (product: any) => {

              const storeId =
                String(
                  product.store_id
                );


              if (
                !productCounts[
                  storeId
                ]
              ) {

                productCounts[
                  storeId
                ] = 0;

              }


              productCounts[
                storeId
              ] += 1;

            }
          );


          const storesWithStats =
            (storesData || [])
              .map(
                (store: any) => {

                  const productCount =
                    productCounts[
                      String(store.id)
                    ] || 0;


                  return {

                    ...store,

                    productCount,

                  };

                }
              );


          const storesWithProducts =
            storesWithStats.filter(
              (store: any) =>
                store.productCount > 0
            );


          storesWithProducts.sort(
            (
              a: any,
              b: any
            ) => {

              if (
                b.productCount !==
                a.productCount
              ) {

                return (
                  b.productCount -
                  a.productCount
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


          const popularStores =
            storesWithProducts.slice(
              0,
              15
            );


          setStores(
            popularStores
          );

        }

      }


    } catch (error) {

      console.log(
        "Erreur Home :",
        error
      );

      setPopularProducts([]);
      setRecentProducts([]);
      setStores([]);

    } finally {

      if (showFullLoading) {

        setLoading(false);

      }

      setRefreshing(false);

    }

  }


  /*
  ==========================================================
  ACTUALISATION
  ==========================================================
  */

  async function refreshHome() {

    const networkState =
      await NetInfo.fetch();


    updateConnectionStatus(
      networkState
    );


    if (
      networkState.isConnected === false ||
      networkState.isInternetReachable === false
    ) {

      setRefreshing(false);

      return;

    }


    setRefreshing(true);

    await loadHomeData(false);

  }


  /*
  ==========================================================
  RECHERCHE
  ==========================================================
  */

  function openSearch() {

    router.push(
      "/search"
    );

  }


  /*
  ==========================================================
  NOTIFICATIONS
  ==========================================================
  */

  async function openNotifications() {

    await markAllNotificationsAsRead();

    router.push(
      "/notifications"
    );

  }


  /*
  ==========================================================
  BOUTIQUE
  ==========================================================
  */

  function openStore(
    storeId: number | string
  ) {

    router.push({

      pathname:
        "/store/[id]",

      params: {
        id: String(storeId),
      },

    });

  }


  /*
  ==========================================================
  EMAIL
  ==========================================================
  */

  function openEmail() {

    Linking.openURL(
      "mailto:marketrdc7@gmail.com"
    );

  }


  /*
  ==========================================================
  WHATSAPP
  ==========================================================
  */

  function openWhatsApp() {

    const whatsappGroupLink =
      "https://chat.whatsapp.com/GAfyDJnXzVaH3mson6xAys?s=cl&p=a&ilr=1";


    Linking.openURL(
      whatsappGroupLink
    );

  }


  /*
  ==========================================================
  CATÉGORIES
  ==========================================================
  */

  const categories = [

    {
      name: "Téléphones",
      icon: Smartphone,
      color: "#22C55E",
      background: "#DCFCE7",
    },

    {
      name: "Ordinateurs",
      icon: Laptop,
      color: "#208AEF",
      background: "#DBEAFE",
    },

    {
      name: "Mode",
      icon: Shirt,
      color: "#8B5CF6",
      background: "#EDE9FE",
    },

    {
      name: "Chaussures",
      icon: Footprints,
      color: "#F59E0B",
      background: "#FEF3C7",
    },

    {
      name: "Maison",
      icon: HomeIcon,
      color: "#EF4444",
      background: "#FEE2E2",
    },

    {
      name: "Meubles",
      icon: Sofa,
      color: "#A855F7",
      background: "#F3E8FF",
    },

    {
      name: "Alimentation",
      icon: Apple,
      color: "#16A34A",
      background: "#DCFCE7",
    },

    {
      name: "Automobile",
      icon: Car,
      color: "#2563EB",
      background: "#DBEAFE",
    },

    {
      name: "Électronique",
      icon: Headphones,
      color: "#0891B2",
      background: "#CFFAFE",
    },

    {
      name: "Électroménager",
      icon: Refrigerator,
      color: "#6366F1",
      background: "#E0E7FF",
    },

    {
      name: "Sacs",
      icon: ShoppingBag,
      color: "#DB2777",
      background: "#FCE7F3",
    },

    {
      name: "Beauté",
      icon: Sparkles,
      color: "#EC4899",
      background: "#FCE7F3",
    },

    {
      name: "Sport",
      icon: Dumbbell,
      color: "#EA580C",
      background: "#FFEDD5",
    },

    {
      name: "Bébé",
      icon: Baby,
      color: "#0EA5E9",
      background: "#E0F2FE",
    },

    {
      name: "Montres",
      icon: Watch,
      color: "#CA8A04",
      background: "#FEF9C3",
    },

    {
      name: "Livres",
      icon: BookOpen,
      color: "#7C3AED",
      background: "#EDE9FE",
    },

    {
      name: "Services",
      icon: Wrench,
      color: "#475569",
      background: "#E2E8F0",
    },

  ];


  /*
  ==========================================================
  CHARGEMENT
  ==========================================================
  */

  if (loading) {

    return (

      <View
        style={styles.loading}
      >

        <ActivityIndicator
          size="large"
          color="#22C55E"
        />

      </View>

    );

  }


  /*
  ==========================================================
  ÉCRAN PRINCIPAL
  ==========================================================
  */

  return (

    <ScrollView

      showsVerticalScrollIndicator={
        false
      }

      refreshControl={

        <RefreshControl

          refreshing={
            refreshing
          }

          onRefresh={
            refreshHome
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
        styles.container
      }

    >


      {/* ==================================================
          ALERTE CONNEXION
      ================================================== */}

      {showConnectionAlert && (

        <View
          style={[
            styles.connectionAlert,

            !isConnected &&
              styles.connectionAlertOffline,

            isConnected &&
            isInternetReachable === false &&
              styles.connectionAlertBad,

          ]}
        >

          <View
            style={
              styles.connectionIconContainer
            }
          >

            {!isConnected ? (

              <WifiOff
                size={22}
                color="#FFFFFF"
              />

            ) : (

              <AlertTriangle
                size={22}
                color="#FFFFFF"
              />

            )}

          </View>


          <View
            style={
              styles.connectionTextContainer
            }
          >

            <Text
              style={
                styles.connectionTitle
              }
            >

              {!isConnected
                ? "Pas de connexion Internet"
                : "Connexion Internet instable"}

            </Text>


            <Text
              style={
                styles.connectionMessage
              }
            >

              {!isConnected
                ? "Vérifiez votre connexion Wi-Fi ou vos données mobiles."
                : "Votre connexion semble mauvaise. Certaines données peuvent mettre du temps à charger."}

            </Text>

          </View>

        </View>

      )}


      {/* ==================================================
          HEADER
      ================================================== */}

      <View
        style={styles.header}
      >

        <View
          style={styles.brand}
        >

          <Image

            source={
              require(
                "../../assets/image/logo.png"
              )
            }

            style={
              styles.logoImage
            }

          />


          <View>

            <Text
              style={styles.logo}
            >
              MarketSev
            </Text>

            <Text
              style={styles.subtitle}
            >
              Votre marché en ligne
            </Text>

          </View>

        </View>


        <TouchableOpacity

          style={[
            styles.notificationButton,

            unreadNotifications > 0 &&
              styles.notificationButtonUnread,

          ]}

          onPress={
            openNotifications
          }

          activeOpacity={0.8}

        >

          <Animated.View
            style={{
              transform: [
                {
                  rotate: bellRotation.interpolate({
                    inputRange: [-1, 1],
                    outputRange: ["-14deg", "14deg"],
                  }),
                },
              ],
            }}
          >
            <Bell
              size={22}
              color={
                unreadNotifications > 0
                  ? "#FFFFFF"
                  : "#1F2937"
              }
            />
          </Animated.View>


          {unreadNotifications > 0 && (

            <View
              style={
                styles.notificationBadge
              }
            >

              <Text
                style={
                  styles.notificationBadgeText
                }
              >

                {unreadNotifications > 99
                  ? "99+"
                  : unreadNotifications}

              </Text>

            </View>

          )}

        </TouchableOpacity>

      </View>


      {/* ==================================================
          BIENVENUE
      ================================================== */}

      <View
        style={styles.welcome}
      >

        <View
          style={styles.welcomeContent}
        >

          <Text
            style={
              styles.welcomeTitle
            }
          >
            Bienvenue sur MarketSev
          </Text>


          <Text
            style={
              styles.welcomeText
            }
          >
            Trouvez facilement vos produits
            et découvrez les meilleures boutiques
            en RDC.
          </Text>


          <TouchableOpacity

            style={
              styles.exploreButton
            }

            onPress={
              openSearch
            }

            activeOpacity={0.8}

          >

            <Search
              size={16}
              color="#22C55E"
            />

            <Text
              style={
                styles.exploreText
              }
            >
              Explorer maintenant
            </Text>

          </TouchableOpacity>

        </View>


        <Text
          style={
            styles.storeEmoji
          }
        >
          🛒
        </Text>

      </View>


      {/* ==================================================
          RECHERCHE
      ================================================== */}

      <TouchableOpacity

        style={
          styles.searchBox
        }

        onPress={
          openSearch
        }

        activeOpacity={0.8}

      >

        <Search
          size={20}
          color="#64748B"
        />

        <Text
          style={
            styles.searchPlaceholder
          }
        >
          Rechercher un produit...
        </Text>

      </TouchableOpacity>


      {/* ==================================================
          CATÉGORIES
      ================================================== */}

      <View
        style={
          styles.sectionHeader
        }
      >

        <View
          style={
            styles.titleRow
          }
        >

          <View
            style={
              styles.categorySectionIcon
            }
          >

            <LayoutGrid
              size={20}
              color="#22C55E"
              strokeWidth={2.5}
            />

          </View>


          <View>

            <Text
              style={
                styles.sectionTitle
              }
            >
              Parcourir par catégories
            </Text>


            <Text
              style={
                styles.sectionSubtitle
              }
            >
              Explorez par catégorie
            </Text>

          </View>

        </View>

      </View>


      <ScrollView

        horizontal

        showsHorizontalScrollIndicator={
          false
        }

        contentContainerStyle={
          styles.categoriesContainer
        }

      >

        {categories.map(
          (
            category,
            index
          ) => {

            const Icon =
              category.icon;


            return (

              <TouchableOpacity

                key={index}

                style={
                  styles.categoryCard
                }

                activeOpacity={0.8}

                onPress={() => {

                  router.push({

                    pathname:
                      "/search",

                    params: {
                      category:
                        category.name,
                    },

                  });

                }}

              >

                <View

                  style={[
                    styles.categoryIconContainer,

                    {
                      backgroundColor:
                        category.background,
                    },

                  ]}

                >

                  <Icon
                    size={25}
                    color={
                      category.color
                    }
                  />

                </View>


                <Text

                  style={
                    styles.categoryName
                  }

                  numberOfLines={1}

                >
                  {category.name}
                </Text>

              </TouchableOpacity>

            );

          }
        )}

      </ScrollView>


      {/* ==================================================
          PRODUITS POPULAIRES
      ================================================== */}

      <View
        style={
          styles.sectionHeader
        }
      >

        <View
          style={
            styles.titleRow
          }
        >

          <View
            style={
              styles.popularSectionIcon
            }
          >

            <TrendingUp
              size={20}
              color="#208AEF"
              strokeWidth={2.5}
            />

          </View>


          <View>

            <Text
              style={
                styles.sectionTitle
              }
            >
              Produits populaires
            </Text>


            <Text
              style={
                styles.sectionSubtitle
              }
            >
              Les produits les plus recherchés
            </Text>

          </View>

        </View>

      </View>


      <ScrollView

        horizontal

        showsHorizontalScrollIndicator={
          false
        }

      >

        {popularProducts.length === 0 ? (

          <Text
            style={
              styles.emptyText
            }
          >
            Aucun produit disponible
          </Text>

        ) : (

          popularProducts
            .slice(0, 15)
            .map(
              item => (

                <ProductCard

                  key={
                    item.id
                  }

                  product={
                    item
                  }

                />

              )
            )

        )}

      </ScrollView>


      {/* ==================================================
          PRODUITS RÉCENTS
      ================================================== */}

      <View
        style={
          styles.sectionHeader
        }
      >

        <View
          style={
            styles.titleRow
          }
        >

          <View
            style={[
              styles.sectionIconContainer,
              styles.blueIcon,
            ]}
          >

            <Package
              size={19}
              color="#208AEF"
            />

          </View>

          <View>

            <Text
              style={
                styles.sectionTitle
              }
            >
              Produits récents
            </Text>

            <Text
              style={
                styles.sectionSubtitle
              }
            >
              Les dernières nouveautés
            </Text>

          </View>

        </View>

      </View>


      <ScrollView

        horizontal

        showsHorizontalScrollIndicator={
          false
        }

      >

        {recentProducts.length === 0 ? (

          <Text
            style={
              styles.emptyText
            }
          >
            Aucun nouveau produit
          </Text>

        ) : (

          recentProducts
            .slice(0, 15)
            .map(
              item => (

                <ProductCard

                  key={
                    item.id
                  }

                  product={
                    item
                  }

                />

              )
            )

        )}

      </ScrollView>


      {/* ==================================================
          BOUTIQUES POPULAIRES
      ================================================== */}

      <View
        style={
          styles.sectionHeader
        }
      >

        <View
          style={
            styles.titleRow
          }
        >

          <View
            style={
              styles.sectionIconContainer
            }
          >

            <Store
              size={19}
              color="#22C55E"
            />

          </View>

          <View>

            <Text
              style={
                styles.sectionTitle
              }
            >
              Boutiques populaires
            </Text>

            <Text
              style={
                styles.sectionSubtitle
              }
            >
              Les boutiques les plus actives
            </Text>

          </View>

        </View>

      </View>


      <ScrollView

        horizontal

        showsHorizontalScrollIndicator={
          false
        }

      >

        {stores.length === 0 ? (

          <Text
            style={
              styles.emptyText
            }
          >
            Aucune boutique disponible
          </Text>

        ) : (

          stores
            .slice(0, 15)
            .map(
              store => (

                <TouchableOpacity

                  key={
                    store.id
                  }

                  style={
                    styles.storeCard
                  }

                  onPress={() =>
                    openStore(
                      store.id
                    )
                  }

                  activeOpacity={0.8}

                >

                  <View
                    style={
                      styles.storeIcon
                    }
                  >

                    {store.image ? (

                      <Image

                        source={{
                          uri:
                            store.image,
                        }}

                        style={
                          styles.storeImage
                        }

                      />

                    ) : (

                      <Store
                        size={30}
                        color="#22C55E"
                      />

                    )}

                  </View>


                  <Text

                    numberOfLines={1}

                    style={
                      styles.storeName
                    }

                  >
                    {
                      store.nom_boutique
                    }

                  </Text>


                  <Text

                    numberOfLines={1}

                    style={
                      styles.storeCity
                    }

                  >
                    📍{" "}
                    {
                      store.ville ||
                      "RDC"
                    }

                  </Text>


                  <Text
                    numberOfLines={1}
                    style={
                      styles.storeProductCount
                    }
                  >
                    {store.productCount}{" "}
                    {store.productCount === 1
                      ? "produit"
                      : "produits"}
                  </Text>


                  <View
                    style={
                      styles.viewStoreButton
                    }
                  >

                    <Text
                      style={
                        styles.viewStoreText
                      }
                    >
                      Voir la boutique
                    </Text>

                  </View>

                </TouchableOpacity>

              )
            )

        )}

      </ScrollView>


      {/* ==================================================
          FOOTER
      ================================================== */}

      <View
        style={
          styles.footer
        }
      >

        <View
          style={
            styles.footerTop
          }
        >

          <View
            style={
              styles.footerLogoContainer
            }
          >

            <Image

              source={
                require(
                  "../../assets/image/logo.png"
                )
              }

              style={
                styles.footerLogo
              }

            />


            <View>

              <Text
                style={
                  styles.footerBrand
                }
              >
                MarketSev
              </Text>

              <Text
                style={
                  styles.footerTagline
                }
              >
                Votre marché en ligne
              </Text>

            </View>

          </View>

        </View>


        <Text
          style={
            styles.footerDescription
          }
        >
          Découvrez des produits et des boutiques
          partout en RDC, directement depuis votre
          téléphone.
        </Text>


        <Text
          style={
            styles.footerContactTitle
          }
        >
          Contactez-nous
        </Text>


        {/* ==================================================
            EMAIL GMAIL
        ================================================== */}

        <TouchableOpacity

          style={
            styles.footerContact
          }

          onPress={
            openEmail
          }

          activeOpacity={0.8}

        >

          <View
            style={
              styles.footerContactIcon
            }
          >

            <Image

              source={
                require(
                  "../../assets/image/gmail-icon-free-png.png"
                )
              }

              style={
                styles.footerContactImage
              }

              resizeMode="contain"

            />

          </View>


          <View
            style={
              styles.footerContactTextContainer
            }
          >

            <Text
              style={
                styles.footerContactLabel
              }
            >
              Email
            </Text>

            <Text
              style={
                styles.footerContactValue
              }
            >
              marketrdc7@gmail.com
            </Text>

          </View>

        </TouchableOpacity>


        {/* ==================================================
            WHATSAPP
        ================================================== */}

        <TouchableOpacity

          style={
            styles.footerContact
          }

          onPress={
            openWhatsApp
          }

          activeOpacity={0.8}

        >

          <View
            style={
              styles.footerContactIcon
            }
          >

            <Image

              source={
                require(
                  "../../assets/image/whatsapp-logo-icon-isolated-on-transparent-background-free-png.png"
                )
              }

              style={
                styles.footerContactImage
              }

              resizeMode="contain"

            />

          </View>


          <View
            style={
              styles.footerContactTextContainer
            }
          >

            <Text
              style={
                styles.footerContactLabel
              }
            >
              WhatsApp
            </Text>

            <Text
              style={
                styles.footerContactValue
              }
            >
              Rejoindre notre groupe WhatsApp
            </Text>

          </View>

        </TouchableOpacity>


        <View
          style={
            styles.footerDivider
          }
        />


        <Text
          style={
            styles.footerBottom
          }
        >
          © 2026 MarketSev
        </Text>


        <Text
          style={
            styles.footerBottomText
          }
        >
          Tous droits réservés
        </Text>

      </View>


    </ScrollView>

  );

}


/*
============================================================
STYLES
============================================================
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


    container: {

      flexGrow: 1,

      backgroundColor:
        "#F8FAFC",

      paddingHorizontal: 15,

      paddingTop: 45,

      paddingBottom: 35,

    },


    connectionAlert: {

      flexDirection:
        "row",

      alignItems:
        "center",

      backgroundColor:
        "#F59E0B",

      borderRadius: 16,

      paddingHorizontal: 14,

      paddingVertical: 12,

      marginBottom: 15,

      shadowColor:
        "#000",

      shadowOffset: {
        width: 0,
        height: 2,
      },

      shadowOpacity:
        0.08,

      shadowRadius:
        5,

      elevation: 2,

    },


    connectionAlertOffline: {

      backgroundColor:
        "#EF4444",

    },


    connectionAlertBad: {

      backgroundColor:
        "#F59E0B",

    },


    connectionIconContainer: {

      width: 42,

      height: 42,

      borderRadius: 21,

      backgroundColor:
        "rgba(255,255,255,0.18)",

      justifyContent:
        "center",

      alignItems:
        "center",

      marginRight: 11,

    },


    connectionTextContainer: {

      flex: 1,

    },


    connectionTitle: {

      color:
        "#FFFFFF",

      fontSize: 14,

      fontWeight:
        "800",

    },


    connectionMessage: {

      color:
        "#FFFFFF",

      fontSize: 11,

      lineHeight: 16,

      marginTop: 3,

    },


    header: {

      flexDirection:
        "row",

      justifyContent:
        "space-between",

      alignItems:
        "center",

      marginBottom: 20,

    },


    brand: {

      flexDirection:
        "row",

      alignItems:
        "center",

      flex: 1,

    },


    logoImage: {

      width: 48,

      height: 48,

      borderRadius: 12,

      marginRight: 10,

    },


    logo: {

      fontSize: 23,

      fontWeight:
        "800",

      color:
        "#22C55E",

    },


    subtitle: {

      fontSize: 12,

      color:
        "#64748B",

      marginTop: 2,

    },


    notificationButton: {

      width: 48,

      height: 48,

      borderRadius: 24,

      backgroundColor:
        "#FFFFFF",

      justifyContent:
        "center",

      alignItems:
        "center",

      position:
        "relative",

      shadowColor:
        "#000",

      shadowOffset: {
        width: 0,
        height: 1,
      },

      shadowOpacity:
        0.05,

      shadowRadius:
        5,

      elevation: 2,

    },


    notificationButtonUnread: {

      backgroundColor:
        "#EAB308",

    },


    notificationBadge: {

      position:
        "absolute",

      top: -3,

      right: -3,

      minWidth: 21,

      height: 21,

      borderRadius: 11,

      backgroundColor:
        "#EF4444",

      borderWidth: 2,

      borderColor:
        "#F8FAFC",

      justifyContent:
        "center",

      alignItems:
        "center",

      paddingHorizontal: 4,

    },


    notificationBadgeText: {

      color:
        "#FFFFFF",

      fontSize: 10,

      fontWeight:
        "900",

    },


    welcome: {

      backgroundColor:
        "#22C55E",

      borderRadius: 24,

      padding: 20,

      flexDirection:
        "row",

      justifyContent:
        "space-between",

      alignItems:
        "center",

      marginBottom: 18,

      overflow:
        "hidden",

    },


    welcomeContent: {

      flex: 1,

      paddingRight: 5,

    },


    welcomeTitle: {

      fontSize: 19,

      fontWeight:
        "800",

      color:
        "#FFFFFF",

    },


    welcomeText: {

      fontSize: 13,

      color:
        "#FFFFFF",

      marginTop: 8,

      lineHeight: 19,

      maxWidth: 235,

    },


    exploreButton: {

      backgroundColor:
        "#FFFFFF",

      marginTop: 15,

      minHeight: 38,

      paddingHorizontal: 15,

      borderRadius: 20,

      flexDirection:
        "row",

      alignItems:
        "center",

      alignSelf:
        "flex-start",

    },


    exploreText: {

      color:
        "#22C55E",

      fontWeight:
        "800",

      marginLeft: 6,

      fontSize: 12,

    },


    storeEmoji: {

      fontSize: 52,

      marginLeft: 5,

    },


    searchBox: {

      minHeight: 55,

      backgroundColor:
        "#FFFFFF",

      borderRadius: 18,

      flexDirection:
        "row",

      alignItems:
        "center",

      paddingHorizontal: 18,

      marginBottom: 8,

      borderWidth: 1,

      borderColor:
        "#E2E8F0",

    },


    searchPlaceholder: {

      marginLeft: 10,

      color:
        "#94A3B8",

      fontSize: 14,

    },


    sectionHeader: {

      marginTop: 22,

      marginBottom: 12,

    },


    titleRow: {

      flexDirection:
        "row",

      alignItems:
        "center",

    },


    categorySectionIcon: {

      width: 38,

      height: 38,

      borderRadius: 13,

      backgroundColor:
        "#DCFCE7",

      justifyContent:
        "center",

      alignItems:
        "center",

      marginRight: 9,

      borderWidth: 1,

      borderColor:
        "#BBF7D0",

    },


    popularSectionIcon: {

      width: 38,

      height: 38,

      borderRadius: 13,

      backgroundColor:
        "#DBEAFE",

      justifyContent:
        "center",

      alignItems:
        "center",

      marginRight: 9,

      borderWidth: 1,

      borderColor:
        "#BFDBFE",

    },


    sectionIconContainer: {

      width: 38,

      height: 38,

      borderRadius: 13,

      backgroundColor:
        "#DCFCE7",

      justifyContent:
        "center",

      alignItems:
        "center",

      marginRight: 9,

    },


    blueIcon: {

      backgroundColor:
        "#DBEAFE",

    },


    sectionTitle: {

      fontSize: 18,

      fontWeight:
        "800",

      color:
        "#111827",

    },


    sectionSubtitle: {

      marginTop: 2,

      fontSize: 11,

      color:
        "#94A3B8",

    },


    categoriesContainer: {

      paddingRight: 10,

      paddingBottom: 4,

    },


    categoryCard: {

      width: 104,

      minHeight: 112,

      backgroundColor:
        "#FFFFFF",

      borderRadius: 18,

      justifyContent:
        "center",

      alignItems:
        "center",

      marginRight: 10,

      paddingHorizontal: 8,

      borderWidth: 1,

      borderColor:
        "#E2E8F0",

      shadowColor:
        "#000",

      shadowOffset: {
        width: 0,
        height: 1,
      },

      shadowOpacity:
        0.03,

      shadowRadius:
        4,

      elevation: 1,

    },


    categoryIconContainer: {

      width: 55,

      height: 55,

      borderRadius: 18,

      justifyContent:
        "center",

      alignItems:
        "center",

    },


    categoryName: {

      marginTop: 9,

      fontSize: 12,

      fontWeight:
        "700",

      color:
        "#1F2937",

      textAlign:
        "center",

    },


    emptyText: {

      color:
        "#64748B",

      marginTop: 20,

      marginBottom: 20,

    },


    storeCard: {

      width: 170,

      minHeight: 205,

      backgroundColor:
        "#FFFFFF",

      borderRadius: 18,

      padding: 15,

      marginRight: 12,

      justifyContent:
        "center",

      borderWidth: 1,

      borderColor:
        "#E2E8F0",

      shadowColor:
        "#000",

      shadowOffset: {
        width: 0,
        height: 1,
      },

      shadowOpacity:
        0.03,

      shadowRadius:
        5,

      elevation: 1,

    },


    storeIcon: {

      width: 60,

      height: 60,

      borderRadius: 30,

      backgroundColor:
        "#DCFCE7",

      justifyContent:
        "center",

      alignItems:
        "center",

      marginBottom: 10,

      overflow:
        "hidden",

    },


    storeImage: {

      width: 60,

      height: 60,

      borderRadius: 30,

    },


    storeName: {

      fontWeight:
        "800",

      fontSize: 14,

      color:
        "#111827",

    },


    storeCity: {

      marginTop: 5,

      fontSize: 12,

      color:
        "#64748B",

    },


    storeProductCount: {

      marginTop: 5,

      fontSize: 11,

      color:
        "#22C55E",

      fontWeight:
        "700",

    },


    viewStoreButton: {

      marginTop: 12,

      backgroundColor:
        "#22C55E",

      borderRadius: 10,

      paddingVertical: 8,

      alignItems:
        "center",

    },


    viewStoreText: {

      color:
        "#FFFFFF",

      fontSize: 11,

      fontWeight:
        "800",

    },


    footer: {

      marginTop: 35,

      marginBottom: 10,

      padding: 22,

      backgroundColor:
        "#E5E7EB",

      borderRadius: 24,

      borderWidth: 1,

      borderColor:
        "#D1D5DB",

    },


    footerTop: {

      marginBottom: 12,

    },


    footerLogoContainer: {

      flexDirection:
        "row",

      alignItems:
        "center",

    },


    footerLogo: {

      width: 48,

      height: 48,

      borderRadius: 14,

      marginRight: 12,

    },


    footerBrand: {

      fontSize: 20,

      fontWeight:
        "800",

      color:
        "#111827",

    },


    footerTagline: {

      marginTop: 3,

      fontSize: 12,

      color:
        "#64748B",

    },


    footerDescription: {

      fontSize: 13,

      lineHeight: 20,

      color:
        "#64748B",

      marginBottom: 20,

    },


    footerContactTitle: {

      fontSize: 15,

      fontWeight:
        "800",

      color:
        "#111827",

      marginBottom: 10,

    },


    footerContact: {

      flexDirection:
        "row",

      alignItems:
        "center",

      backgroundColor:
        "#F8FAFC",

      borderRadius: 14,

      padding: 12,

      marginBottom: 8,

      borderWidth: 1,

      borderColor:
        "#E2E8F0",

    },


    footerContactIcon: {

      width: 38,

      height: 38,

      borderRadius: 19,

      backgroundColor:
        "#FFFFFF",

      justifyContent:
        "center",

      alignItems:
        "center",

    },


    /*
    ========================================================
    NOUVEAU :
    vraies images Gmail et WhatsApp
    ========================================================
    */

    footerContactImage: {

      width: 25,

      height: 25,

    },


    footerContactTextContainer: {

      marginLeft: 10,

      flex: 1,

    },


    footerContactLabel: {

      fontSize: 11,

      color:
        "#94A3B8",

      marginBottom: 2,

    },


    footerContactValue: {

      fontSize: 13,

      fontWeight:
        "700",

      color:
        "#1F2937",

    },


    footerDivider: {

      height: 1,

      backgroundColor:
        "#D1D5DB",

      marginVertical: 18,

    },


    footerBottom: {

      textAlign:
        "center",

      fontSize: 13,

      fontWeight:
        "700",

      color:
        "#374151",

    },


    footerBottomText: {

      marginTop: 4,

      textAlign:
        "center",

      fontSize: 11,

      color:
        "#9CA3AF",

    },

  });

