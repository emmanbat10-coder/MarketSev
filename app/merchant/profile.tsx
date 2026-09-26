import React, {
  useCallback,
  useState,
} from "react";

import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
} from "react-native";

import {
  router,
  useFocusEffect,
} from "expo-router";

import * as Location from "expo-location";

import {
  LogOut,
  FileText,
  Info,
  HelpCircle,
  Shield,
  ChevronRight,
  AlertTriangle,
  Calendar,
  Store,
  MapPin,
  Navigation,
} from "lucide-react-native";

import {
  supabase,
} from "../../services/supabase";

import {
  Colors,
} from "../../constants/colors";

import {
  Spacing,
} from "../../constants/spacing";

import {
  useTheme,
} from "../../lib/settings/ThemeContext";

import ProfileHeader from "../../components/merchant/ProfileHeader";
import StatisticsCard from "../../components/merchant/StatisticsCard";
import QuickActions from "../../components/merchant/QuickActions";
import SubscriptionCard from "../../components/merchant/SubscriptionCard";
import MenuItem from "../../components/merchant/MenuItem";


export default function MerchantProfile() {

  // =====================================================
  // ÉTATS
  // =====================================================

  const [loading, setLoading] =
    useState(true);

  const [store, setStore] =
    useState<any>(null);

  const [productsCount, setProductsCount] =
    useState(0);

  const [favoritesCount, setFavoritesCount] =
    useState(0);

  const [loggingOut, setLoggingOut] =
    useState(false);

  const [locationLoading, setLocationLoading] =
    useState(false);


  // =====================================================
  // THÈME
  // =====================================================

  const {
    darkMode,
  } = useTheme();


  // =====================================================
  // CHARGEMENT AUTOMATIQUE
  // =====================================================

  useFocusEffect(
    useCallback(() => {

      loadData();

    }, [])
  );


  // =====================================================
  // CHARGER LES DONNÉES
  // =====================================================

  async function loadData() {

    try {

      setLoading(true);

      // =================================================
      // SESSION
      // =================================================

      const {
        data: {
          session,
        },
        error: sessionError,
      } =
        await supabase.auth.getSession();


      if (sessionError) {

        console.log(
          "Erreur session :",
          sessionError.message
        );

        return;

      }


      if (!session) {

        console.log(
          "Aucune session utilisateur."
        );

        setStore(null);

        return;

      }


      const userId =
        session.user.id;


      console.log(
        "Utilisateur connecté :",
        userId
      );


      // =================================================
      // BOUTIQUE
      // =================================================

      const {
        data: storeData,
        error: storeError,
      } =
        await supabase
          .from("stores")
          .select("*")
          .eq(
            "user_id",
            userId
          )
          .maybeSingle();


      if (storeError) {

        console.log(
          "Erreur boutique :",
          storeError
        );

        setStore(null);

      }


      if (storeData) {

        console.log(
          "Boutique trouvée :",
          storeData
        );

        console.log(
          "STATUT SUSPENSION :",
          storeData.is_suspended
        );

        console.log(
          "MOTIF SUSPENSION :",
          storeData.suspension_reason
        );

        setStore(
          storeData
        );

      } else {

        console.log(
          "Aucune boutique trouvée."
        );

        setStore(null);

      }


      // =================================================
      // PRODUITS
      // =================================================

      const {
        count: productCount,
        error: productError,
      } =
        await supabase
          .from("products")
          .select(
            "*",
            {
              count: "exact",
              head: true,
            }
          )
          .eq(
            "merchant_id",
            userId
          );


      if (productError) {

        console.log(
          "Erreur produits :",
          productError
        );

      }


      setProductsCount(
        productCount || 0
      );


      // =================================================
      // FAVORIS
      // =================================================

      setFavoritesCount(0);

    }

    catch (error) {

      console.log(
        "Erreur chargement profil :",
        error
      );

    }

    finally {

      setLoading(false);

    }

  }


  // =====================================================
  // LOCALISER MA BOUTIQUE
  // =====================================================

  async function localiserBoutique() {

    if (locationLoading) {

      return;

    }


    if (!store?.id) {

      Alert.alert(
        "Boutique introuvable",
        "Impossible de localiser votre boutique car son identifiant est introuvable."
      );

      return;

    }


    try {

      setLocationLoading(true);


      // =================================================
      // VÉRIFIER SI LE GPS DU TÉLÉPHONE EST ACTIVÉ
      // =================================================

      const servicesEnabled =
        await Location.hasServicesEnabledAsync();


      if (!servicesEnabled) {

        Alert.alert(
          "Localisation désactivée",
          "Activez la localisation de votre téléphone puis réessayez."
        );

        return;

      }


      // =================================================
      // DEMANDER L'AUTORISATION
      // =================================================

      const {
        status,
      } =
        await Location.requestForegroundPermissionsAsync();


      if (status !== "granted") {

        Alert.alert(
          "Autorisation nécessaire",
          "MarketSev a besoin de votre position pour enregistrer l'emplacement de votre boutique. Vous pouvez autoriser la localisation dans les paramètres de votre téléphone."
        );

        return;

      }


      // =================================================
      // RÉCUPÉRER LA POSITION ACTUELLE
      // =================================================

      const location =
        await Location.getCurrentPositionAsync({
          accuracy:
            Location.Accuracy.High,
        });


      const latitude =
        location.coords.latitude;

      const longitude =
        location.coords.longitude;


      // =================================================
      // ENREGISTRER LA POSITION
      // =================================================

      const {
        error,
      } =
        await supabase
          .from("stores")
          .update({

            latitude:
              latitude,

            longitude:
              longitude,

          })
          .eq(
            "id",
            store.id
          );


      if (error) {

        console.log(
          "Erreur enregistrement position :",
          error
        );

        Alert.alert(
          "Erreur",
          "Impossible d'enregistrer la position de votre boutique. Veuillez réessayer."
        );

        return;

      }


      // =================================================
      // METTRE À JOUR LA BOUTIQUE LOCALEMENT
      // =================================================

      setStore(
        (currentStore: any) => ({
          ...currentStore,

          latitude:
            latitude,

          longitude:
            longitude,

        })
      );


      // =================================================
      // SUCCÈS
      // =================================================

      Alert.alert(
        "Boutique localisée",
        "La position de votre boutique a été enregistrée avec succès. MarketSev pourra maintenant proposer votre boutique aux clients qui se trouvent à proximité."
      );

    }

    catch (error: any) {

      console.log(
        "Erreur localisation boutique :",
        error
      );

      Alert.alert(
        "Erreur de localisation",
        error?.message ||
          "Impossible de récupérer votre position actuelle. Vérifiez que la localisation de votre téléphone est activée puis réessayez."
      );

    }

    finally {

      setLocationLoading(false);

    }

  }


  // =====================================================
  // OUVRIR MA BOUTIQUE
  // =====================================================

  function openMyStore() {

    if (!store) {

      Alert.alert(
        "Ma boutique",
        "Votre boutique est introuvable."
      );

      return;

    }


    if (!store.id) {

      Alert.alert(
        "Ma boutique",
        "L'identifiant de votre boutique est introuvable."
      );

      return;

    }


    router.push({

      pathname:
        "/store/[id]",

      params: {
        id: String(store.id),
      },

    });

  }


  // =====================================================
  // DÉCONNEXION
  // =====================================================

  function confirmLogout() {

    Alert.alert(

      "Déconnexion",

      "Voulez-vous vraiment vous déconnecter ?",

      [

        {
          text:
            "Annuler",

          style:
            "cancel",
        },

        {
          text:
            "Se déconnecter",

          style:
            "destructive",

          onPress:
            handleLogout,
        },

      ],

      {
        cancelable:
          true,
      }

    );

  }


  // =====================================================
  // EFFECTUER LA DÉCONNEXION
  // =====================================================

  async function handleLogout() {

    if (loggingOut) {

      return;

    }


    try {

      setLoggingOut(true);


      const {
        error,
      } =
        await supabase.auth.signOut();


      if (error) {

        console.log(
          "ERREUR DÉCONNEXION :",
          error
        );

        setLoggingOut(false);

        Alert.alert(
          "Erreur",
          "Impossible de vous déconnecter. Veuillez réessayer."
        );

        return;

      }


      router.replace(
        "/auth/login"
      );

    }

    catch (error: any) {

      console.log(
        "ERREUR DÉCONNEXION :",
        error
      );

      setLoggingOut(false);

      Alert.alert(
        "Erreur",
        error?.message ||
          "Une erreur est survenue pendant la déconnexion."
      );

    }

  }


  // =====================================================
  // CONDITIONS
  // =====================================================

  function showTerms() {

    router.push(
      "/merchant/terms"
    );

  }


  // =====================================================
  // CONFIDENTIALITÉ
  // =====================================================

  function showPrivacy() {

    router.push(
      "/merchant/privacy"
    );

  }


  // =====================================================
  // À PROPOS
  // =====================================================

  function showAbout() {

    router.push(
      "/merchant/about"
    );

  }


  // =====================================================
  // AIDE
  // =====================================================

  function showHelp() {

    router.push(
      "/merchant/help"
    );

  }


  // =====================================================
  // FORMAT DATE
  // =====================================================

  function formatDate(
    date?: string
  ) {

    if (!date) {

      return "Date inconnue";

    }


    const parsed =
      new Date(date);


    if (
      Number.isNaN(
        parsed.getTime()
      )
    ) {

      return "Date inconnue";

    }


    return parsed.toLocaleDateString(
      "fr-FR",
      {
        day: "2-digit",
        month: "long",
        year: "numeric",
      }
    );

  }


  // =====================================================
  // CHARGEMENT
  // =====================================================

  if (loading) {

    return (

      <View
        style={[
          styles.center,
          {
            backgroundColor:
              darkMode
                ? "#0F172A"
                : Colors.background,
          },
        ]}
      >

        <ActivityIndicator
          size="large"
          color={Colors.primary}
        />

        <Text
          style={[
            styles.loadingText,
            {
              color:
                darkMode
                  ? "#94A3B8"
                  : Colors.textSecondary,
            },
          ]}
        >
          Chargement du profil...
        </Text>

      </View>

    );

  }


  // =====================================================
  // COULEURS
  // =====================================================

  const backgroundColor =
    darkMode
      ? "#0F172A"
      : Colors.background;


  const secondaryTextColor =
    darkMode
      ? "#94A3B8"
      : Colors.textSecondary;


  // =====================================================
  // IMPORTANT :
  // VÉRIFICATION DE LA SUSPENSION
  // =====================================================

  const isSuspended =
    store?.is_suspended === true;


  // =====================================================
  // POSITION ENREGISTRÉE
  // =====================================================

  const hasLocation =
    store?.latitude !== null &&
    store?.latitude !== undefined &&
    store?.longitude !== null &&
    store?.longitude !== undefined;


  // =====================================================
  // ÉCRAN
  // =====================================================

  return (

    <ScrollView

      contentContainerStyle={[
        styles.container,
        {
          backgroundColor,
        },
      ]}

      showsVerticalScrollIndicator={
        false
      }

    >

      {/* =================================================
          PROFIL
          ================================================= */}

      <ProfileHeader

        store={store}

        onEdit={() => {

          router.push(
            "/merchant/edit-profile"
          );

        }}

      />


      {/* =================================================
          LOCALISATION DE LA BOUTIQUE
          ================================================= */}

      <View
        style={[
          styles.locationCard,
          {
            backgroundColor:
              darkMode
                ? "#111827"
                : "#FFFFFF",

            borderColor:
              darkMode
                ? "#1E293B"
                : "#E2E8F0",
          },
        ]}
      >

        <View
          style={
            styles.locationHeader
          }
        >

          <View
            style={[
              styles.locationIconBox,
              {
                backgroundColor:
                  hasLocation
                    ? darkMode
                      ? "#14532D"
                      : "#DCFCE7"
                    : darkMode
                      ? "#1E3A8A"
                      : "#DBEAFE",
              },
            ]}
          >

            {hasLocation ? (

              <Navigation
                size={22}
                color={
                  Colors.primary
                }
              />

            ) : (

              <MapPin
                size={22}
                color="#2563EB"
              />

            )}

          </View>


          <View
            style={
              styles.locationHeaderText
            }
          >

            <Text
              style={[
                styles.locationTitle,
                {
                  color:
                    darkMode
                      ? "#FFFFFF"
                      : Colors.text,
                },
              ]}
            >
              Localisation de ma boutique
            </Text>


            <Text
              style={[
                styles.locationStatus,
                {
                  color:
                    hasLocation
                      ? Colors.primary
                      : secondaryTextColor,
                },
              ]}
            >
              {hasLocation
                ? "Position enregistrée"
                : "Position non encore enregistrée"}
            </Text>

          </View>

        </View>


        {/* =================================================
            MESSAGE IMPORTANT
            ================================================= */}

        <View
          style={[
            styles.locationInfo,
            {
              backgroundColor:
                darkMode
                  ? "#172554"
                  : "#EFF6FF",

              borderColor:
                darkMode
                  ? "#1E40AF"
                  : "#BFDBFE",
            },
          ]}
        >

          <MapPin
            size={16}
            color="#2563EB"
          />

          <Text
            style={[
              styles.locationInfoText,
              {
                color:
                  darkMode
                    ? "#BFDBFE"
                    : "#1E40AF",
              },
            ]}
          >
            Utilisez cette fonctionnalité uniquement
            lorsque vous êtes actuellement dans votre
            boutique. MarketSev utilisera votre position
            actuelle comme emplacement de votre boutique.
          </Text>

        </View>


        {/* =================================================
            BOUTON LOCALISATION
            ================================================= */}

        <TouchableOpacity

          style={[
            styles.locationButton,
            {
              backgroundColor:
                locationLoading
                  ? darkMode
                    ? "#166534"
                    : "#86EFAC"
                  : Colors.primary,
            },
          ]}

          activeOpacity={0.8}

          onPress={
            localiserBoutique
          }

          disabled={
            locationLoading
          }

        >

          {locationLoading ? (

            <ActivityIndicator
              size="small"
              color="#FFFFFF"
            />

          ) : (

            <Navigation
              size={19}
              color="#FFFFFF"
            />

          )}


          <Text
            style={
              styles.locationButtonText
            }
          >
            {locationLoading
              ? "Localisation..."
              : hasLocation
                ? "Actualiser ma position"
                : "Localiser ma boutique"}
          </Text>

        </TouchableOpacity>

      </View>


      {/* =================================================
          CARTE BOUTIQUE SUSPENDUE
          ================================================= */}

      {isSuspended && (

        <View
          style={[
            styles.suspendedCard,
            {
              backgroundColor:
                darkMode
                  ? "#451A1A"
                  : "#FFF7F7",

              borderColor:
                darkMode
                  ? "#991B1B"
                  : "#FECACA",
            },
          ]}
        >

          {/* EN-TÊTE */}

          <View
            style={
              styles.suspendedHeader
            }
          >

            <View
              style={[
                styles.suspendedIcon,
                {
                  backgroundColor:
                    darkMode
                      ? "#7F1D1D"
                      : "#FEE2E2",
                },
              ]}
            >

              <AlertTriangle
                size={25}
                color="#DC2626"
              />

            </View>


            <View
              style={
                styles.suspendedHeaderText
              }
            >

              <Text
                style={[
                  styles.suspendedTitle,
                  {
                    color:
                      darkMode
                        ? "#FCA5A5"
                        : "#B91C1C",
                  },
                ]}
              >
                Boutique suspendue
              </Text>


              <Text
                style={[
                  styles.suspendedSubtitle,
                  {
                    color:
                      darkMode
                        ? "#FECACA"
                        : "#7F1D1D",
                  },
                ]}
              >
                Votre boutique est actuellement
                suspendue.
              </Text>

            </View>

          </View>


          {/* SÉPARATEUR */}

          <View
            style={[
              styles.suspendedSeparator,
              {
                backgroundColor:
                  darkMode
                    ? "#7F1D1D"
                    : "#FECACA",
              },
            ]}
          />


          {/* MESSAGE */}

          <Text
            style={[
              styles.suspendedMessage,
              {
                color:
                  darkMode
                    ? "#FECACA"
                    : "#475569",
              },
            ]}
          >
            Votre boutique n'est actuellement
            pas visible par les clients.
            Certaines fonctionnalités peuvent
            également être indisponibles pendant
            la suspension de votre boutique.
          </Text>


          {/* MOTIF */}

          <View
            style={[
              styles.reasonBox,
              {
                backgroundColor:
                  darkMode
                    ? "#5B2020"
                    : "#FFFFFF",
              },
            ]}
          >

            <View
              style={
                styles.reasonHeader
              }
            >

              <Store
                size={17}
                color="#DC2626"
              />

              <Text
                style={[
                  styles.reasonLabel,
                  {
                    color:
                      darkMode
                        ? "#FCA5A5"
                        : "#991B1B",
                  },
                ]}
              >
                Motif de la suspension
              </Text>

            </View>


            <Text
              style={[
                styles.reasonText,
                {
                  color:
                    darkMode
                      ? "#FEE2E2"
                      : "#334155",
                },
              ]}
            >
              {store?.suspension_reason ||
                "Aucun motif précisé par l'administration."}
            </Text>

          </View>


          {/* DATE */}

          {store?.suspended_at && (

            <View
              style={
                styles.suspendedDate
              }
            >

              <Calendar
                size={16}
                color={
                  darkMode
                    ? "#FCA5A5"
                    : "#64748B"
                }
              />

              <Text
                style={[
                  styles.suspendedDateText,
                  {
                    color:
                      darkMode
                        ? "#CBD5E1"
                        : "#64748B",
                  },
                ]}
              >
                Suspendue le{" "}
                {formatDate(
                  store.suspended_at
                )}
              </Text>

            </View>

          )}


          {/* CONTACT ADMIN */}

          <View
            style={[
              styles.contactAdminBox,
              {
                backgroundColor:
                  darkMode
                    ? "#7F1D1D"
                    : "#FEE2E2",
              },
            ]}
          >

            <Text
              style={[
                styles.contactAdminText,
                {
                  color:
                    darkMode
                      ? "#FEE2E2"
                      : "#991B1B",
                },
              ]}
            >
              Pour obtenir des informations ou
              demander la réactivation de votre
              boutique, veuillez contacter
              l'administration de MarketSev.
            </Text>

          </View>

        </View>

      )}


      {/* =================================================
          STATISTIQUES
          ================================================= */}

      <StatisticsCard

        products={
          productsCount
        }

        favorites={
          favoritesCount
        }

      />


      {/* =================================================
          ACTIONS RAPIDES
          ================================================= */}

      <QuickActions

        onAddProduct={() => {

          if (isSuspended) {

            Alert.alert(
              "Boutique suspendue",
              "Vous ne pouvez pas ajouter de produit pendant la suspension de votre boutique."
            );

            return;

          }

          router.push(
            "/merchant/add-product"
          );

        }}

        onProducts={() => {

          router.push(
            "/merchant/products"
          );

        }}

        onStore={
          openMyStore
        }

      />


      {/* =================================================
          ABONNEMENT
          ================================================= */}

      <SubscriptionCard

        onPress={() => {

          router.push(
            "/merchant/subscription"
          );

        }}

      />


      {/* =================================================
          PARAMÈTRES
          ================================================= */}

      <View
        style={
          styles.settingsContainer
        }
      >

        <Text
          style={[
            styles.settingsTitle,
            {
              color:
                darkMode
                  ? "#FFFFFF"
                  : Colors.text,
            },
          ]}
        >
          Paramètres
        </Text>


        {/* CONDITIONS */}

        <MenuItem

          title="Conditions d'utilisation"

          icon={
            <FileText
              size={22}
              color={
                Colors.primary
              }
            />
          }

          onPress={
            showTerms
          }

        />


        {/* CONFIDENTIALITÉ */}

        <MenuItem

          title="Confidentialité et données"

          icon={
            <Shield
              size={22}
              color={
                Colors.primary
              }
            />
          }

          onPress={
            showPrivacy
          }

        />


        {/* À PROPOS */}

        <MenuItem

          title="À propos de MarketSev"

          icon={
            <Info
              size={22}
              color={
                Colors.primary
              }
            />
          }

          onPress={
            showAbout
          }

        />


        {/* AIDE */}

        <MenuItem

          title="Aide"

          icon={
            <HelpCircle
              size={22}
              color={
                Colors.primary
              }
            />
          }

          onPress={
            showHelp
          }

        />

      </View>


      {/* =================================================
          DÉCONNEXION
          ================================================= */}

      <TouchableOpacity

        style={[
          styles.logoutButton,
          {
            backgroundColor:
              darkMode
                ? "#7F1D1D"
                : "#FEE2E2",
          },
        ]}

        activeOpacity={0.7}

        onPress={
          confirmLogout
        }

        disabled={
          loggingOut
        }

      >

        <View
          style={
            styles.logoutLeft
          }
        >

          <View
            style={[
              styles.logoutIconBox,
              {
                backgroundColor:
                  darkMode
                    ? "#991B1B"
                    : "#FFFFFF",
              },
            ]}
          >

            {loggingOut ? (

              <ActivityIndicator
                size="small"
                color={
                  Colors.danger
                }
              />

            ) : (

              <LogOut
                size={22}
                color={
                  Colors.danger
                }
              />

            )}

          </View>


          <Text
            style={[
              styles.logoutText,
              {
                color:
                  Colors.danger,
              },
            ]}
          >

            {loggingOut
              ? "Déconnexion..."
              : "Déconnexion"}

          </Text>

        </View>


        {!loggingOut && (

          <ChevronRight
            size={22}
            color={
              Colors.danger
            }
          />

        )}

      </TouchableOpacity>


      {/* =================================================
          VERSION
          ================================================= */}

      <Text
        style={[
          styles.version,
          {
            color:
              secondaryTextColor,
          },
        ]}
      >
        Version 1.0.0
      </Text>


    </ScrollView>

  );

}


// =======================================================
// STYLES
// =======================================================

const styles =
  StyleSheet.create({

    // ===================================================
    // CONTAINER
    // ===================================================

    container: {

      flexGrow: 1,

      padding:
        Spacing.screen,

      paddingBottom:
        40,

    },


    // ===================================================
    // CENTER
    // ===================================================

    center: {

      flex: 1,

      justifyContent:
        "center",

      alignItems:
        "center",

    },


    loadingText: {

      marginTop:
        12,

      fontSize:
        15,

    },


    // ===================================================
    // LOCALISATION
    // ===================================================

    locationCard: {

      marginTop:
        18,

      borderWidth:
        1,

      borderRadius:
        20,

      padding:
        16,

      shadowColor:
        "#000000",

      shadowOffset: {
        width: 0,
        height: 2,
      },

      shadowOpacity:
        0.05,

      shadowRadius:
        7,

      elevation:
        2,

    },


    locationHeader: {

      flexDirection:
        "row",

      alignItems:
        "center",

    },


    locationIconBox: {

      width:
        48,

      height:
        48,

      borderRadius:
        15,

      justifyContent:
        "center",

      alignItems:
        "center",

    },


    locationHeaderText: {

      flex: 1,

      marginLeft:
        12,

    },


    locationTitle: {

      fontSize:
        16,

      fontWeight:
        "800",

    },


    locationStatus: {

      fontSize:
        12,

      marginTop:
        4,

      fontWeight:
        "600",

    },


    locationInfo: {

      flexDirection:
        "row",

      alignItems:
        "flex-start",

      marginTop:
        14,

      padding:
        11,

      borderRadius:
        13,

      borderWidth:
        1,

    },


    locationInfoText: {

      flex: 1,

      marginLeft:
        8,

      fontSize:
        11,

      lineHeight:
        17,

      fontWeight:
        "500",

    },


    locationButton: {

      minHeight:
        50,

      borderRadius:
        14,

      marginTop:
        14,

      flexDirection:
        "row",

      alignItems:
        "center",

      justifyContent:
        "center",

      paddingHorizontal:
        16,

    },


    locationButtonText: {

      color:
        "#FFFFFF",

      fontSize:
        14,

      fontWeight:
        "800",

      marginLeft:
        8,

    },


    // ===================================================
    // CARTE SUSPENSION
    // ===================================================

    suspendedCard: {

      marginTop:
        18,

      marginBottom:
        4,

      borderWidth:
        1,

      borderRadius:
        20,

      padding:
        17,

      shadowColor:
        "#000000",

      shadowOffset: {
        width: 0,
        height: 3,
      },

      shadowOpacity:
        0.08,

      shadowRadius:
        8,

      elevation:
        3,

    },


    suspendedHeader: {

      flexDirection:
        "row",

      alignItems:
        "center",

    },


    suspendedIcon: {

      width:
        50,

      height:
        50,

      borderRadius:
        16,

      justifyContent:
        "center",

      alignItems:
        "center",

    },


    suspendedHeaderText: {

      flex: 1,

      marginLeft:
        13,

    },


    suspendedTitle: {

      fontSize:
        18,

      fontWeight:
        "900",

    },


    suspendedSubtitle: {

      fontSize:
        13,

      marginTop:
        4,

      lineHeight:
        18,

    },


    suspendedSeparator: {

      height:
        1,

      marginVertical:
        15,

    },


    suspendedMessage: {

      fontSize:
        14,

      lineHeight:
        21,

    },


    reasonBox: {

      marginTop:
        14,

      borderRadius:
        14,

      padding:
        13,

    },


    reasonHeader: {

      flexDirection:
        "row",

      alignItems:
        "center",

      marginBottom:
        7,

    },


    reasonLabel: {

      marginLeft:
        7,

      fontSize:
        12,

      fontWeight:
        "800",

    },


    reasonText: {

      fontSize:
        14,

      lineHeight:
        20,

      fontWeight:
        "600",

    },


    suspendedDate: {

      flexDirection:
        "row",

      alignItems:
        "center",

      marginTop:
        13,

    },


    suspendedDateText: {

      marginLeft:
        7,

      fontSize:
        12,

    },


    contactAdminBox: {

      marginTop:
        14,

      borderRadius:
        12,

      padding:
        11,

    },


    contactAdminText: {

      fontSize:
        12,

      lineHeight:
        18,

      fontWeight:
        "600",

    },


    // ===================================================
    // PARAMÈTRES
    // ===================================================

    settingsContainer: {

      marginTop:
        24,

      marginBottom:
        20,

    },


    settingsTitle: {

      fontSize:
        20,

      fontWeight:
        "700",

      marginBottom:
        12,

    },


    // ===================================================
    // DÉCONNEXION
    // ===================================================

    logoutButton: {

      borderRadius:
        18,

      padding:
        Spacing.lg,

      minHeight:
        65,

      flexDirection:
        "row",

      alignItems:
        "center",

      justifyContent:
        "space-between",

      marginBottom:
        Spacing.sm,

    },


    logoutLeft: {

      flexDirection:
        "row",

      alignItems:
        "center",

      flex: 1,

    },


    logoutIconBox: {

      width:
        42,

      height:
        42,

      borderRadius:
        21,

      justifyContent:
        "center",

      alignItems:
        "center",

    },


    logoutText: {

      marginLeft:
        Spacing.md,

      fontSize:
        17,

      fontWeight:
        "800",

    },


    // ===================================================
    // VERSION
    // ===================================================

    version: {

      textAlign:
        "center",

      fontSize:
        12,

      marginTop:
        20,

      marginBottom:
        20,

    },

  });