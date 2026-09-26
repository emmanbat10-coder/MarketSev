
import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";

import {
  Bell,
  ChevronRight,
  LogOut,
  Package,
  Shield,
  Store,
  Users,
  CheckCircle2,
  Sparkles,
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
TYPES
============================================================
*/

type AdminRole = "admin" | "super_admin";

type AdminMenuButtonProps = {
  icon: React.ReactNode;
  backgroundColor: string;
  iconColor: string;
  title: string;
  description: string;
  number: string;
  onPress: () => void;
};


/*
============================================================
COMPONENT
============================================================
*/

export default function AdminDashboard() {

  const { width } =
    useWindowDimensions();

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [authorized, setAuthorized] =
    useState(false);

  const [adminName, setAdminName] =
    useState("Administrateur");


  /*
  ==========================================================
  ANIMATIONS
  ==========================================================
  */

  const headerAnimation =
    useRef(
      new Animated.Value(0)
    ).current;

  const profileAnimation =
    useRef(
      new Animated.Value(0)
    ).current;

  const menuAnimation =
    useRef(
      new Animated.Value(0)
    ).current;

  const securityAnimation =
    useRef(
      new Animated.Value(0)
    ).current;

  const logoutAnimation =
    useRef(
      new Animated.Value(0)
    ).current;

  const avatarScale =
    useRef(
      new Animated.Value(0.85)
    ).current;


  /*
  ==========================================================
  LANCER LES ANIMATIONS
  ==========================================================
  */

  function startAnimations() {

    headerAnimation.setValue(0);
    profileAnimation.setValue(0);
    menuAnimation.setValue(0);
    securityAnimation.setValue(0);
    logoutAnimation.setValue(0);
    avatarScale.setValue(0.85);


    Animated.sequence([

      Animated.parallel([

        Animated.timing(
          headerAnimation,
          {
            toValue: 1,
            duration: 550,
            easing: Easing.out(
              Easing.cubic
            ),
            useNativeDriver: true,
          }
        ),

        Animated.spring(
          avatarScale,
          {
            toValue: 1,
            tension: 60,
            friction: 7,
            useNativeDriver: true,
          }
        ),

      ]),

      Animated.timing(
        profileAnimation,
        {
          toValue: 1,
          duration: 450,
          easing: Easing.out(
            Easing.cubic
          ),
          useNativeDriver: true,
        }
      ),

      Animated.timing(
        menuAnimation,
        {
          toValue: 1,
          duration: 550,
          easing: Easing.out(
            Easing.cubic
          ),
          useNativeDriver: true,
        }
      ),

      Animated.timing(
        securityAnimation,
        {
          toValue: 1,
          duration: 400,
          easing: Easing.out(
            Easing.cubic
          ),
          useNativeDriver: true,
        }
      ),

      Animated.timing(
        logoutAnimation,
        {
          toValue: 1,
          duration: 400,
          easing: Easing.out(
            Easing.cubic
          ),
          useNativeDriver: true,
        }
      ),

    ]).start();

  }


  /*
  ==========================================================
  VÉRIFIER LE RÔLE
  ==========================================================
  */

  const checkAdminAccess =
    useCallback(async () => {

      try {

        const {
          data: {
            session,
          },
        } =
          await supabase.auth.getSession();


        /*
        ------------------------------------------------------
        PAS DE SESSION
        ------------------------------------------------------
        */

        if (!session?.user?.id) {

          setAuthorized(false);

          router.replace(
            "/auth/login"
          );

          return false;
        }


        /*
        ------------------------------------------------------
        RÔLE
        ------------------------------------------------------
        */

        const {
          data,
          error,
        } =
          await supabase
            .from("roles")
            .select(
              "user_id,role"
            )
            .eq(
              "user_id",
              session.user.id
            )
            .maybeSingle();


        if (error) {

          console.log(
            "ERREUR VÉRIFICATION RÔLE ADMIN :",
            error
          );

          setAuthorized(false);

          Alert.alert(
            "Erreur",
            "Impossible de vérifier vos autorisations."
          );

          router.replace("/");

          return false;
        }


        const role =
          data?.role;


        /*
        ------------------------------------------------------
        SUPER ADMIN
        ------------------------------------------------------

        IMPORTANT :
        NE PAS MODIFIER LE SUPER ADMIN.
        ------------------------------------------------------
        */

        if (
          role === "super_admin"
        ) {

          setAuthorized(false);

          router.replace(
            "/admin/dashboard"
          );

          return false;
        }


        /*
        ------------------------------------------------------
        ADMIN UNIQUEMENT
        ------------------------------------------------------
        */

        if (
          role !== "admin"
        ) {

          setAuthorized(false);

          Alert.alert(
            "Accès refusé",
            "Vous n'avez pas l'autorisation d'accéder à cet espace."
          );

          router.replace("/");

          return false;
        }


        /*
        ------------------------------------------------------
        ADMIN AUTORISÉ
        ------------------------------------------------------
        */

        setAuthorized(true);


        /*
        ------------------------------------------------------
        NOM ADMIN
        ------------------------------------------------------
        */

        const {
          data: profile,
        } =
          await supabase
            .from("profiles")
            .select("nom")
            .eq(
              "id",
              session.user.id
            )
            .maybeSingle();


        if (
          profile?.nom
        ) {

          setAdminName(
            profile.nom
          );

        }


        return true;

      } catch (error) {

        console.log(
          "ERREUR CHECK ADMIN :",
          error
        );

        setAuthorized(false);

        return false;

      }

    }, []);


  /*
  ==========================================================
  INITIALISATION
  ==========================================================
  */

  useEffect(() => {

    async function initialize() {

      const result =
        await checkAdminAccess();

      setLoading(false);

      if (result) {

        setTimeout(() => {
          startAnimations();
        }, 80);

      }

    }

    initialize();

  }, [
    checkAdminAccess,
  ]);


  /*
  ==========================================================
  VÉRIFICATION AU RETOUR
  ==========================================================
  */

  useFocusEffect(
    useCallback(() => {

      checkAdminAccess();

    }, [
      checkAdminAccess,
    ])
  );


  /*
  ==========================================================
  REFRESH
  ==========================================================
  */

  async function handleRefresh() {

    setRefreshing(true);

    await checkAdminAccess();

    setRefreshing(false);

    startAnimations();

  }


  /*
  ==========================================================
  NAVIGATION
  ==========================================================
  */

  function openSection(
    route: string
  ) {

    if (!authorized) {

      Alert.alert(
        "Accès refusé",
        "Vous devez être administrateur pour accéder à cette section."
      );

      return;
    }


    router.push(
      route as any
    );

  }


  /*
  ==========================================================
  DÉCONNEXION
  ==========================================================
  */

  function handleLogout() {

    Alert.alert(
      "Se déconnecter",
      "Voulez-vous vraiment quitter votre espace administrateur ?",
      [
        {
          text: "Annuler",
          style: "cancel",
        },

        {
          text: "Se déconnecter",
          style: "destructive",

          onPress: async () => {

            try {

              setLoading(true);

              const {
                error,
              } =
                await supabase.auth.signOut();


              if (error) {

                console.log(
                  "ERREUR DÉCONNEXION ADMIN :",
                  error
                );

                setLoading(false);

                Alert.alert(
                  "Erreur",
                  "Impossible de vous déconnecter. Veuillez réessayer."
                );

                return;

              }


              setAuthorized(false);

              router.replace(
                "/auth/login"
              );

            } catch (error) {

              console.log(
                "ERREUR LOGOUT ADMIN :",
                error
              );

              setLoading(false);

              Alert.alert(
                "Erreur",
                "Une erreur est survenue pendant la déconnexion."
              );

            }

          },
        },
      ]
    );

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
          styles.center
        }
      >

        <View
          style={
            styles.loadingCircle
          }
        >

          <ActivityIndicator
            size="large"
            color="#22C55E"
          />

        </View>


        <Text
          style={
            styles.loadingTitle
          }
        >
          MarketSev
        </Text>


        <Text
          style={
            styles.loadingText
          }
        >
          Vérification de votre espace...
        </Text>

      </View>

    );

  }


  /*
  ==========================================================
  ACCÈS REFUSÉ
  ==========================================================
  */

  if (!authorized) {

    return (

      <View
        style={
          styles.center
        }
      >

        <View
          style={
            styles.deniedIcon
          }
        >

          <Shield
            size={42}
            color="#EF4444"
          />

        </View>


        <Text
          style={
            styles.deniedTitle
          }
        >
          Accès refusé
        </Text>


        <Text
          style={
            styles.deniedText
          }
        >
          Vous n'avez pas les autorisations
          nécessaires pour accéder à cet espace.
        </Text>


        <TouchableOpacity
          style={
            styles.backButton
          }
          onPress={() =>
            router.replace("/")
          }
          activeOpacity={0.8}
        >

          <Text
            style={
              styles.backButtonText
            }
          >
            Retour
          </Text>

        </TouchableOpacity>

      </View>

    );

  }


  /*
  ==========================================================
  LETTRE AVATAR
  ==========================================================
  */

  const avatarLetter =
    adminName
      .trim()
      .charAt(0)
      .toUpperCase() ||
    "A";


  /*
  ==========================================================
  INTERFACE
  ==========================================================
  */

  return (

    <View
      style={
        styles.screen
      }
    >

      {/* ==================================================
          DÉCORATION SUPÉRIEURE
      ================================================== */}

      <View
        style={
          styles.topBackground
        }
      >

        <View
          style={
            styles.backgroundCircleOne
          }
        />

        <View
          style={
            styles.backgroundCircleTwo
          }
        />

      </View>


      <ScrollView

        style={
          styles.container
        }

        contentContainerStyle={[
          styles.content,
          {
            paddingHorizontal:
              width < 360
                ? 15
                : 20,
          },
        ]}

        showsVerticalScrollIndicator={
          false
        }

        refreshControl={

          <RefreshControl
            refreshing={
              refreshing
            }
            onRefresh={
              handleRefresh
            }
            colors={[
              "#22C55E",
            ]}
            tintColor="#22C55E"
          />

        }

      >

        {/* ==================================================
            HEADER
        ================================================== */}

        <Animated.View

          style={[
            styles.header,

            {
              opacity:
                headerAnimation,

              transform: [
                {
                  translateY:
                    headerAnimation.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-25, 0],
                    }),
                },
              ],
            },
          ]}

        >

          <View
            style={
              styles.headerLeft
            }
          >

            <View
              style={
                styles.brandMini
              }
            >

              <Shield
                size={17}
                color="#FFFFFF"
                strokeWidth={2.5}
              />

            </View>


            <View>

              <Text
                style={
                  styles.brandName
                }
              >
                MarketSev
              </Text>


              <Text
                style={
                  styles.brandSubtitle
                }
              >
                Administration
              </Text>

            </View>

          </View>


          <View
            style={
              styles.secureBadge
            }
          >

            <CheckCircle2
              size={14}
              color="#16A34A"
            />

            <Text
              style={
                styles.secureBadgeText
              }
            >
              Sécurisé
            </Text>

          </View>

        </Animated.View>


        {/* ==================================================
            HERO
        ================================================== */}

        <Animated.View

          style={[
            styles.heroCard,

            {
              opacity:
                headerAnimation,

              transform: [
                {
                  translateY:
                    headerAnimation.interpolate({
                      inputRange: [0, 1],
                      outputRange: [20, 0],
                    }),
                },
              ],
            },
          ]}

        >

          <View
            style={
              styles.heroGlow
            }
          />


          <View
            style={
              styles.heroContent
            }
          >

            <Text
              style={
                styles.welcome
              }
            >
              Bonjour 👋
            </Text>


            <Text
              style={
                styles.heroTitle
              }
              numberOfLines={1}
            >
              {adminName}
            </Text>


            <Text
              style={
                styles.heroDescription
              }
            >
              Bienvenue dans votre espace de gestion
              MarketSev.
            </Text>


            <View
              style={
                styles.heroStatus
              }
            >

              <View
                style={
                  styles.statusDot
                }
              />

              <Text
                style={
                  styles.statusText
                }
              >
                Compte administrateur actif
              </Text>

            </View>

          </View>


          <Animated.View

            style={[
              styles.heroAvatar,

              {
                transform: [
                  {
                    scale:
                      avatarScale,
                  },
                ],
              },
            ]}

          >

            <Text
              style={
                styles.heroAvatarText
              }
            >
              {avatarLetter}
            </Text>


            <View
              style={
                styles.avatarShield
              }
            >

              <Shield
                size={14}
                color="#FFFFFF"
                strokeWidth={2.5}
              />

            </View>

          </Animated.View>

        </Animated.View>


        {/* ==================================================
            SECTION
        ================================================== */}

        <Animated.View

          style={[
            styles.sectionHeader,

            {
              opacity:
                profileAnimation,
            },
          ]}

        >

          <View>

            <Text
              style={
                styles.sectionTitle
              }
            >
              Tableau de bord
            </Text>


            <Text
              style={
                styles.sectionSubtitle
              }
            >
              Gérez les ressources de la plateforme.
            </Text>

          </View>


          <View
            style={
              styles.sectionIcon
            }
          >

            <Sparkles
              size={18}
              color="#22C55E"
            />

          </View>

        </Animated.View>


        {/* ==================================================
            MENUS
        ================================================== */}

        <Animated.View

          style={[
            {
              opacity:
                menuAnimation,

              transform: [
                {
                  translateY:
                    menuAnimation.interpolate({
                      inputRange: [0, 1],
                      outputRange: [25, 0],
                    }),
                },
              ],
            },
          ]}

        >

          <AdminMenuButton

            icon={
              <Users
                size={24}
                color="#22C55E"
                strokeWidth={2.4}
              />
            }

            iconColor="#22C55E"

            backgroundColor="#ECFDF5"

            title="Utilisateurs"

            description="Gérer les comptes et les accès."

            number="01"

            onPress={() =>
              openSection(
                "/admin/users"
              )
            }

          />


          <AdminMenuButton

            icon={
              <Store
                size={24}
                color="#208AEF"
                strokeWidth={2.4}
              />
            }

            iconColor="#208AEF"

            backgroundColor="#EFF6FF"

            title="Boutiques"

            description="Consulter et gérer les boutiques."

            number="02"

            onPress={() =>
              openSection(
                "/admin/merchants"
              )
            }

          />


          <AdminMenuButton

            icon={
              <Package
                size={24}
                color="#F59E0B"
                strokeWidth={2.4}
              />
            }

            iconColor="#F59E0B"

            backgroundColor="#FFFBEB"

            title="Produits"

            description="Gérer les produits publiés."

            number="03"

            onPress={() =>
              openSection(
                "/admin/products"
              )
            }

          />


          <AdminMenuButton

            icon={
              <Package
                size={24}
                color="#8B5CF6"
                strokeWidth={2.4}
              />
            }

            iconColor="#8B5CF6"

            backgroundColor="#F5F3FF"

            title="Catégories"

            description="Ajouter et gérer les catégories."

            number="04"

            onPress={() =>
              openSection(
                "/admin/categories"
              )
            }

          />


          <AdminMenuButton

            icon={
              <Bell
                size={24}
                color="#EF4444"
                strokeWidth={2.4}
              />
            }

            iconColor="#EF4444"

            backgroundColor="#FEF2F2"

            title="Notifications"

            description="Gérer les notifications de la plateforme."

            number="05"

            onPress={() =>
              openSection(
                "/admin/notifications"
              )
            }

          />

        </Animated.View>


        {/* ==================================================
            SÉCURITÉ
        ================================================== */}

        <Animated.View

          style={[
            styles.securityCard,

            {
              opacity:
                securityAnimation,

              transform: [
                {
                  translateY:
                    securityAnimation.interpolate({
                      inputRange: [0, 1],
                      outputRange: [15, 0],
                    }),
                },
              ],
            },
          ]}

        >

          <View
            style={
              styles.securityIcon
            }
          >

            <Shield
              size={21}
              color="#16A34A"
              strokeWidth={2.5}
            />

          </View>


          <View
            style={
              styles.securityInfo
            }
          >

            <View
              style={
                styles.securityTitleRow
              }
            >

              <Text
                style={
                  styles.securityTitle
                }
              >
                Espace sécurisé
              </Text>


              <View
                style={
                  styles.onlineBadge
                }
              >

                <View
                  style={
                    styles.onlineDot
                  }
                />

                <Text
                  style={
                    styles.onlineText
                  }
                >
                  EN LIGNE
                </Text>

              </View>

            </View>


            <Text
              style={
                styles.securityText
              }
            >
              Votre rôle administrateur est vérifié
              automatiquement pour protéger l'accès
              aux outils de gestion.
            </Text>

          </View>

        </Animated.View>


        {/* ==================================================
            DÉCONNEXION
        ================================================== */}

        <Animated.View

          style={[
            {
              opacity:
                logoutAnimation,

              transform: [
                {
                  translateY:
                    logoutAnimation.interpolate({
                      inputRange: [0, 1],
                      outputRange: [15, 0],
                    }),
                },
              ],
            },
          ]}

        >

          <TouchableOpacity

            style={
              styles.logoutButton
            }

            onPress={
              handleLogout
            }

            activeOpacity={
              0.75
            }

          >

            <View
              style={
                styles.logoutIcon
              }
            >

              <LogOut
                size={21}
                color="#DC2626"
                strokeWidth={2.4}
              />

            </View>


            <View
              style={
                styles.logoutInfo
              }
            >

              <Text
                style={
                  styles.logoutTitle
                }
              >
                Se déconnecter
              </Text>


              <Text
                style={
                  styles.logoutDescription
                }
              >
                Quitter votre espace administrateur
              </Text>

            </View>


            <View
              style={
                styles.logoutArrow
              }
            >

              <ChevronRight
                size={19}
                color="#EF4444"
              />

            </View>

          </TouchableOpacity>

        </Animated.View>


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
              styles.footerLine
            }
          />


          <Text
            style={
              styles.footerBrand
            }
          >
            MarketSev 🇨🇩
          </Text>


          <Text
            style={
              styles.footerText
            }
          >
            Espace Administrateur
          </Text>


          <Text
            style={
              styles.footerVersion
            }
          >
            Administration sécurisée
          </Text>

        </View>

      </ScrollView>

    </View>

  );

}


/*
============================================================
MENU ADMIN
============================================================
*/

function AdminMenuButton({
  icon,
  backgroundColor,
  iconColor,
  title,
  description,
  number,
  onPress,
}: AdminMenuButtonProps) {

  const scale =
    useRef(
      new Animated.Value(1)
    ).current;


  function pressIn() {

    Animated.spring(
      scale,
      {
        toValue: 0.97,
        useNativeDriver: true,
        speed: 40,
        bounciness: 4,
      }
    ).start();

  }


  function pressOut() {

    Animated.spring(
      scale,
      {
        toValue: 1,
        useNativeDriver: true,
        speed: 35,
        bounciness: 6,
      }
    ).start();

  }


  return (

    <Animated.View
      style={[
        styles.menuWrapper,
        {
          transform: [
            {
              scale,
            },
          ],
        },
      ]}
    >

      <TouchableOpacity

        style={
          styles.menu
        }

        onPress={
          onPress
        }

        onPressIn={
          pressIn
        }

        onPressOut={
          pressOut
        }

        activeOpacity={
          1
        }

      >

        <View
          style={[
            styles.menuIcon,
            {
              backgroundColor,
            },
          ]}
        >

          {icon}

        </View>


        <View
          style={
            styles.menuInfo
          }
        >

          <View
            style={
              styles.menuTitleRow
            }
          >

            <Text
              style={
                styles.menuTitle
              }
              numberOfLines={1}
            >
              {title}
            </Text>


            <Text
              style={[
                styles.menuNumber,
                {
                  color:
                    iconColor,
                },
              ]}
            >
              {number}
            </Text>

          </View>


          <Text
            style={
              styles.menuDescription
            }
            numberOfLines={2}
          >
            {description}
          </Text>

        </View>


        <View
          style={
            styles.menuArrow
          }
        >

          <ChevronRight
            size={19}
            color="#94A3B8"
            strokeWidth={2.2}
          />

        </View>

      </TouchableOpacity>

    </Animated.View>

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
    GLOBAL
    ========================================================
    */

    screen: {
      flex: 1,
      backgroundColor: "#F8FAFC",
    },

    container: {
      flex: 1,
    },

    content: {
      paddingTop: 22,
      paddingBottom: 45,
    },


    /*
    ========================================================
    BACKGROUND
    ========================================================
    */

    topBackground: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      height: 280,
      backgroundColor: "#F0FDF4",
      overflow: "hidden",
    },

    backgroundCircleOne: {
      position: "absolute",
      width: 230,
      height: 230,
      borderRadius: 115,
      right: -85,
      top: -100,
      backgroundColor: "#DCFCE7",
    },

    backgroundCircleTwo: {
      position: "absolute",
      width: 170,
      height: 170,
      borderRadius: 85,
      left: -85,
      top: 100,
      backgroundColor: "#ECFDF5",
    },


    /*
    ========================================================
    LOADING
    ========================================================
    */

    center: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      padding: 30,
      backgroundColor: "#F8FAFC",
    },

    loadingCircle: {
      width: 72,
      height: 72,
      borderRadius: 24,
      backgroundColor: "#FFFFFF",
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: "#DCFCE7",
      shadowColor: "#0F172A",
      shadowOffset: {
        width: 0,
        height: 4,
      },
      shadowOpacity: 0.06,
      shadowRadius: 10,
      elevation: 3,
    },

    loadingTitle: {
      marginTop: 18,
      fontSize: 19,
      fontWeight: "900",
      color: "#0F172A",
    },

    loadingText: {
      marginTop: 6,
      fontSize: 13,
      color: "#64748B",
      textAlign: "center",
    },


    /*
    ========================================================
    HEADER
    ========================================================
    */

    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 20,
    },

    headerLeft: {
      flexDirection: "row",
      alignItems: "center",
    },

    brandMini: {
      width: 36,
      height: 36,
      borderRadius: 12,
      backgroundColor: "#22C55E",
      alignItems: "center",
      justifyContent: "center",
      marginRight: 9,
      shadowColor: "#22C55E",
      shadowOffset: {
        width: 0,
        height: 3,
      },
      shadowOpacity: 0.2,
      shadowRadius: 5,
      elevation: 3,
    },

    brandName: {
      fontSize: 14,
      fontWeight: "900",
      color: "#0F172A",
    },

    brandSubtitle: {
      marginTop: 1,
      fontSize: 10,
      fontWeight: "600",
      color: "#64748B",
    },

    secureBadge: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 9,
      paddingVertical: 6,
      borderRadius: 10,
      backgroundColor: "#FFFFFF",
      borderWidth: 1,
      borderColor: "#DCFCE7",
    },

    secureBadgeText: {
      marginLeft: 4,
      fontSize: 9,
      fontWeight: "800",
      color: "#15803D",
    },


    /*
    ========================================================
    HERO
    ========================================================
    */

    heroCard: {
      minHeight: 170,
      borderRadius: 27,
      backgroundColor: "#166534",
      padding: 21,
      flexDirection: "row",
      alignItems: "center",
      overflow: "hidden",
      marginBottom: 25,
      shadowColor: "#166534",
      shadowOffset: {
        width: 0,
        height: 8,
      },
      shadowOpacity: 0.16,
      shadowRadius: 15,
      elevation: 6,
    },

    heroGlow: {
      position: "absolute",
      width: 190,
      height: 190,
      borderRadius: 95,
      right: -75,
      top: -65,
      backgroundColor: "#15803D",
    },

    heroContent: {
      flex: 1,
      paddingRight: 10,
      zIndex: 2,
    },

    welcome: {
      fontSize: 13,
      fontWeight: "700",
      color: "#BBF7D0",
    },

    heroTitle: {
      marginTop: 4,
      fontSize: 27,
      fontWeight: "900",
      color: "#FFFFFF",
    },

    heroDescription: {
      marginTop: 7,
      fontSize: 12,
      lineHeight: 18,
      color: "#DCFCE7",
      maxWidth: 230,
    },

    heroStatus: {
      alignSelf: "flex-start",
      flexDirection: "row",
      alignItems: "center",
      marginTop: 13,
      paddingHorizontal: 9,
      paddingVertical: 6,
      borderRadius: 10,
      backgroundColor: "rgba(255,255,255,0.12)",
    },

    statusDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: "#86EFAC",
      marginRight: 6,
    },

    statusText: {
      fontSize: 9,
      fontWeight: "800",
      color: "#FFFFFF",
    },

    heroAvatar: {
      width: 76,
      height: 76,
      borderRadius: 25,
      backgroundColor: "#22C55E",
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 3,
      borderColor: "rgba(255,255,255,0.22)",
      zIndex: 2,
    },

    heroAvatarText: {
      fontSize: 31,
      fontWeight: "900",
      color: "#FFFFFF",
    },

    avatarShield: {
      position: "absolute",
      width: 25,
      height: 25,
      borderRadius: 9,
      right: -5,
      bottom: -5,
      backgroundColor: "#0F172A",
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 2,
      borderColor: "#166534",
    },


    /*
    ========================================================
    SECTION
    ========================================================
    */

    sectionHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 16,
    },

    sectionTitle: {
      fontSize: 21,
      fontWeight: "900",
      color: "#0F172A",
    },

    sectionSubtitle: {
      marginTop: 4,
      fontSize: 12,
      color: "#64748B",
    },

    sectionIcon: {
      width: 39,
      height: 39,
      borderRadius: 13,
      backgroundColor: "#ECFDF5",
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: "#D1FAE5",
    },


    /*
    ========================================================
    MENUS
    ========================================================
    */

    menuWrapper: {
      marginBottom: 11,
    },

    menu: {
      minHeight: 82,
      backgroundColor: "#FFFFFF",
      borderRadius: 21,
      padding: 13,
      flexDirection: "row",
      alignItems: "center",
      borderWidth: 1,
      borderColor: "#E2E8F0",
      shadowColor: "#0F172A",
      shadowOffset: {
        width: 0,
        height: 3,
      },
      shadowOpacity: 0.035,
      shadowRadius: 7,
      elevation: 2,
    },

    menuIcon: {
      width: 53,
      height: 53,
      borderRadius: 17,
      alignItems: "center",
      justifyContent: "center",
    },

    menuInfo: {
      flex: 1,
      marginLeft: 13,
      marginRight: 8,
    },

    menuTitleRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },

    menuTitle: {
      flex: 1,
      fontSize: 15,
      fontWeight: "800",
      color: "#0F172A",
    },

    menuNumber: {
      marginLeft: 8,
      fontSize: 9,
      fontWeight: "900",
      opacity: 0.8,
    },

    menuDescription: {
      marginTop: 4,
      fontSize: 11,
      lineHeight: 16,
      color: "#64748B",
    },

    menuArrow: {
      width: 31,
      height: 31,
      borderRadius: 10,
      backgroundColor: "#F8FAFC",
      alignItems: "center",
      justifyContent: "center",
    },


    /*
    ========================================================
    SÉCURITÉ
    ========================================================
    */

    securityCard: {
      marginTop: 10,
      padding: 15,
      borderRadius: 21,
      backgroundColor: "#F0FDF4",
      flexDirection: "row",
      alignItems: "flex-start",
      borderWidth: 1,
      borderColor: "#BBF7D0",
    },

    securityIcon: {
      width: 42,
      height: 42,
      borderRadius: 14,
      backgroundColor: "#DCFCE7",
      alignItems: "center",
      justifyContent: "center",
    },

    securityInfo: {
      flex: 1,
      marginLeft: 11,
    },

    securityTitleRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },

    securityTitle: {
      fontSize: 14,
      fontWeight: "900",
      color: "#166534",
    },

    onlineBadge: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 6,
      paddingVertical: 4,
      borderRadius: 7,
      backgroundColor: "#DCFCE7",
    },

    onlineDot: {
      width: 5,
      height: 5,
      borderRadius: 3,
      backgroundColor: "#22C55E",
      marginRight: 4,
    },

    onlineText: {
      fontSize: 7,
      fontWeight: "900",
      color: "#15803D",
    },

    securityText: {
      marginTop: 5,
      fontSize: 11,
      lineHeight: 17,
      color: "#15803D",
    },


    /*
    ========================================================
    LOGOUT
    ========================================================
    */

    logoutButton: {
      minHeight: 74,
      marginTop: 13,
      padding: 13,
      borderRadius: 21,
      backgroundColor: "#FFFFFF",
      borderWidth: 1,
      borderColor: "#FECACA",
      flexDirection: "row",
      alignItems: "center",
    },

    logoutIcon: {
      width: 45,
      height: 45,
      borderRadius: 14,
      backgroundColor: "#FEF2F2",
      alignItems: "center",
      justifyContent: "center",
    },

    logoutInfo: {
      flex: 1,
      marginLeft: 12,
    },

    logoutTitle: {
      fontSize: 14,
      fontWeight: "900",
      color: "#B91C1C",
    },

    logoutDescription: {
      marginTop: 3,
      fontSize: 10,
      color: "#94A3B8",
    },

    logoutArrow: {
      width: 31,
      height: 31,
      borderRadius: 10,
      backgroundColor: "#FEF2F2",
      alignItems: "center",
      justifyContent: "center",
    },


    /*
    ========================================================
    ACCÈS REFUSÉ
    ========================================================
    */

    deniedIcon: {
      width: 80,
      height: 80,
      borderRadius: 25,
      backgroundColor: "#FEE2E2",
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 18,
    },

    deniedTitle: {
      fontSize: 23,
      fontWeight: "900",
      color: "#0F172A",
      textAlign: "center",
    },

    deniedText: {
      marginTop: 10,
      fontSize: 14,
      lineHeight: 21,
      color: "#64748B",
      textAlign: "center",
      maxWidth: 330,
    },

    backButton: {
      marginTop: 24,
      paddingHorizontal: 30,
      paddingVertical: 13,
      borderRadius: 14,
      backgroundColor: "#22C55E",
    },

    backButtonText: {
      color: "#FFFFFF",
      fontSize: 14,
      fontWeight: "800",
    },


    /*
    ========================================================
    FOOTER
    ========================================================
    */

    footer: {
      alignItems: "center",
      marginTop: 30,
    },

    footerLine: {
      width: 45,
      height: 3,
      borderRadius: 2,
      backgroundColor: "#DCFCE7",
      marginBottom: 13,
    },

    footerBrand: {
      fontSize: 13,
      fontWeight: "900",
      color: "#0F172A",
    },

    footerText: {
      marginTop: 3,
      fontSize: 10,
      color: "#64748B",
    },

    footerVersion: {
      marginTop: 3,
      fontSize: 9,
      color: "#94A3B8",
    },

  });

