import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions,
  ScrollView,
  StatusBar,
  useColorScheme,
  Image,
  ActivityIndicator,
  Alert,
} from "react-native";
import { router } from "expo-router";
import * as Location from "expo-location";
import {
  Smartphone,
  Shirt,
  Home,
  Sparkles,
  Wrench,
  PackageOpen,
  UserRound,
  ShoppingBag,
  Store,
  Heart,
  Search,
  MapPin,
  RotateCcw,
  Car,
  Apple,
  Navigation,
  ChevronRight,
  Radar,
  LocateFixed,
  Compass,
  Zap,
} from "lucide-react-native";
import { supabase } from "../../services/supabase";

const { width } = Dimensions.get("window");

const RADAR_SIZE = Math.min(width - 30, 370);
const CENTER = RADAR_SIZE / 2;

type RadarCategory = {
  name: string;
  icon: React.ComponentType<any>;
  angle: number;
};

type NearbyStore = {
  id: number;
  nom_boutique: string;
  image: string | null;
  ville: string | null;
  commune: string | null;
  quartier: string | null;
  latitude: number;
  longitude: number;
  distanceKm: number;
};

const categories: RadarCategory[] = [
  {
    name: "Téléphones",
    icon: Smartphone,
    angle: -90,
  },
  {
    name: "Mode",
    icon: Shirt,
    angle: -50,
  },
  {
    name: "Maison",
    icon: Home,
    angle: -10,
  },
  {
    name: "Alimentation",
    icon: Apple,
    angle: 30,
  },
  {
    name: "Automobile",
    icon: Car,
    angle: 70,
  },
  {
    name: "Électronique",
    icon: Smartphone,
    angle: 110,
  },
  {
    name: "Beauté",
    icon: Sparkles,
    angle: 150,
  },
  {
    name: "Services",
    icon: Wrench,
    angle: 190,
  },
  {
    name: "Autres",
    icon: PackageOpen,
    angle: 230,
  },
];

export default function RadarScreen() {
  const colorScheme = useColorScheme();
  const dark = colorScheme === "dark";

  const pulse1 = useRef(new Animated.Value(0)).current;
  const pulse2 = useRef(new Animated.Value(0)).current;
  const pulse3 = useRef(new Animated.Value(0)).current;
  const rotation = useRef(new Animated.Value(0)).current;

  const [nearbyStores, setNearbyStores] = useState<NearbyStore[]>([]);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationDetected, setLocationDetected] = useState(false);

  useEffect(() => {
    const pulse = (
      value: Animated.Value,
      delay: number,
      duration: number
    ) => {
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(value, {
            toValue: 1,
            duration,
            useNativeDriver: true,
          }),
          Animated.timing(value, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ])
      ).start();
    };

    pulse(pulse1, 0, 2800);
    pulse(pulse2, 900, 2800);
    pulse(pulse3, 1800, 2800);

    Animated.loop(
      Animated.timing(rotation, {
        toValue: 1,
        duration: 6000,
        useNativeDriver: true,
      })
    ).start();

    return () => {
      pulse1.stopAnimation();
      pulse2.stopAnimation();
      pulse3.stopAnimation();
      rotation.stopAnimation();
    };
  }, []);

  const background = dark ? "#06110B" : "#F5F9F6";
  const card = dark ? "#0E1C15" : "#FFFFFF";
  const text = dark ? "#FFFFFF" : "#102018";
  const secondary = dark ? "#9FB1A6" : "#6B7B71";
  const border = dark ? "#1B3025" : "#E2EBE5";
  const green = "#22C55E";
  const blue = "#2563EB";

  const goToCategory = (categoryName: string) => {
    router.push({
      pathname: "/radar/category",
      params: {
        category: categoryName,
      },
    });
  };

  const goToSearch = () => {
    router.push("/search");
  };

  const toRadians = (value: number) => {
    return (value * Math.PI) / 180;
  };

  const calculateDistanceKm = (
    latitude1: number,
    longitude1: number,
    latitude2: number,
    longitude2: number
  ) => {
    const earthRadiusKm = 6371;

    const dLatitude = toRadians(latitude2 - latitude1);
    const dLongitude = toRadians(longitude2 - longitude1);

    const a =
      Math.sin(dLatitude / 2) *
        Math.sin(dLatitude / 2) +
      Math.cos(toRadians(latitude1)) *
        Math.cos(toRadians(latitude2)) *
        Math.sin(dLongitude / 2) *
        Math.sin(dLongitude / 2);

    const c =
      2 *
      Math.atan2(
        Math.sqrt(a),
        Math.sqrt(1 - a)
      );

    return earthRadiusKm * c;
  };

  const formatDistance = (distanceKm: number) => {
    if (distanceKm < 1) {
      const meters = Math.round(distanceKm * 1000);

      if (meters < 100) {
        return "À moins de 100 m";
      }

      return `${meters} m`;
    }

    return `${distanceKm.toFixed(1)} km`;
  };

  const findNearbyStores = async () => {
    if (locationLoading) {
      return;
    }

    try {
      setLocationLoading(true);

      const servicesEnabled =
        await Location.hasServicesEnabledAsync();

      if (!servicesEnabled) {
        Alert.alert(
          "Localisation désactivée",
          "Active la localisation de ton téléphone pour découvrir les boutiques autour de toi."
        );
        return;
      }

      const permission =
        await Location.requestForegroundPermissionsAsync();

      if (permission.status !== "granted") {
        Alert.alert(
          "Localisation nécessaire",
          "Autorise MarketSev à accéder à ta position pour trouver les boutiques les plus proches."
        );
        return;
      }

      const currentLocation =
        await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });

      const userLatitude =
        currentLocation.coords.latitude;

      const userLongitude =
        currentLocation.coords.longitude;

      const {
        data: activeStoreIdsData,
        error: activeStoreIdsError,
      } = await supabase.rpc(
        "get_active_store_ids"
      );

      if (activeStoreIdsError) {
        throw activeStoreIdsError;
      }

      if (
        !activeStoreIdsData ||
        activeStoreIdsData.length === 0
      ) {
        setNearbyStores([]);
        setLocationDetected(true);
        return;
      }

      const activeStoreIds = activeStoreIdsData
        .map((item: any) => {
          if (
            typeof item === "number" ||
            typeof item === "string"
          ) {
            return Number(item);
          }

          return Number(
            item.id ??
              item.store_id ??
              item.storeId
          );
        })
        .filter(
          (id: number) =>
            Number.isFinite(id)
        );

      if (activeStoreIds.length === 0) {
        setNearbyStores([]);
        setLocationDetected(true);
        return;
      }

      const {
        data: stores,
        error: storesError,
      } = await supabase
        .from("stores")
        .select(
          `
          id,
          nom_boutique,
          image,
          ville,
          commune,
          quartier,
          latitude,
          longitude
        `
        )
        .in("id", activeStoreIds)
        .not("latitude", "is", null)
        .not("longitude", "is", null);

      if (storesError) {
        throw storesError;
      }

      const storesWithDistance: NearbyStore[] =
        (stores ?? [])
          .map((store: any) => {
            const latitude =
              Number(store.latitude);

            const longitude =
              Number(store.longitude);

            if (
              !Number.isFinite(latitude) ||
              !Number.isFinite(longitude)
            ) {
              return null;
            }

            const distanceKm =
              calculateDistanceKm(
                userLatitude,
                userLongitude,
                latitude,
                longitude
              );

            return {
              id: Number(store.id),
              nom_boutique:
                store.nom_boutique ??
                "Boutique",
              image: store.image ?? null,
              ville: store.ville ?? null,
              commune:
                store.commune ?? null,
              quartier:
                store.quartier ?? null,
              latitude,
              longitude,
              distanceKm,
            };
          })
          .filter(
            (
              store
            ): store is NearbyStore =>
              store !== null
          )
          .sort(
            (a, b) =>
              a.distanceKm -
              b.distanceKm
          )
          .slice(0, 15);

      setNearbyStores(storesWithDistance);
      setLocationDetected(true);
    } catch (error: any) {
      console.error(
        "Erreur recherche boutiques:",
        error
      );

      Alert.alert(
        "Erreur",
        "Impossible de trouver les boutiques autour de toi pour le moment."
      );
    } finally {
      setLocationLoading(false);
    }
  };

  const handleMoiPress = () => {
    findNearbyStores();
  };

  const goToNearby = () => {
    findNearbyStores();
  };

  const openStore = (storeId: number) => {
    router.push(`/store/${storeId}`);
  };

  const pulseStyle = (value: Animated.Value) => ({
    opacity: value.interpolate({
      inputRange: [0, 0.5, 1],
      outputRange: [0.55, 0.18, 0],
    }),
    transform: [
      {
        scale: value.interpolate({
          inputRange: [0, 1],
          outputRange: [0.35, 1],
        }),
      },
    ],
  });

  const rotate = rotation.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: background },
      ]}
    >
      <StatusBar
        barStyle={
          dark
            ? "light-content"
            : "dark-content"
        }
        backgroundColor={background}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={
          styles.scrollContent
        }
      >
        {/* =====================================================
            HEADER
            ===================================================== */}

        <View style={styles.header}>
          <View style={styles.headerText}>
            <View style={styles.brandRow}>
              <View
                style={[
                  styles.brandDot,
                  { backgroundColor: green },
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
              Découvrez autour
            </Text>

            <Text
              style={[
                styles.title,
                { color: text },
              ]}
            >
              de vous.
            </Text>

            <Text
              style={[
                styles.subtitle,
                { color: secondary },
              ]}
            >
              Trouvez les produits et boutiques
              {"\n"}
              disponibles près de votre position.
            </Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            style={[
              styles.headerLocationButton,
              {
                backgroundColor: card,
                borderColor: border,
              },
            ]}
            onPress={goToNearby}
          >
            <LocateFixed
              size={20}
              color={green}
              strokeWidth={2.2}
            />
          </TouchableOpacity>
        </View>

        {/* =====================================================
            SEARCH
            ===================================================== */}

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={goToSearch}
          style={[
            styles.searchBox,
            {
              backgroundColor: card,
              borderColor: border,
            },
          ]}
        >
          <View
            style={[
              styles.searchIcon,
              {
                backgroundColor: dark
                  ? "rgba(34,197,94,0.10)"
                  : "#F0FDF4",
              },
            ]}
          >
            <Search
              size={19}
              color={green}
              strokeWidth={2.2}
            />
          </View>

          <View style={styles.searchContent}>
            <Text
              style={[
                styles.searchText,
                { color: text },
              ]}
            >
              Que cherchez-vous ?
            </Text>

            <Text
              style={[
                styles.searchHint,
                { color: secondary },
              ]}
            >
              Rechercher autour de vous
            </Text>
          </View>

          <ChevronRight
            size={20}
            color={secondary}
          />
        </TouchableOpacity>

        {/* =====================================================
            RADAR INTRO
            ===================================================== */}

        <View style={styles.radarIntro}>
          <View>
            <Text
              style={[
                styles.radarTitle,
                { color: text },
              ]}
            >
              Radar
            </Text>

            <Text
              style={[
                styles.radarDescription,
                { color: secondary },
              ]}
            >
              Explorez ce qui vous entoure
            </Text>
          </View>

          <View
            style={[
              styles.liveBadge,
              {
                backgroundColor: dark
                  ? "rgba(34,197,94,0.10)"
                  : "#F0FDF4",
              },
            ]}
          >
            <View
              style={[
                styles.liveDot,
                { backgroundColor: green },
              ]}
            />

            <Text
              style={[
                styles.liveText,
                { color: green },
              ]}
            >
              EN DIRECT
            </Text>
          </View>
        </View>

        {/* =====================================================
            RADAR
            ===================================================== */}

        <View
          style={[
            styles.radarContainer,
            {
              width: RADAR_SIZE,
              height: RADAR_SIZE,
            },
          ]}
        >
          {/* Fond radar */}

          <View
            style={[
              styles.radarBackground,
              {
                width: RADAR_SIZE * 0.84,
                height: RADAR_SIZE * 0.84,
                left: RADAR_SIZE * 0.08,
                top: RADAR_SIZE * 0.08,
                backgroundColor: dark
                  ? "rgba(34,197,94,0.025)"
                  : "rgba(34,197,94,0.025)",
                borderColor: dark
                  ? "rgba(34,197,94,0.07)"
                  : "rgba(34,197,94,0.08)",
              },
            ]}
          />

          {/* Cercles */}

          <View
            style={[
              styles.circle,
              {
                width: RADAR_SIZE * 0.29,
                height: RADAR_SIZE * 0.29,
                borderColor: dark
                  ? "rgba(34,197,94,0.23)"
                  : "rgba(34,197,94,0.20)",
                left: RADAR_SIZE * 0.355,
                top: RADAR_SIZE * 0.355,
              },
            ]}
          />

          <View
            style={[
              styles.circle,
              {
                width: RADAR_SIZE * 0.51,
                height: RADAR_SIZE * 0.51,
                borderColor: dark
                  ? "rgba(34,197,94,0.17)"
                  : "rgba(34,197,94,0.15)",
                left: RADAR_SIZE * 0.245,
                top: RADAR_SIZE * 0.245,
              },
            ]}
          />

          <View
            style={[
              styles.circle,
              {
                width: RADAR_SIZE * 0.72,
                height: RADAR_SIZE * 0.72,
                borderColor: dark
                  ? "rgba(34,197,94,0.12)"
                  : "rgba(34,197,94,0.12)",
                left: RADAR_SIZE * 0.14,
                top: RADAR_SIZE * 0.14,
              },
            ]}
          />

          <View
            style={[
              styles.circle,
              {
                width: RADAR_SIZE * 0.84,
                height: RADAR_SIZE * 0.84,
                borderColor: dark
                  ? "rgba(34,197,94,0.06)"
                  : "rgba(34,197,94,0.07)",
                left: RADAR_SIZE * 0.08,
                top: RADAR_SIZE * 0.08,
              },
            ]}
          />

          {/* Pulsations */}

          <Animated.View
            style={[
              styles.pulse,
              {
                width: RADAR_SIZE * 0.30,
                height: RADAR_SIZE * 0.30,
                left: RADAR_SIZE * 0.35,
                top: RADAR_SIZE * 0.35,
                borderColor: green,
              },
              pulseStyle(pulse1),
            ]}
          />

          <Animated.View
            style={[
              styles.pulse,
              {
                width: RADAR_SIZE * 0.30,
                height: RADAR_SIZE * 0.30,
                left: RADAR_SIZE * 0.35,
                top: RADAR_SIZE * 0.35,
                borderColor: green,
              },
              pulseStyle(pulse2),
            ]}
          />

          <Animated.View
            style={[
              styles.pulse,
              {
                width: RADAR_SIZE * 0.30,
                height: RADAR_SIZE * 0.30,
                left: RADAR_SIZE * 0.35,
                top: RADAR_SIZE * 0.35,
                borderColor: green,
              },
              pulseStyle(pulse3),
            ]}
          />

          {/* Ligne radar */}

          <Animated.View
            style={[
              styles.sweep,
              {
                height: RADAR_SIZE * 0.38,
                backgroundColor: dark
                  ? "rgba(34,197,94,0.10)"
                  : "rgba(34,197,94,0.08)",
                left: RADAR_SIZE / 2 - 1,
                top: RADAR_SIZE * 0.12,
                transform: [
                  {
                    rotate: rotate,
                  },
                  {
                    translateY:
                      RADAR_SIZE * 0.19,
                  },
                ],
              },
            ]}
          />

          {/* Catégories */}

          {categories.map((category) => {
            const Icon = category.icon;

            const radius =
              RADAR_SIZE * 0.405;

            const angle =
              (category.angle * Math.PI) /
              180;

            const x =
              CENTER +
              Math.cos(angle) * radius -
              31;

            const y =
              CENTER +
              Math.sin(angle) * radius -
              31;

            return (
              <TouchableOpacity
                key={category.name}
                activeOpacity={0.75}
                onPress={() =>
                  goToCategory(
                    category.name
                  )
                }
                style={[
                  styles.categoryPosition,
                  {
                    left: x,
                    top: y,
                  },
                ]}
              >
                <View
                  style={[
                    styles.categoryCircle,
                    {
                      backgroundColor: card,
                      borderColor: border,
                    },
                  ]}
                >
                  <Icon
                    size={21}
                    color={green}
                    strokeWidth={2}
                  />
                </View>

                <Text
                  numberOfLines={1}
                  style={[
                    styles.categoryText,
                    {
                      color: text,
                      backgroundColor: dark
                        ? "rgba(6,17,11,0.90)"
                        : "rgba(245,249,246,0.92)",
                    },
                  ]}
                >
                  {category.name}
                </Text>
              </TouchableOpacity>
            );
          })}

          {/* Centre */}

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleMoiPress}
            disabled={locationLoading}
            style={[
              styles.centerPerson,
              {
                backgroundColor: green,
                shadowColor: green,
                opacity: locationLoading
                  ? 0.82
                  : 1,
              },
            ]}
          >
            <View
              style={styles.centerInner}
            >
              {locationLoading ? (
                <ActivityIndicator
                  size="small"
                  color="#FFFFFF"
                />
              ) : (
                <UserRound
                  size={29}
                  color="#FFFFFF"
                  strokeWidth={2.1}
                />
              )}
            </View>

            <Text
              style={styles.centerText}
            >
              {locationLoading
                ? "Recherche"
                : "Moi"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* INDICATION RADAR */}

        {!locationDetected &&
          !locationLoading && (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleMoiPress}
              style={[
                styles.radarAction,
                {
                  backgroundColor: card,
                  borderColor: border,
                },
              ]}
            >
              <View
                style={[
                  styles.radarActionIcon,
                  {
                    backgroundColor: dark
                      ? "rgba(34,197,94,0.10)"
                      : "#F0FDF4",
                  },
                ]}
              >
                <Radar
                  size={19}
                  color={green}
                />
              </View>

              <View
                style={
                  styles.radarActionContent
                }
              >
                <Text
                  style={[
                    styles.radarActionTitle,
                    { color: text },
                  ]}
                >
                  Lancez le Radar
                </Text>

                <Text
                  style={[
                    styles.radarActionText,
                    { color: secondary },
                  ]}
                >
                  Touchez « Moi » pour découvrir
                  les boutiques proches.
                </Text>
              </View>

              <ChevronRight
                size={20}
                color={secondary}
              />
            </TouchableOpacity>
          )}

        {/* =====================================================
            LOADING
            ===================================================== */}

        {locationLoading && (
          <View
            style={[
              styles.nearbyLoadingCard,
              {
                backgroundColor: card,
                borderColor: border,
              },
            ]}
          >
            <View
              style={[
                styles.loadingIcon,
                {
                  backgroundColor: dark
                    ? "rgba(34,197,94,0.10)"
                    : "#F0FDF4",
                },
              ]}
            >
              <ActivityIndicator
                size="small"
                color={green}
              />
            </View>

            <View
              style={
                styles.nearbyLoadingContent
              }
            >
              <Text
                style={[
                  styles.nearbyLoadingTitle,
                  { color: text },
                ]}
              >
                Recherche en cours
              </Text>

              <Text
                style={[
                  styles.nearbyLoadingText,
                  { color: secondary },
                ]}
              >
                Nous trouvons les boutiques
                actives les plus proches de
                votre position.
              </Text>
            </View>
          </View>
        )}

        {/* =====================================================
            BOUTIQUES AUTOUR DE VOUS
            ===================================================== */}

        {locationDetected &&
          !locationLoading && (
            <View
              style={styles.nearbySection}
            >
              <View
                style={
                  styles.nearbySectionHeader
                }
              >
                <View
                  style={
                    styles.nearbyTitleContainer
                  }
                >
                  <View
                    style={[
                      styles.nearbyTitleIcon,
                      {
                        backgroundColor:
                          dark
                            ? "rgba(34,197,94,0.10)"
                            : "#F0FDF4",
                      },
                    ]}
                  >
                    <Navigation
                      size={19}
                      color={green}
                      strokeWidth={2.1}
                    />
                  </View>

                  <View>
                    <Text
                      style={[
                        styles.sectionTitle,
                        { color: text },
                      ]}
                    >
                      À proximité
                    </Text>

                    <Text
                      style={[
                        styles.nearbySubtitle,
                        { color: secondary },
                      ]}
                    >
                      Boutiques les plus proches
                    </Text>
                  </View>
                </View>

                {nearbyStores.length >
                  0 && (
                  <View
                    style={[
                      styles.countBadge,
                      {
                        backgroundColor:
                          dark
                            ? "rgba(34,197,94,0.10)"
                            : "#F0FDF4",
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.countBadgeText,
                        { color: green },
                      ]}
                    >
                      {nearbyStores.length}
                    </Text>
                  </View>
                )}
              </View>

              {nearbyStores.length ===
              0 ? (
                <View
                  style={[
                    styles.emptyNearby,
                    {
                      backgroundColor: card,
                      borderColor: border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.emptyNearbyIcon,
                      {
                        backgroundColor:
                          dark
                            ? "rgba(34,197,94,0.10)"
                            : "#F0FDF4",
                      },
                    ]}
                  >
                    <Compass
                      size={25}
                      color={green}
                    />
                  </View>

                  <Text
                    style={[
                      styles.emptyNearbyTitle,
                      { color: text },
                    ]}
                  >
                    Rien de localisé pour le moment
                  </Text>

                  <Text
                    style={[
                      styles.emptyNearbyText,
                      { color: secondary },
                    ]}
                  >
                    Les boutiques doivent avoir
                    enregistré leur position pour
                    apparaître sur le Radar.
                  </Text>
                </View>
              ) : (
                <View>
                  {nearbyStores.map(
                    (store, index) => {
                      const locationParts =
                        [
                          store.quartier,
                          store.commune,
                          store.ville,
                        ].filter(Boolean);

                      return (
                        <TouchableOpacity
                          key={store.id}
                          activeOpacity={0.84}
                          onPress={() =>
                            openStore(
                              store.id
                            )
                          }
                          style={[
                            styles.storeCard,
                            {
                              backgroundColor:
                                card,
                              borderColor:
                                border,
                            },
                          ]}
                        >
                          {/* Rang */}

                          <View
                            style={[
                              styles.storeRank,
                              {
                                backgroundColor:
                                  index === 0
                                    ? green
                                    : dark
                                      ? "rgba(34,197,94,0.10)"
                                      : "#F0FDF4",
                              },
                            ]}
                          >
                            {index === 0 ? (
                              <Zap
                                size={13}
                                color="#FFFFFF"
                                fill="#FFFFFF"
                              />
                            ) : (
                              <Text
                                style={[
                                  styles.storeRankText,
                                  {
                                    color:
                                      green,
                                  },
                                ]}
                              >
                                {index + 1}
                              </Text>
                            )}
                          </View>

                          {/* Image */}

                          <View
                            style={[
                              styles.storeImageContainer,
                              {
                                backgroundColor:
                                  dark
                                    ? "#16261D"
                                    : "#F3F7F4",
                              },
                            ]}
                          >
                            {store.image ? (
                              <Image
                                source={{
                                  uri: store.image,
                                }}
                                style={
                                  styles.storeImage
                                }
                              />
                            ) : (
                              <Store
                                size={24}
                                color={
                                  secondary
                                }
                                strokeWidth={1.8}
                              />
                            )}
                          </View>

                          {/* Infos */}

                          <View
                            style={
                              styles.storeInfo
                            }
                          >
                            <Text
                              numberOfLines={1}
                              style={[
                                styles.storeName,
                                { color: text },
                              ]}
                            >
                              {
                                store.nom_boutique
                              }
                            </Text>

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
                                  {
                                    color:
                                      secondary,
                                  },
                                ]}
                              >
                                Active maintenant
                              </Text>
                            </View>

                            <View
                              style={
                                styles.storeLocationRow
                              }
                            >
                              <MapPin
                                size={12}
                                color={
                                  secondary
                                }
                                strokeWidth={2}
                              />

                              <Text
                                numberOfLines={1}
                                style={[
                                  styles.storeLocation,
                                  {
                                    color:
                                      secondary,
                                  },
                                ]}
                              >
                                {locationParts.length >
                                0
                                  ? locationParts.join(
                                      ", "
                                    )
                                  : "Localisation disponible"}
                              </Text>
                            </View>
                          </View>

                          {/* Distance */}

                          <View
                            style={
                              styles.distanceContainer
                            }
                          >
                            <Text
                              style={[
                                styles.distance,
                                {
                                  color: green,
                                },
                              ]}
                            >
                              {formatDistance(
                                store.distanceKm
                              )}
                            </Text>

                            <ChevronRight
                              size={17}
                              color={
                                secondary
                              }
                            />
                          </View>
                        </TouchableOpacity>
                      );
                    }
                  )}
                </View>
              )}
            </View>
          )}

        {/* =====================================================
            DÉCOUVRIR
            ===================================================== */}

        <View
          style={[
            styles.discoveryCard,
            {
              backgroundColor: dark
                ? "#0C2416"
                : "#F0FDF4",
              borderColor: dark
                ? "#174B2B"
                : "#DCFCE7",
            },
          ]}
        >
          <View
            style={[
              styles.discoveryIcon,
              {
                backgroundColor: dark
                  ? "rgba(34,197,94,0.14)"
                  : "#FFFFFF",
              },
            ]}
          >
            <Compass
              size={22}
              color={green}
              strokeWidth={2.1}
            />
          </View>

          <View
            style={styles.discoveryContent}
          >
            <Text
              style={[
                styles.discoveryTitle,
                { color: text },
              ]}
            >
              Découvrez autour de vous
            </Text>

            <Text
              style={[
                styles.discoveryText,
                { color: secondary },
              ]}
            >
              Explorez les produits, boutiques et
              catégories disponibles près de vous.
            </Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={goToNearby}
            style={[
              styles.discoveryButton,
              { backgroundColor: green },
            ]}
          >
            <ChevronRight
              size={19}
              color="#FFFFFF"
            />
          </TouchableOpacity>
        </View>

        {/* =====================================================
            LOCATION CARD
            ===================================================== */}

        {!locationDetected && (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={goToNearby}
            style={[
              styles.locationCard,
              {
                backgroundColor: card,
                borderColor: border,
              },
            ]}
          >
            <View
              style={[
                styles.locationIcon,
                {
                  backgroundColor: dark
                    ? "rgba(34,197,94,0.10)"
                    : "#F0FDF4",
                },
              ]}
            >
              <MapPin
                size={22}
                color={green}
                strokeWidth={2.1}
              />
            </View>

            <View
              style={styles.locationContent}
            >
              <Text
                style={[
                  styles.locationTitle,
                  { color: text },
                ]}
              >
                Explorer autour de moi
              </Text>

              <Text
                style={[
                  styles.locationDescription,
                  { color: secondary },
                ]}
              >
                Active la détection pour voir les
                boutiques proches de ta position.
              </Text>
            </View>

            <ChevronRight
              size={20}
              color={secondary}
            />
          </TouchableOpacity>
        )}

        {/* =====================================================
            ACTIONS RAPIDES
            ===================================================== */}

        <View
          style={styles.quickHeader}
        >
          <View>
            <Text
              style={[
                styles.sectionTitle,
                { color: text },
              ]}
            >
              Accès rapide
            </Text>

            <Text
              style={[
                styles.quickHeaderText,
                { color: secondary },
              ]}
            >
              Accédez directement à l'essentiel
            </Text>
          </View>
        </View>

        <View style={styles.quickGrid}>
          {/* PRODUITS */}

          <TouchableOpacity
            activeOpacity={0.82}
            onPress={goToSearch}
            style={[
              styles.quickCard,
              {
                backgroundColor: card,
                borderColor: border,
              },
            ]}
          >
            <View
              style={[
                styles.quickIcon,
                {
                  backgroundColor: dark
                    ? "rgba(37,99,235,0.12)"
                    : "#EFF6FF",
                },
              ]}
            >
              <ShoppingBag
                size={21}
                color={blue}
                strokeWidth={2}
              />
            </View>

            <View
              style={styles.quickTextBlock}
            >
              <Text
                style={[
                  styles.quickTitle,
                  { color: text },
                ]}
              >
                Produits
              </Text>

              <Text
                style={[
                  styles.quickDescription,
                  { color: secondary },
                ]}
              >
                Trouver un produit
              </Text>
            </View>

            <ChevronRight
              size={17}
              color={secondary}
            />
          </TouchableOpacity>

          {/* BOUTIQUES */}

          <TouchableOpacity
            activeOpacity={0.82}
            onPress={() =>
              router.push("/stores")
            }
            style={[
              styles.quickCard,
              {
                backgroundColor: card,
                borderColor: border,
              },
            ]}
          >
            <View
              style={[
                styles.quickIcon,
                {
                  backgroundColor: dark
                    ? "rgba(34,197,94,0.10)"
                    : "#F0FDF4",
                },
              ]}
            >
              <Store
                size={21}
                color={green}
                strokeWidth={2}
              />
            </View>

            <View
              style={styles.quickTextBlock}
            >
              <Text
                style={[
                  styles.quickTitle,
                  { color: text },
                ]}
              >
                Boutiques
              </Text>

              <Text
                style={[
                  styles.quickDescription,
                  { color: secondary },
                ]}
              >
                Explorer les boutiques
              </Text>
            </View>

            <ChevronRight
              size={17}
              color={secondary}
            />
          </TouchableOpacity>

          {/* FAVORIS */}

         <TouchableOpacity
  activeOpacity={0.82}
  onPress={() =>
    router.push("/favorites")
  }
            style={[
              styles.quickCard,
              {
                backgroundColor: card,
                borderColor: border,
              },
            ]}
          >
            <View
              style={[
                styles.quickIcon,
                {
                  backgroundColor: dark
                    ? "rgba(239,68,68,0.10)"
                    : "#FEF2F2",
                },
              ]}
            >
              <Heart
                size={21}
                color="#EF4444"
                strokeWidth={2}
              />
            </View>

            <View
              style={styles.quickTextBlock}
            >
              <Text
                style={[
                  styles.quickTitle,
                  { color: text },
                ]}
              >
                Favoris
              </Text>

              <Text
                style={[
                  styles.quickDescription,
                  { color: secondary },
                ]}
              >
                Voir mes favoris
              </Text>
            </View>

            <ChevronRight
              size={17}
              color={secondary}
            />
          </TouchableOpacity>

          {/* RADAR */}

          <TouchableOpacity
            activeOpacity={0.82}
            onPress={() => {
              pulse1.setValue(0);
              pulse2.setValue(0);
              pulse3.setValue(0);

              if (locationDetected) {
                findNearbyStores();
              }
            }}
            style={[
              styles.quickCard,
              {
                backgroundColor: card,
                borderColor: border,
              },
            ]}
          >
            <View
              style={[
                styles.quickIcon,
                {
                  backgroundColor: dark
                    ? "rgba(37,99,235,0.12)"
                    : "#EFF6FF",
                },
              ]}
            >
              <RotateCcw
                size={21}
                color={blue}
                strokeWidth={2}
              />
            </View>

            <View
              style={styles.quickTextBlock}
            >
              <Text
                style={[
                  styles.quickTitle,
                  { color: text },
                ]}
              >
                Actualiser
              </Text>

              <Text
                style={[
                  styles.quickDescription,
                  { color: secondary },
                ]}
              >
                Relancer le Radar
              </Text>
            </View>

            <ChevronRight
              size={17}
              color={secondary}
            />
          </TouchableOpacity>
        </View>

        <View style={{ height: 32 }} />
      </ScrollView>
    </View>
  );
}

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
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 18,
  },

  headerText: {
    flex: 1,
    paddingRight: 12,
  },

  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 9,
  },

  brandDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: 7,
  },

  brand: {
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1.7,
  },

  title: {
    fontSize: 30,
    fontWeight: "900",
    lineHeight: 34,
    letterSpacing: -0.7,
  },

  subtitle: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: 9,
  },

  headerLocationButton: {
    width: 46,
    height: 46,
    borderRadius: 15,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  /* ==========================================================
     SEARCH
     ========================================================== */

  searchBox: {
    minHeight: 64,
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 23,
  },

  searchIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    justifyContent: "center",
    alignItems: "center",
  },

  searchContent: {
    flex: 1,
    marginLeft: 11,
  },

  searchText: {
    fontSize: 14,
    fontWeight: "800",
    marginBottom: 2,
  },

  searchHint: {
    fontSize: 11,
  },

  /* ==========================================================
     RADAR INTRO
     ========================================================== */

  radarIntro: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
    paddingHorizontal: 2,
  },

  radarTitle: {
    fontSize: 18,
    fontWeight: "900",
  },

  radarDescription: {
    fontSize: 11,
    marginTop: 3,
  },

  liveBadge: {
    height: 29,
    borderRadius: 15,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
  },

  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },

  liveText: {
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.8,
  },

  /* ==========================================================
     RADAR
     ========================================================== */

  radarContainer: {
    alignSelf: "center",
    position: "relative",
    marginTop: 1,
    marginBottom: 3,
  },

  radarBackground: {
    position: "absolute",
    borderRadius: 999,
    borderWidth: 1,
  },

  circle: {
    position: "absolute",
    borderWidth: 1,
    borderRadius: 999,
  },

  pulse: {
    position: "absolute",
    borderWidth: 2,
    borderRadius: 999,
  },

  sweep: {
    position: "absolute",
    width: 2,
    transformOrigin: "bottom",
  },

  categoryPosition: {
    position: "absolute",
    width: 68,
    alignItems: "center",
    zIndex: 10,
  },

  categoryCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  categoryText: {
    fontSize: 9,
    fontWeight: "800",
    marginTop: 4,
    paddingHorizontal: 3,
    textAlign: "center",
  },

  centerPerson: {
    position: "absolute",
    left: CENTER - 44,
    top: CENTER - 44,
    width: 88,
    height: 88,
    borderRadius: 44,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 20,
    elevation: 9,
    shadowOpacity: 0.23,
    shadowRadius: 13,
    shadowOffset: {
      width: 0,
      height: 5,
    },
  },

  centerInner: {
    width: 45,
    height: 45,
    borderRadius: 23,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.14)",
  },

  centerText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "900",
    marginTop: 2,
  },

  /* ==========================================================
     RADAR ACTION
     ========================================================== */

  radarAction: {
    minHeight: 72,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    marginBottom: 22,
  },

  radarActionIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },

  radarActionContent: {
    flex: 1,
    marginLeft: 11,
    marginRight: 8,
  },

  radarActionTitle: {
    fontSize: 13,
    fontWeight: "900",
    marginBottom: 3,
  },

  radarActionText: {
    fontSize: 10,
    lineHeight: 15,
  },

  /* ==========================================================
     NEARBY
     ========================================================== */

  nearbySection: {
    marginTop: 8,
    marginBottom: 22,
  },

  nearbySectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },

  nearbyTitleContainer: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },

  nearbyTitleIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: "900",
  },

  nearbySubtitle: {
    fontSize: 10,
    marginTop: 3,
  },

  countBadge: {
    minWidth: 32,
    height: 29,
    borderRadius: 15,
    paddingHorizontal: 9,
    justifyContent: "center",
    alignItems: "center",
  },

  countBadgeText: {
    fontSize: 11,
    fontWeight: "900",
  },

  storeCard: {
    minHeight: 88,
    borderRadius: 17,
    borderWidth: 1,
    marginBottom: 9,
    padding: 9,
    flexDirection: "row",
    alignItems: "center",
  },

  storeRank: {
    width: 25,
    height: 25,
    borderRadius: 9,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 7,
  },

  storeRankText: {
    fontSize: 10,
    fontWeight: "900",
  },

  storeImageContainer: {
    width: 56,
    height: 56,
    borderRadius: 16,
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },

  storeImage: {
    width: "100%",
    height: "100%",
  },

  storeInfo: {
    flex: 1,
    minWidth: 0,
  },

  storeName: {
    fontSize: 13,
    fontWeight: "900",
    marginBottom: 5,
  },

  activeRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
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

  storeLocationRow: {
    flexDirection: "row",
    alignItems: "center",
    minWidth: 0,
  },

  storeLocation: {
    flex: 1,
    fontSize: 9,
    marginLeft: 4,
  },

  distanceContainer: {
    alignItems: "flex-end",
    justifyContent: "center",
    marginLeft: 6,
    minWidth: 51,
  },

  distance: {
    fontSize: 10,
    fontWeight: "900",
    textAlign: "right",
    marginBottom: 4,
  },

  /* ==========================================================
     LOADING
     ========================================================== */

  nearbyLoadingCard: {
    minHeight: 82,
    borderRadius: 18,
    borderWidth: 1,
    padding: 13,
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    marginBottom: 22,
  },

  loadingIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },

  nearbyLoadingContent: {
    flex: 1,
    marginLeft: 11,
  },

  nearbyLoadingTitle: {
    fontSize: 13,
    fontWeight: "900",
    marginBottom: 4,
  },

  nearbyLoadingText: {
    fontSize: 10,
    lineHeight: 15,
  },

  /* ==========================================================
     EMPTY
     ========================================================== */

  emptyNearby: {
    minHeight: 165,
    borderRadius: 18,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 21,
  },

  emptyNearbyIcon: {
    width: 51,
    height: 51,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },

  emptyNearbyTitle: {
    fontSize: 13,
    fontWeight: "900",
    textAlign: "center",
    marginBottom: 6,
  },

  emptyNearbyText: {
    fontSize: 10,
    lineHeight: 16,
    textAlign: "center",
    maxWidth: 290,
  },

  /* ==========================================================
     DISCOVERY
     ========================================================== */

  discoveryCard: {
    minHeight: 91,
    borderRadius: 20,
    borderWidth: 1,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 17,
  },

  discoveryIcon: {
    width: 45,
    height: 45,
    borderRadius: 15,
    justifyContent: "center",
    alignItems: "center",
  },

  discoveryContent: {
    flex: 1,
    marginLeft: 11,
    marginRight: 8,
  },

  discoveryTitle: {
    fontSize: 13,
    fontWeight: "900",
    marginBottom: 4,
  },

  discoveryText: {
    fontSize: 10,
    lineHeight: 15,
  },

  discoveryButton: {
    width: 35,
    height: 35,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },

  /* ==========================================================
     LOCATION
     ========================================================== */

  locationCard: {
    minHeight: 81,
    borderRadius: 18,
    borderWidth: 1,
    padding: 13,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 22,
  },

  locationIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 11,
  },

  locationContent: {
    flex: 1,
  },

  locationTitle: {
    fontSize: 14,
    fontWeight: "900",
    marginBottom: 4,
  },

  locationDescription: {
    fontSize: 10,
    lineHeight: 15,
  },

  /* ==========================================================
     QUICK ACTIONS
     ========================================================== */

  quickHeader: {
    marginBottom: 11,
  },

  quickHeaderText: {
    fontSize: 10,
    marginTop: 3,
  },

  quickGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },

  quickCard: {
    width: "48.3%",
    minHeight: 112,
    borderRadius: 18,
    borderWidth: 1,
    padding: 12,
    marginBottom: 11,
  },

  quickIcon: {
    width: 41,
    height: 41,
    borderRadius: 13,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },

  quickTextBlock: {
    flex: 1,
  },

  quickTitle: {
    fontSize: 13,
    fontWeight: "900",
    marginBottom: 3,
  },

  quickDescription: {
    fontSize: 10,
    lineHeight: 14,
  },
});