import React, {
  useCallback,
  useState,
} from "react";

import {
  View,
  ScrollView,
  ActivityIndicator,
  Alert,
  StyleSheet,
  TouchableOpacity,
  Text,
} from "react-native";

import {
  useFocusEffect,
  router,
} from "expo-router";

import * as Location from "expo-location";

import {
  supabase,
} from "../../services/supabase";

import {
  Colors,
} from "../../constants/colors";

import {
  Spacing,
} from "../../constants/spacing";

import ProfileHeader from "./ProfileHeader";
import StatisticsCard from "./StatisticsCard";
import QuickActions from "./QuickActions";
import SubscriptionCard from "./SubscriptionCard";
import SettingsSection from "./SettingsSection";

import {
  LogOut,
  ChevronRight,
  AlertTriangle,
  Calendar,
  ShieldAlert,
  MapPin,
  Navigation,
} from "lucide-react-native";


type MerchantProfileViewProps = {
  onLoggedOut?: () => Promise<void> | void;
};


export default function MerchantProfileView({
  onLoggedOut,
}: MerchantProfileViewProps) {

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

  const [subscription, setSubscription] =
    useState<any>(null);

  const [loggingOut, setLoggingOut] =
    useState(false);

  const [locationLoading, setLocationLoading] =
    useState(false);


  // =====================================================
  // CHARGEMENT À CHAQUE RETOUR SUR LE PROFIL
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
          sessionError
        );

        return;

      }


      // =================================================
      // AUCUNE SESSION
      // =================================================

      if (!session) {

        console.log(
          "Aucune session."
        );

        setStore(null);

        setProductsCount(0);

        setFavoritesCount(0);

        setSubscription(null);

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
          "LATITUDE :",
          storeData.latitude
        );

        console.log(
          "LONGITUDE :",
          storeData.longitude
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


      // =================================================
      // ABONNEMENT
      // =================================================

      if (storeData?.id) {

        const {
          data: subscriptionData,
          error: subscriptionError,
        } =
          await supabase

            .from("subscriptions")

            .select("*")

            .eq(
              "store_id",
              storeData.id
            )

            .maybeSingle();


        if (subscriptionError) {

          console.log(
            "Erreur abonnement :",
            subscriptionError
          );

          setSubscription(null);

        } else {

          setSubscription(
            subscriptionData
          );

        }

      } else {

        setSubscription(null);

      }


    } catch (error) {

      console.log(
        "Erreur chargement profil :",
        error
      );

    } finally {

      setLoading(false);

    }

  }


  // =====================================================
  // LOCALISER LA BOUTIQUE
  // =====================================================

  async function localiserBoutique() {

    if (locationLoading) {

      return;

    }


    if (!store?.id) {

      Alert.alert(
        "Boutique introuvable",
        "Impossible de trouver votre boutique."
      );

      return;

    }


    try {

      setLocationLoading(true);


      // =================================================
      // VÉRIFIER SI LA LOCALISATION DU TÉLÉPHONE EST ACTIVE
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

          "MarketSev a besoin de votre position pour enregistrer l'emplacement de votre boutique. Autorisez la localisation puis réessayez."

        );

        return;

      }


      // =================================================
      // RÉCUPÉRER LA POSITION
      // =================================================

      const position =
        await Location.getCurrentPositionAsync({

          accuracy:
            Location.Accuracy.High,

        });


      const latitude =
        position.coords.latitude;

      const longitude =
        position.coords.longitude;


      console.log(
        "Nouvelle latitude :",
        latitude
      );

      console.log(
        "Nouvelle longitude :",
        longitude
      );


      // =================================================
      // ENREGISTRER DANS SUPABASE
      // =================================================

      const {
        error,
      } =
        await supabase

          .from("stores")

          .update({

            latitude,
            longitude,

          })

          .eq(
            "id",
            store.id
          );


      if (error) {

        console.log(
          "Erreur enregistrement localisation :",
          error
        );

        Alert.alert(

          "Erreur",

          "Impossible d'enregistrer la position de votre boutique. Veuillez réessayer."

        );

        return;

      }


      // =================================================
      // METTRE À JOUR L'ÉTAT LOCAL
      // =================================================

      setStore(
        (currentStore: any) => {

          if (!currentStore) {

            return currentStore;

          }

          return {

            ...currentStore,

            latitude,

            longitude,

          };

        }
      );


      // =================================================
      // CONFIRMATION
      // =================================================

      Alert.alert(

        "Boutique localisée",

        "La position actuelle a été enregistrée comme emplacement de votre boutique."

      );


    } catch (error) {

      console.log(
        "Erreur localisation :",
        error
      );


      Alert.alert(

        "Erreur",

        "Impossible de récupérer votre position. Vérifiez que la localisation de votre téléphone fonctionne correctement."

      );

    } finally {

      setLocationLoading(false);

    }

  }


  // =====================================================
  // BOUTIQUE LOCALISÉE ?
  // =====================================================

  const hasLocation =
    typeof store?.latitude === "number" &&
    typeof store?.longitude === "number";


  // =====================================================
  // BOUTIQUE SUSPENDUE ?
  // =====================================================

  const isSuspended =
    store?.is_suspended === true;


  // =====================================================
  // DATE DE SUSPENSION
  // =====================================================

  function formatSuspensionDate(
    date?: string
  ) {

    if (!date) {

      return null;

    }


    const parsed =
      new Date(date);


    if (
      Number.isNaN(
        parsed.getTime()
      )
    ) {

      return null;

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
  // MODIFIER LE PROFIL
  // =====================================================

  function openEditProfile() {

    router.push(
      "/merchant/edit-profile"
    );

  }


  // =====================================================
  // LANGUE
  // =====================================================

  function openLanguage() {

    Alert.alert(
      "Langue",
      "Le choix de la langue sera disponible prochainement."
    );

  }


  // =====================================================
  // MODE SOMBRE
  // =====================================================

  function openDarkMode() {

    Alert.alert(
      "Mode sombre",
      "Le mode sombre sera disponible prochainement."
    );

  }


  // =====================================================
  // NOTIFICATIONS
  // =====================================================

  function openNotifications() {

    Alert.alert(
      "Notifications",
      "La gestion des notifications sera disponible prochainement."
    );

  }


  // =====================================================
  // AIDE
  // =====================================================

  function openHelp() {

    router.push(
      "/merchant/help"
    );

  }


  // =====================================================
  // CONDITIONS
  // =====================================================

  function openTerms() {

    router.push(
      "/merchant/terms"
    );

  }


  // =====================================================
  // CONFIDENTIALITÉ
  // =====================================================

  function openPrivacy() {

    router.push(
      "/merchant/privacy"
    );

  }


  // =====================================================
  // À PROPOS
  // =====================================================

  function openAbout() {

    router.push(
      "/merchant/about"
    );

  }


  // =====================================================
  // MA BOUTIQUE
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


    // =================================================
    // BOUTIQUE SUSPENDUE
    // =================================================

    if (store.is_suspended === true) {

      Alert.alert(

        "Boutique suspendue",

        "Votre boutique est actuellement suspendue. Elle ne peut pas être consultée publiquement tant qu'elle n'a pas été réactivée par l'administration.",

        [
          {
            text: "Compris",
            style: "default",
          },
        ]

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
  // ABONNEMENT
  // =====================================================

  function openSubscription() {

    router.push(
      "/merchant/subscription"
    );

  }


  // =====================================================
  // AJOUTER UN PRODUIT
  // =====================================================

  function openAddProduct() {

    if (isSuspended) {

      Alert.alert(

        "Boutique suspendue",

        "Vous ne pouvez pas ajouter de produit pendant la suspension de votre boutique.",

        [
          {
            text: "Compris",
            style: "default",
          },
        ]

      );

      return;

    }


    router.push(
      "/merchant/add-product"
    );

  }


  // =====================================================
  // MES PRODUITS
  // =====================================================

  function openProducts() {

    if (isSuspended) {

      Alert.alert(

        "Boutique suspendue",

        "La gestion de vos produits est temporairement désactivée pendant la suspension.",

        [
          {
            text: "Compris",
            style: "default",
          },
        ]

      );

      return;

    }


    router.push(
      "/merchant/products"
    );

  }


  // =====================================================
  // CONFIRMATION DÉCONNEXION
  // =====================================================

  function confirmLogout() {

    if (loggingOut) {

      return;

    }


    Alert.alert(

      "Se déconnecter",

      "Voulez-vous vraiment vous déconnecter de votre compte commerçant ?",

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
            logout,

        },

      ],

      {
        cancelable:
          true,
      }

    );

  }


  // =====================================================
  // DÉCONNEXION
  // =====================================================

  async function logout() {

    if (loggingOut) {

      return;

    }


    try {

      setLoggingOut(true);


      console.log(
        "DÉCONNEXION EN COURS..."
      );


      const {
        error,
      } =
        await supabase.auth.signOut();


      if (error) {

        console.log(
          "Erreur déconnexion :",
          error
        );


        setLoggingOut(false);


        Alert.alert(
          "Erreur",
          "Impossible de se déconnecter. Veuillez réessayer."
        );


        return;

      }


      console.log(
        "DÉCONNEXION RÉUSSIE"
      );


      if (onLoggedOut) {

        await onLoggedOut();

      }


    } catch (error) {

      console.log(
        "Erreur déconnexion :",
        error
      );


      setLoggingOut(false);


      Alert.alert(
        "Erreur",
        "Une erreur est survenue pendant la déconnexion."
      );

    }

  }


  // =====================================================
  // CHARGEMENT
  // =====================================================

  if (loading) {

    return (

      <View
        style={
          styles.center
        }
      >

        <ActivityIndicator
          size="large"
          color={
            Colors.primary
          }
        />

        <Text
          style={
            styles.loadingText
          }
        >
          Chargement de votre profil...
        </Text>

      </View>

    );

  }


  // =====================================================
  // ÉCRAN
  // =====================================================

  return (

    <ScrollView

      contentContainerStyle={
        styles.container
      }

      showsVerticalScrollIndicator={
        false
      }

    >

      {/* =================================================
          EN-TÊTE PROFIL
      ================================================= */}

      <ProfileHeader

        store={
          store
        }

        onEdit={
          openEditProfile
        }

      />


      {/* =================================================
          CARTE BOUTIQUE SUSPENDUE
      ================================================= */}

      {isSuspended && (

        <View
          style={
            styles.suspendedCard
          }
        >

          <View
            style={
              styles.suspendedTopBar
            }
          />


          <View
            style={
              styles.suspendedContent
            }
          >

            <View
              style={
                styles.suspendedIconContainer
              }
            >

              <ShieldAlert
                size={27}
                color="#DC2626"
                strokeWidth={2.3}
              />

            </View>


            <View
              style={
                styles.suspendedTextContainer
              }
            >

              <Text
                style={
                  styles.suspendedTitle
                }
              >
                Boutique suspendue
              </Text>


              <Text
                style={
                  styles.suspendedDescription
                }
              >
                Votre boutique est temporairement
                désactivée et n'est plus visible
                publiquement.
              </Text>

            </View>

          </View>


          {store?.suspension_reason && (

            <View
              style={
                styles.reasonBox
              }
            >

              <View
                style={
                  styles.reasonHeader
                }
              >

                <AlertTriangle
                  size={17}
                  color="#B91C1C"
                  strokeWidth={2.2}
                />

                <Text
                  style={
                    styles.reasonTitle
                  }
                >
                  Motif de la suspension
                </Text>

              </View>


              <Text
                style={
                  styles.reasonText
                }
              >
                {store.suspension_reason}
              </Text>

            </View>

          )}


          {store?.suspended_at && (

            <View
              style={
                styles.suspensionDate
              }
            >

              <Calendar
                size={16}
                color="#64748B"
              />

              <Text
                style={
                  styles.suspensionDateText
                }
              >

                Suspendue le{" "}

                {formatSuspensionDate(
                  store.suspended_at
                )}

              </Text>

            </View>

          )}


          <View
            style={
              styles.suspendedInfo
            }
          >

            <Text
              style={
                styles.suspendedInfoText
              }
            >
              Contactez l'administration de
              MarketSev si vous pensez que cette
              suspension est une erreur.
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

        onAddProduct={
          openAddProduct
        }

        onProducts={
          openProducts
        }

        onStore={
          openMyStore
        }

      />


      {/* =================================================
          ABONNEMENT
      ================================================= */}

      <SubscriptionCard

        subscription={
          subscription
        }

        onPress={
          openSubscription
        }

      />


      {/* =================================================
          PARAMÈTRES
      ================================================= */}

      <SettingsSection

        onEdit={
          openEditProfile
        }

        onLanguage={
          openLanguage
        }

        onDarkMode={
          openDarkMode
        }

        onNotifications={
          openNotifications
        }

        onHelp={
          openHelp
        }

        onTerms={
          openTerms
        }

        onPrivacy={
          openPrivacy
        }

        onAbout={
          openAbout
        }

      />


      {/* =================================================
          LOCALISATION DE LA BOUTIQUE
      ================================================= */}

      {store && (

        <View
          style={
            styles.locationCard
          }
        >

          {/* =================================================
              ICÔNE
          ================================================= */}

          <View
            style={
              styles.locationIconContainer
            }
          >

            {hasLocation ? (

              <Navigation
                size={24}
                color={
                  Colors.primary
                }
                strokeWidth={2.3}
              />

            ) : (

              <MapPin
                size={24}
                color={
                  Colors.primary
                }
                strokeWidth={2.3}
              />

            )}

          </View>


          {/* =================================================
              CONTENU
          ================================================= */}

          <View
            style={
              styles.locationContent
            }
          >

            <Text
              style={
                styles.locationTitle
              }
            >
              Localisation de ma boutique
            </Text>


            <Text
              style={
                styles.locationStatus
              }
            >
              {hasLocation
                ? "Position enregistrée"
                : "Position non encore enregistrée"}
            </Text>


            <Text
              style={
                styles.locationDescription
              }
            >
              {hasLocation

                ? "La position de votre boutique est utilisée pour permettre aux clients de la trouver autour d'eux."

                : "Placez-vous physiquement dans votre boutique avant d'utiliser cette fonction. Votre position actuelle sera enregistrée comme emplacement de la boutique."

              }
            </Text>


            {/* =================================================
                BOUTON
            ================================================= */}

            <TouchableOpacity

              activeOpacity={
                0.8
              }

              disabled={
                locationLoading
              }

              onPress={
                localiserBoutique
              }

              style={[
                styles.locationButton,

                locationLoading &&
                styles.locationButtonDisabled,
              ]}

            >

              {locationLoading ? (

                <ActivityIndicator
                  size="small"
                  color="#FFFFFF"
                />

              ) : (

                <MapPin
                  size={16}
                  color="#FFFFFF"
                  strokeWidth={2.4}
                />

              )}


              <Text
                style={
                  styles.locationButtonText
                }
              >
                {locationLoading

                  ? "Localisation en cours..."

                  : hasLocation
                    ? "Actualiser ma position"
                    : "Localiser ma boutique"

                }
              </Text>

            </TouchableOpacity>

          </View>

        </View>

      )}


      {/* =================================================
          DÉCONNEXION
      ================================================= */}

      <View
        style={
          styles.logoutSection
        }
      >

        <Text
          style={
            styles.logoutSectionTitle
          }
        >
          Compte
        </Text>


        <TouchableOpacity

          activeOpacity={
            0.75
          }

          disabled={
            loggingOut
          }

          onPress={
            confirmLogout
          }

          style={[
            styles.logoutButton,

            loggingOut &&
            styles.logoutButtonDisabled,
          ]}

        >

          <View
            style={
              styles.logoutIconContainer
            }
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

                strokeWidth={2.2}

              />

            )}

          </View>


          <View
            style={
              styles.logoutContent
            }
          >

            <Text
              style={
                styles.logoutTitle
              }
            >

              {loggingOut
                ? "Déconnexion..."
                : "Se déconnecter"}

            </Text>


            <Text
              style={
                styles.logoutSubtitle
              }
            >
              Quitter votre espace commerçant
            </Text>

          </View>


          {!loggingOut && (

            <View
              style={
                styles.logoutArrow
              }
            >

              <ChevronRight

                size={20}

                color={
                  Colors.danger
                }

                strokeWidth={2}

              />

            </View>

          )}

        </TouchableOpacity>

      </View>


      {/* =================================================
          VERSION
      ================================================= */}

      <Text
        style={
          styles.version
        }
      >
        MarketSev • Version 1.0.0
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

      backgroundColor:
        Colors.background,

      padding:
        Spacing.screen,

      paddingBottom:
        40,

    },


    // ===================================================
    // CENTRE
    // ===================================================

    center: {

      flex: 1,

      justifyContent:
        "center",

      alignItems:
        "center",

      backgroundColor:
        Colors.background,

    },


    loadingText: {

      marginTop:
        12,

      fontSize:
        14,

      color:
        "#64748B",

    },


    // ===================================================
    // LOCALISATION
    // ===================================================

    locationCard: {

      width:
        "100%",

      backgroundColor:
        "#FFFFFF",

      borderRadius:
        20,

      marginTop:
        18,

      padding:
        16,

      flexDirection:
        "row",

      borderWidth:
        1,

      borderColor:
        "#DCFCE7",

      shadowColor:
        "#000000",

      shadowOffset: {
        width: 0,
        height: 3,
      },

      shadowOpacity:
        0.05,

      shadowRadius:
        8,

      elevation:
        2,

    },


    locationIconContainer: {

      width:
        48,

      height:
        48,

      borderRadius:
        15,

      backgroundColor:
        "#F0FDF4",

      justifyContent:
        "center",

      alignItems:
        "center",

      borderWidth:
        1,

      borderColor:
        "#BBF7D0",

    },


    locationContent: {

      flex:
        1,

      marginLeft:
        13,

    },


    locationTitle: {

      fontSize:
        16,

      fontWeight:
        "900",

      color:
        "#0F172A",

    },


    locationStatus: {

      marginTop:
        4,

      fontSize:
        12,

      fontWeight:
        "800",

      color:
        Colors.primary,

    },


    locationDescription: {

      marginTop:
        7,

      fontSize:
        12,

      lineHeight:
        18,

      color:
        "#64748B",

    },


    // ===================================================
    // BOUTON LOCALISATION
    // ===================================================

    locationButton: {

      alignSelf:
        "flex-start",

      marginTop:
        12,

      minHeight:
        38,

      paddingHorizontal:
        13,

      borderRadius:
        11,

      backgroundColor:
        Colors.primary,

      flexDirection:
        "row",

      alignItems:
        "center",

      justifyContent:
        "center",

    },


    locationButtonDisabled: {

      opacity:
        0.65,

    },


    locationButtonText: {

      marginLeft:
        6,

      fontSize:
        12,

      fontWeight:
        "800",

      color:
        "#FFFFFF",

    },


    // ===================================================
    // CARTE SUSPENSION
    // ===================================================

    suspendedCard: {

      width:
        "100%",

      backgroundColor:
        "#FFFFFF",

      borderRadius:
        20,

      marginTop:
        18,

      marginBottom:
        4,

      overflow:
        "hidden",

      borderWidth:
        1,

      borderColor:
        "#FECACA",

      shadowColor:
        "#000000",

      shadowOffset: {
        width: 0,
        height: 4,
      },

      shadowOpacity:
        0.08,

      shadowRadius:
        10,

      elevation:
        3,

    },


    suspendedTopBar: {

      height:
        5,

      width:
        "100%",

      backgroundColor:
        "#EF4444",

    },


    suspendedContent: {

      flexDirection:
        "row",

      alignItems:
        "center",

      paddingHorizontal:
        16,

      paddingTop:
        17,

      paddingBottom:
        12,

    },


    suspendedIconContainer: {

      width:
        52,

      height:
        52,

      borderRadius:
        17,

      backgroundColor:
        "#FEF2F2",

      justifyContent:
        "center",

      alignItems:
        "center",

      borderWidth:
        1,

      borderColor:
        "#FECACA",

    },


    suspendedTextContainer: {

      flex:
        1,

      marginLeft:
        13,

    },


    suspendedTitle: {

      fontSize:
        17,

      fontWeight:
        "900",

      color:
        "#B91C1C",

    },


    suspendedDescription: {

      marginTop:
        5,

      fontSize:
        13,

      lineHeight:
        19,

      color:
        "#64748B",

    },


    // ===================================================
    // MOTIF
    // ===================================================

    reasonBox: {

      marginHorizontal:
        16,

      marginTop:
        5,

      padding:
        13,

      borderRadius:
        14,

      backgroundColor:
        "#FFF7ED",

      borderWidth:
        1,

      borderColor:
        "#FED7AA",

    },


    reasonHeader: {

      flexDirection:
        "row",

      alignItems:
        "center",

    },


    reasonTitle: {

      marginLeft:
        7,

      fontSize:
        12,

      fontWeight:
        "900",

      color:
        "#9A3412",

    },


    reasonText: {

      marginTop:
        7,

      fontSize:
        13,

      lineHeight:
        19,

      color:
        "#7C2D12",

    },


    // ===================================================
    // DATE SUSPENSION
    // ===================================================

    suspensionDate: {

      flexDirection:
        "row",

      alignItems:
        "center",

      marginHorizontal:
        16,

      marginTop:
        12,

    },


    suspensionDateText: {

      marginLeft:
        7,

      fontSize:
        12,

      color:
        "#64748B",

    },


    // ===================================================
    // INFORMATION
    // ===================================================

    suspendedInfo: {

      marginHorizontal:
        16,

      marginTop:
        13,

      marginBottom:
        16,

      paddingTop:
        12,

      borderTopWidth:
        1,

      borderTopColor:
        "#F1F5F9",

    },


    suspendedInfoText: {

      fontSize:
        12,

      lineHeight:
        18,

      color:
        "#64748B",

    },


    // ===================================================
    // DÉCONNEXION
    // ===================================================

    logoutSection: {

      marginTop:
        26,

      marginBottom:
        8,

    },


    logoutSectionTitle: {

      fontSize:
        18,

      fontWeight:
        "800",

      color:
        "#0F172A",

      marginBottom:
        11,

    },


    logoutButton: {

      minHeight:
        72,

      width:
        "100%",

      backgroundColor:
        "#FFFFFF",

      borderRadius:
        18,

      borderWidth:
        1,

      borderColor:
        "#FECACA",

      flexDirection:
        "row",

      alignItems:
        "center",

      paddingHorizontal:
        14,

      shadowColor:
        "#000000",

      shadowOffset: {
        width: 0,
        height: 3,
      },

      shadowOpacity:
        0.05,

      shadowRadius:
        8,

      elevation:
        2,

    },


    logoutButtonDisabled: {

      opacity:
        0.55,

    },


    logoutIconContainer: {

      width:
        46,

      height:
        46,

      borderRadius:
        14,

      backgroundColor:
        "#FEF2F2",

      justifyContent:
        "center",

      alignItems:
        "center",

    },


    logoutContent: {

      flex:
        1,

      marginLeft:
        12,

    },


    logoutTitle: {

      fontSize:
        15,

      fontWeight:
        "800",

      color:
        "#B91C1C",

    },


    logoutSubtitle: {

      fontSize:
        11,

      color:
        "#64748B",

      marginTop:
        3,

    },


    logoutArrow: {

      width:
        34,

      height:
        34,

      borderRadius:
        10,

      backgroundColor:
        "#FEF2F2",

      justifyContent:
        "center",

      alignItems:
        "center",

    },


    // ===================================================
    // VERSION
    // ===================================================

    version: {

      textAlign:
        "center",

      fontSize:
        10,

      color:
        "#94A3B8",

      marginTop:
        18,

      marginBottom:
        5,

    },

  });