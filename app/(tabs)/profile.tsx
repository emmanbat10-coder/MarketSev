import React, {
  useCallback,
  useState,
} from "react";

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  ScrollView,
  Alert,
} from "react-native";

import {
  router,
  useFocusEffect,
} from "expo-router";

import {
  Store,
  LogIn,
  HelpCircle,
  FileText,
  ShieldCheck,
  Info,
  ChevronRight,
  Sparkles,
  Crown,
  Mail,
  LayoutDashboard,
  Settings,
  LogOut,
} from "lucide-react-native";

import {
  supabase,
} from "../../services/supabase";

import MerchantProfileView from "../../components/merchant/MerchantProfileView";


/*
============================================================
TYPES
============================================================
*/

type UserRole =
  | "super_admin"
  | "admin"
  | "merchant"
  | null;


/*
============================================================
PROFILE
============================================================
*/

export default function Profile() {

  const [
    loading,
    setLoading,
  ] = useState(true);


  const [
    connected,
    setConnected,
  ] = useState(false);


  const [
    hasStore,
    setHasStore,
  ] = useState(false);


  const [
    role,
    setRole,
  ] = useState<UserRole>(null);


  /*
  ==========================================================
  VÉRIFICATION DE LA SESSION
  ==========================================================
  */

  useFocusEffect(

    useCallback(() => {

      checkSession();

    }, [])

  );


  /*
  ==========================================================
  CHECK SESSION
  ==========================================================
  */

  async function checkSession() {

    try {

      setLoading(true);


      /*
      ========================================================
      1. RÉCUPÉRER LA SESSION
      ========================================================
      */

      const {
        data: {
          session,
        },
        error: sessionError,
      } =
        await supabase.auth.getSession();


      if (sessionError) {

        console.log(
          "ERREUR SESSION :",
          sessionError
        );

      }


      console.log(
        "===================================="
      );

      console.log(
        "VÉRIFICATION PROFIL"
      );

      console.log(
        "USER ID :",
        session?.user?.id
      );

      console.log(
        "EMAIL :",
        session?.user?.email
      );


      /*
      ========================================================
      PAS CONNECTÉ
      ========================================================
      */

      if (!session?.user?.id) {

        console.log(
          "AUCUNE SESSION"
        );


        setConnected(false);

        setHasStore(false);

        setRole(null);

        return;

      }


      setConnected(true);


      const userId =
        session.user.id;


      /*
      ========================================================
      2. CHERCHER LE RÔLE
      ========================================================
      */

      const {
        data: roleData,
        error: roleError,
      } =
        await supabase

          .from("roles")

          .select(
            "role, status, is_suspended"
          )

          .eq(
            "user_id",
            userId
          )

          .maybeSingle();


      console.log(
        "DONNÉES ROLE :",
        roleData
      );


      /*
      ========================================================
      ERREUR ROLE
      ========================================================
      */

      if (roleError) {

        console.log(
          "ERREUR LECTURE ROLE :",
          roleError
        );

      }


      /*
      ========================================================
      3. NORMALISER LE RÔLE
      ========================================================
      */

      const databaseRole =
        String(
          roleData?.role || ""
        )
          .trim()
          .toLowerCase();


      console.log(
        "ROLE DÉTECTÉ :",
        databaseRole
      );


      /*
      ========================================================
      4. SUPER ADMIN
      ========================================================

      IMPORTANT :

      On vérifie le Super Admin AVANT de chercher
      une boutique.

      Un Super Admin n'a PAS besoin d'avoir une boutique.
      ========================================================
      */

      if (
        databaseRole ===
        "super_admin"
      ) {

        console.log(
          "SUPER ADMIN DÉTECTÉ"
        );


        setRole(
          "super_admin"
        );


        setHasStore(false);


        /*
        ------------------------------------------------------
        IMPORTANT
        ------------------------------------------------------

        On retourne immédiatement.

        Aucune recherche dans "stores".
        ------------------------------------------------------
        */

        return;

      }


      /*
      ========================================================
      5. ADMIN NORMAL
      ========================================================
      */

      if (
        databaseRole ===
        "admin"
      ) {

        console.log(
          "ADMIN DÉTECTÉ"
        );


        setRole(
          "admin"
        );


        setHasStore(false);


        return;

      }


      /*
      ========================================================
      6. COMMERÇANT
      ========================================================
      */

      if (
        databaseRole ===
        "merchant"
      ) {

        setRole(
          "merchant"
        );

      } else {

        /*
        ------------------------------------------------------
        Si aucun rôle n'est trouvé, on considère l'utilisateur
        comme utilisateur normal.
        ------------------------------------------------------
        */

        setRole(null);

      }


      /*
      ========================================================
      7. CHERCHER LA BOUTIQUE
      ========================================================

      Cette partie ne s'exécute JAMAIS pour un Super Admin
      ou un Admin.
      ========================================================
      */

      const {
        data: storeData,
        error: storeError,
      } =
        await supabase

          .from("stores")

          .select("id")

          .eq(
            "user_id",
            userId
          )

          .maybeSingle();


      if (storeError) {

        console.log(
          "ERREUR STORE :",
          storeError
        );

      }


      console.log(
        "BOUTIQUE TROUVÉE :",
        storeData
      );


      setHasStore(
        !!storeData
      );


    } catch (error) {

      console.log(
        "ERREUR PROFIL :",
        error
      );


      setConnected(false);

      setHasStore(false);

      setRole(null);

    } finally {

      setLoading(false);

    }

  }


  /*
  ==========================================================
  APRÈS DÉCONNEXION COMMERÇANT
  ==========================================================
  */

  async function handleMerchantLoggedOut() {

    console.log(
      "ACTUALISATION DU PROFIL APRÈS DÉCONNEXION..."
    );


    setConnected(false);

    setHasStore(false);

    setRole(null);


    await checkSession();


    console.log(
      "PROFIL ACTUALISÉ APRÈS DÉCONNEXION."
    );

  }


  /*
  ==========================================================
  DÉCONNEXION SUPER ADMIN
  ==========================================================
  */

  function handleSuperAdminLogout() {

    Alert.alert(

      "Se déconnecter",

      "Voulez-vous vraiment vous déconnecter de votre compte Super Admin ?",

      [

        {
          text: "Annuler",
          style: "cancel",
        },

        {
          text: "Se déconnecter",
          style: "destructive",

          onPress:
            async () => {

              try {

                setLoading(true);


                /*
                ==============================================
                DÉCONNEXION SUPABASE
                ==============================================
                */

                const {
                  error,
                } =
                  await supabase.auth.signOut();


                if (error) {

                  console.log(
                    "ERREUR DÉCONNEXION SUPER ADMIN :",
                    error
                  );


                  Alert.alert(
                    "Erreur",
                    "Impossible de vous déconnecter. Veuillez réessayer."
                  );


                  return;

                }


                /*
                ==============================================
                RÉINITIALISER L'ÉTAT
                ==============================================
                */

                setConnected(false);

                setHasStore(false);

                setRole(null);


                /*
                ==============================================
                RESTER SUR L'ÉCRAN PROFIL
                ==============================================
                */

                console.log(
                  "SUPER ADMIN DÉCONNECTÉ"
                );


                /*
                ------------------------------------------------
                On actualise l'écran.
                Le profil normal s'affichera automatiquement.
                ------------------------------------------------
                */

                await checkSession();


              } catch (error) {

                console.log(
                  "ERREUR LOGOUT SUPER ADMIN :",
                  error
                );


                Alert.alert(
                  "Erreur",
                  "Une erreur est survenue pendant la déconnexion."
                );

              } finally {

                setLoading(false);

              }

            },

        },

      ]

    );

  }


  /*
  ==========================================================
  CHARGEMENT
  ==========================================================
  */

  if (loading) {

    return (

      <View
        style={
          styles.center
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
          Vérification du profil...
        </Text>

      </View>

    );

  }


  /*
  ==========================================================
  SUPER ADMIN
  ==========================================================
  */

  if (
    connected &&
    role === "super_admin"
  ) {

    return (

      <ScrollView

        style={
          styles.adminScreen
        }

        contentContainerStyle={
          styles.adminScrollContent
        }

        showsVerticalScrollIndicator={
          false
        }

      >

        {/* =================================================
            HEADER ADMIN
        ================================================= */}

        <View
          style={
            styles.adminHeader
          }
        >

          <View
            style={
              styles.adminLogoContainer
            }
          >

            <Image
              source={
                require(
                  "../../assets/image/logo.png"
                )
              }
              style={
                styles.adminLogo
              }
            />

          </View>


          <Text
            style={
              styles.adminBrand
            }
          >
            MarketSev
          </Text>


          <View
            style={
              styles.ownerBadge
            }
          >

            <Crown
              size={16}
              color="#D97706"
            />

            <Text
              style={
                styles.ownerBadgeText
              }
            >
              PROPRIÉTAIRE DE LA PLATEFORME
            </Text>

          </View>


          <Text
            style={
              styles.adminWelcome
            }
          >
            Bienvenue dans votre espace
            {"\n"}
            d'administration.
          </Text>

        </View>


        {/* =================================================
            PROFIL DU SUPER ADMIN
        ================================================= */}

        <View
          style={
            styles.ownerCard
          }
        >

          <View
            style={
              styles.ownerAvatar
            }
          >

            <Text
              style={
                styles.ownerInitials
              }
            >
              EB
            </Text>

          </View>


          <View
            style={
              styles.ownerInfo
            }
          >

            <Text
              style={
                styles.ownerName
              }
            >
              Emmanuel Batt
            </Text>


            <View
              style={
                styles.emailRow
              }
            >

              <Mail
                size={15}
                color="#64748B"
              />

              <Text
                style={
                  styles.ownerEmail
                }
              >
                marketrdc7@gmail.com
              </Text>

            </View>


            <View
              style={
                styles.adminStatus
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
                Super Administrateur
              </Text>

            </View>

          </View>

        </View>


        {/* =================================================
            ADMINISTRATION
        ================================================= */}

        <View
          style={
            styles.adminSection
          }
        >

          <Text
            style={
              styles.adminSectionTitle
            }
          >
            Administration
          </Text>


          <Text
            style={
              styles.adminSectionSubtitle
            }
          >
            Gérez et contrôlez votre plateforme.
          </Text>


          {/* DASHBOARD */}

          <TouchableOpacity

            style={
              styles.adminPrimaryButton
            }

            activeOpacity={
              0.85
            }

            onPress={() =>
              router.push(
                "/admin"
              )
            }

          >

            <View
              style={
                styles.adminButtonIcon
              }
            >

              <LayoutDashboard
                size={23}
                color="#FFFFFF"
              />

            </View>


            <View
              style={
                styles.adminButtonContent
              }
            >

              <Text
                style={
                  styles.adminPrimaryTitle
                }
              >
                Dashboard Admin
              </Text>

              <Text
                style={
                  styles.adminPrimarySubtitle
                }
              >
                Gérer les boutiques, produits et utilisateurs
              </Text>

            </View>


            <ChevronRight
              size={22}
              color="#FFFFFF"
            />

          </TouchableOpacity>


          {/* PARAMÈTRES */}

          <TouchableOpacity

            style={
              styles.adminSecondaryButton
            }

            activeOpacity={
              0.85
            }

            onPress={() =>
              router.push(
                "/admin/settings"
              )
            }

          >

            <View
              style={
                styles.settingsIcon
              }
            >

              <Settings
                size={22}
                color="#22C55E"
              />

            </View>


            <View
              style={
                styles.adminButtonContent
              }
            >

              <Text
                style={
                  styles.adminSecondaryTitle
                }
              >
                Paramètres plateforme
              </Text>

              <Text
                style={
                  styles.adminSecondarySubtitle
                }
              >
                Configurer les paramètres de MarketSev
              </Text>

            </View>


            <ChevronRight
              size={21}
              color="#94A3B8"
            />

          </TouchableOpacity>

        </View>


        {/* =================================================
            INFORMATIONS PLATEFORME
        ================================================= */}

        <View
          style={
            styles.adminInfoCard
          }
        >

          <View
            style={
              styles.platformHeader
            }
          >

            <View
              style={
                styles.platformIcon
              }
            >

              <Sparkles
                size={21}
                color="#22C55E"
              />

            </View>


            <View
              style={
                styles.platformHeaderText
              }
            >

              <Text
                style={
                  styles.platformTitle
                }
              >
                MarketSev
              </Text>

              <Text
                style={
                  styles.platformSubtitle
                }
              >
                Votre marché en ligne en RDC 🇨🇩
              </Text>

            </View>

          </View>


          <View
            style={
              styles.platformDivider
            }
          />


          <View
            style={
              styles.platformRow
            }
          >

            <Text
              style={
                styles.platformLabel
              }
            >
              Propriétaire
            </Text>

            <Text
              style={
                styles.platformValue
              }
            >
              Emmanuel Batt
            </Text>

          </View>


          <View
            style={
              styles.platformRow
            }
          >

            <Text
              style={
                styles.platformLabel
              }
            >
              Email
            </Text>

            <Text
              style={
                styles.platformValue
              }
            >
              marketrdc7@gmail.com
            </Text>

          </View>


          <View
            style={
              styles.platformRow
            }
          >

            <Text
              style={
                styles.platformLabel
              }
            >
              Rôle
            </Text>

            <Text
              style={
                styles.platformValueGreen
              }
            >
              Super Admin
            </Text>

          </View>


          <View
            style={
              styles.platformRow
            }
          >

            <Text
              style={
                styles.platformLabel
              }
            >
              Boutique
            </Text>

            <Text
              style={
                styles.platformValue
              }
            >
              Aucune requise
            </Text>

          </View>


          <View
            style={
              styles.platformRow
            }
          >

            <Text
              style={
                styles.platformLabel
              }
            >
              Version
            </Text>

            <Text
              style={
                styles.platformValue
              }
            >
              1.0.0
            </Text>

          </View>

        </View>


        {/* =================================================
            INFORMATIONS / AIDE
        ================================================= */}

        <View
          style={
            styles.adminInfoSection
          }
        >

          <Text
            style={
              styles.adminSectionTitle
            }
          >
            Informations
          </Text>


          <Text
            style={
              styles.adminSectionSubtitle
            }
          >
            Aide, règles et informations sur MarketSev.
          </Text>


          <View
            style={
              styles.adminMenuCard
            }
          >

            {/* AIDE */}

            <TouchableOpacity

              style={
                styles.adminMenuRow
              }

              activeOpacity={
                0.7
              }

              onPress={() =>
                router.push(
                  "/merchant/help"
                )
              }

            >

              <View
                style={[
                  styles.menuIcon,
                  styles.helpIcon,
                ]}
              >

                <HelpCircle
                  size={21}
                  color="#22C55E"
                />

              </View>


              <View
                style={
                  styles.menuContent
                }
              >

                <Text
                  style={
                    styles.menuTitle
                  }
                >
                  Aide
                </Text>

                <Text
                  style={
                    styles.menuDescription
                  }
                >
                  Questions fréquentes et assistance
                </Text>

              </View>


              <ChevronRight
                size={20}
                color="#94A3B8"
              />

            </TouchableOpacity>


            <View
              style={
                styles.menuSeparator
              }
            />


            {/* CONDITIONS */}

            <TouchableOpacity

              style={
                styles.adminMenuRow
              }

              activeOpacity={
                0.7
              }

              onPress={() =>
                router.push(
                  "/merchant/terms"
                )
              }

            >

              <View
                style={[
                  styles.menuIcon,
                  styles.termsIcon,
                ]}
              >

                <FileText
                  size={21}
                  color="#208AEF"
                />

              </View>


              <View
                style={
                  styles.menuContent
                }
              >

                <Text
                  style={
                    styles.menuTitle
                  }
                >
                  Conditions d'utilisation
                </Text>

                <Text
                  style={
                    styles.menuDescription
                  }
                >
                  Consultez les règles de MarketSev
                </Text>

              </View>


              <ChevronRight
                size={20}
                color="#94A3B8"
              />

            </TouchableOpacity>


            <View
              style={
                styles.menuSeparator
              }
            />


            {/* CONFIDENTIALITÉ */}

            <TouchableOpacity

              style={
                styles.adminMenuRow
              }

              activeOpacity={
                0.7
              }

              onPress={() =>
                router.push(
                  "/merchant/privacy"
                )
              }

            >

              <View
                style={[
                  styles.menuIcon,
                  styles.privacyIcon,
                ]}
              >

                <ShieldCheck
                  size={21}
                  color="#8B5CF6"
                />

              </View>


              <View
                style={
                  styles.menuContent
                }
              >

                <Text
                  style={
                    styles.menuTitle
                  }
                >
                  Politique de confidentialité
                </Text>

                <Text
                  style={
                    styles.menuDescription
                  }
                >
                  Découvrez comment vos données sont protégées
                </Text>

              </View>


              <ChevronRight
                size={20}
                color="#94A3B8"
              />

            </TouchableOpacity>


            <View
              style={
                styles.menuSeparator
              }
            />


            {/* À PROPOS */}

            <TouchableOpacity

              style={
                styles.adminMenuRow
              }

              activeOpacity={
                0.7
              }

              onPress={() =>
                router.push(
                  "/merchant/about"
                )
              }

            >

              <View
                style={[
                  styles.menuIcon,
                  styles.aboutIcon,
                ]}
              >

                <Info
                  size={21}
                  color="#F59E0B"
                />

              </View>


              <View
                style={
                  styles.menuContent
                }
              >

                <Text
                  style={
                    styles.menuTitle
                  }
                >
                  À propos de MarketSev
                </Text>

                <Text
                  style={
                    styles.menuDescription
                  }
                >
                  Découvrez l'histoire et la mission de la plateforme
                </Text>

              </View>


              <ChevronRight
                size={20}
                color="#94A3B8"
              />

            </TouchableOpacity>

          </View>

        </View>


        {/* =================================================
            DÉCONNEXION SUPER ADMIN
        ================================================= */}

        <View
          style={
            styles.logoutSection
          }
        >

          <TouchableOpacity

            style={
              styles.logoutButton
            }

            activeOpacity={
              0.8
            }

            onPress={
              handleSuperAdminLogout
            }

          >

            <View
              style={
                styles.logoutIcon
              }
            >

              <LogOut
                size={21}
                color="#EF4444"
              />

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
                Se déconnecter
              </Text>

              <Text
                style={
                  styles.logoutSubtitle
                }
              >
                Fermer la session Super Admin
              </Text>

            </View>


            <ChevronRight
              size={20}
              color="#EF4444"
            />

          </TouchableOpacity>

        </View>


        {/* =================================================
            FOOTER PROPRIÉTAIRE
        ================================================= */}

        <View
          style={
            styles.ownerFooterCard
          }
        >

          <View
            style={
              styles.ownerFooterIcon
            }
          >

            <Crown
              size={22}
              color="#D97706"
            />

          </View>


          <Text
            style={
              styles.ownerFooterTitle
            }
          >
            MarketSev
          </Text>


          <Text
            style={
              styles.ownerFooterText
            }
          >
            Plateforme créée et administrée par
          </Text>


          <Text
            style={
              styles.ownerFooterName
            }
          >
            Emmanuel Batt
          </Text>


          <Text
            style={
              styles.ownerFooterEmail
            }
          >
            marketrdc7@gmail.com
          </Text>


          <View
            style={
              styles.ownerFooterLine
            }
          />


          <Text
            style={
              styles.ownerFooterBottom
            }
          >
            Votre marché en ligne en RDC 🇨🇩
          </Text>


          <Text
            style={
              styles.version
            }
          >
            Version 1.0.0
          </Text>

        </View>

      </ScrollView>

    );

  }


  /*
  ==========================================================
  COMMERÇANT CONNECTÉ
  ==========================================================
  */

  if (
    connected &&
    hasStore
  ) {

    return (

      <MerchantProfileView
        onLoggedOut={
          handleMerchantLoggedOut
        }
      />

    );

  }


  /*
  ==========================================================
  UTILISATEUR SANS BOUTIQUE
  ==========================================================
  */

  return (

    <ScrollView

      style={
        styles.screen
      }

      contentContainerStyle={
        styles.scrollContent
      }

      showsVerticalScrollIndicator={
        false
      }

    >

      {/* =================================================
          EN-TÊTE
      ================================================= */}

      <View
        style={
          styles.header
        }
      >

        <View
          style={
            styles.logoContainer
          }
        >

          <Image
            source={
              require(
                "../../assets/image/logo.png"
              )
            }
            style={
              styles.logo
            }
          />

        </View>


        <Text
          style={
            styles.title
          }
        >
          MarketSev
        </Text>


        <View
          style={
            styles.welcomeBadge
          }
        >

          <Sparkles
            size={15}
            color="#22C55E"
          />

          <Text
            style={
              styles.welcomeBadgeText
            }
          >
            Bienvenue
          </Text>

        </View>


        <Text
          style={
            styles.description
          }
        >
          Votre marché en ligne en RDC.
          {"\n"}
          Trouvez des produits et développez
          votre activité facilement.
        </Text>

      </View>


      {/* =================================================
          ESPACE BOUTIQUE
      ================================================= */}

      <View
        style={
          styles.storeSection
        }
      >

        <Text
          style={
            styles.sectionTitle
          }
        >
          Espace boutique
        </Text>


        <Text
          style={
            styles.sectionSubtitle
          }
        >
          Vous êtes commerçant ?
          Commencez ici.
        </Text>


        {/* CRÉER BOUTIQUE */}

        <TouchableOpacity

          style={
            styles.createButton
          }

          activeOpacity={
            0.85
          }

          onPress={() =>
            router.push(
              "/merchant/create-store"
            )
          }

        >

          <View
            style={
              styles.createIcon
            }
          >

            <Store
              size={23}
              color="#FFFFFF"
            />

          </View>


          <View
            style={
              styles.buttonContent
            }
          >

            <Text
              style={
                styles.createTitle
              }
            >
              Créer ma boutique
            </Text>

            <Text
              style={
                styles.createSubtitle
              }
            >
              Commencer à vendre sur MarketSev
            </Text>

          </View>


          <ChevronRight
            size={22}
            color="#FFFFFF"
          />

        </TouchableOpacity>


        {/* CONNEXION */}

        <TouchableOpacity

          style={
            styles.loginButton
          }

          activeOpacity={
            0.85
          }

          onPress={() =>
            router.push(
              "/auth/login"
            )
          }

        >

          <View
            style={
              styles.loginIcon
            }
          >

            <LogIn
              size={22}
              color="#22C55E"
            />

          </View>


          <View
            style={
              styles.buttonContent
            }
          >

            <Text
              style={
                styles.loginTitle
              }
            >
              Se connecter à ma boutique
            </Text>

            <Text
              style={
                styles.loginSubtitle
              }
            >
              Accéder à mon espace commerçant
            </Text>

          </View>


          <ChevronRight
            size={22}
            color="#22C55E"
          />

        </TouchableOpacity>

      </View>


      {/* =================================================
          INFORMATIONS
      ================================================= */}

      <View
        style={
          styles.infoSection
        }
      >

        <Text
          style={
            styles.sectionTitle
          }
        >
          Informations
        </Text>


        <Text
          style={
            styles.sectionSubtitle
          }
        >
          Découvrez MarketSev et obtenez de l'aide.
        </Text>


        <View
          style={
            styles.infoCard
          }
        >

          {/* AIDE */}

          <TouchableOpacity

            style={
              styles.infoRow
            }

            activeOpacity={
              0.7
            }

            onPress={() =>
              router.push(
                "/merchant/help"
              )
            }

          >

            <View
              style={[
                styles.infoIcon,
                styles.helpIcon,
              ]}
            >

              <HelpCircle
                size={21}
                color="#22C55E"
              />

            </View>


            <View
              style={
                styles.infoContent
              }
            >

              <Text
                style={
                  styles.infoTitle
                }
              >
                Aide
              </Text>

              <Text
                style={
                  styles.infoDescription
                }
              >
                Questions fréquentes et assistance
              </Text>

            </View>


            <ChevronRight
              size={20}
              color="#94A3B8"
            />

          </TouchableOpacity>


          <View
            style={
              styles.separator
            }
          />


          {/* CONDITIONS */}

          <TouchableOpacity

            style={
              styles.infoRow
            }

            activeOpacity={
              0.7
            }

            onPress={() =>
              router.push(
                "/merchant/terms"
              )
            }

          >

            <View
              style={[
                styles.infoIcon,
                styles.termsIcon,
              ]}
            >

              <FileText
                size={21}
                color="#208AEF"
              />

            </View>


            <View
              style={
                styles.infoContent
              }
            >

              <Text
                style={
                  styles.infoTitle
                }
              >
                Conditions d'utilisation
              </Text>

              <Text
                style={
                  styles.infoDescription
                }
              >
                Consultez les règles de MarketSev
              </Text>

            </View>


            <ChevronRight
              size={20}
              color="#94A3B8"
            />

          </TouchableOpacity>


          <View
            style={
              styles.separator
            }
          />


          {/* CONFIDENTIALITÉ */}

          <TouchableOpacity

            style={
              styles.infoRow
            }

            activeOpacity={
              0.7
            }

            onPress={() =>
              router.push(
                "/merchant/privacy"
              )
            }

          >

            <View
              style={[
                styles.infoIcon,
                styles.privacyIcon,
              ]}
            >

              <ShieldCheck
                size={21}
                color="#8B5CF6"
              />

            </View>


            <View
              style={
                styles.infoContent
              }
            >

              <Text
                style={
                  styles.infoTitle
                }
              >
                Politique de confidentialité
              </Text>

              <Text
                style={
                  styles.infoDescription
                }
              >
                Découvrez comment vos données sont protégées
              </Text>

            </View>


            <ChevronRight
              size={20}
              color="#94A3B8"
            />

          </TouchableOpacity>


          <View
            style={
              styles.separator
            }
          />


          {/* À PROPOS */}

          <TouchableOpacity

            style={
              styles.infoRow
            }

            activeOpacity={
              0.7
            }

            onPress={() =>
              router.push(
                "/merchant/about"
              )
            }

          >

            <View
              style={[
                styles.infoIcon,
                styles.aboutIcon,
              ]}
            >

              <Info
                size={21}
                color="#F59E0B"
              />

            </View>


            <View
              style={
                styles.infoContent
              }
            >

              <Text
                style={
                  styles.infoTitle
                }
              >
                À propos de MarketSev
              </Text>

              <Text
                style={
                  styles.infoDescription
                }
              >
                Découvrez notre plateforme
              </Text>

            </View>


            <ChevronRight
              size={20}
              color="#94A3B8"
            />

          </TouchableOpacity>

        </View>

      </View>


      {/* =================================================
          FOOTER
      ================================================= */}

      <View
        style={
          styles.footer
        }
      >

        <Text
          style={
            styles.footerBrand
          }
        >
          MarketSev
        </Text>


        <Text
          style={
            styles.footerText
          }
        >
          Votre marché en ligne en RDC 🇨🇩
        </Text>


        <Text
          style={
            styles.version
          }
        >
          Version 1.0.0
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

    screen: {
      flex: 1,
      backgroundColor:
        "#F8FAFC",
    },


    scrollContent: {
      paddingHorizontal: 18,
      paddingTop: 35,
      paddingBottom: 45,
    },


    center: {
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


    header: {
      alignItems:
        "center",
      marginBottom: 30,
    },


    logoContainer: {
      width: 105,
      height: 105,
      borderRadius: 30,
      backgroundColor:
        "#FFFFFF",
      justifyContent:
        "center",
      alignItems:
        "center",
      marginBottom: 17,
      borderWidth: 1,
      borderColor:
        "#E2E8F0",
      shadowColor:
        "#000000",
      shadowOffset: {
        width: 0,
        height: 5,
      },
      shadowOpacity:
        0.07,
      shadowRadius:
        12,
      elevation: 4,
    },


    logo: {
      width: 82,
      height: 82,
      resizeMode:
        "contain",
    },


    title: {
      fontSize: 28,
      fontWeight:
        "800",
      color:
        "#0F172A",
    },


    welcomeBadge: {
      flexDirection:
        "row",
      alignItems:
        "center",
      backgroundColor:
        "#F0FDF4",
      paddingHorizontal:
        12,
      paddingVertical:
        6,
      borderRadius:
        20,
      marginTop: 10,
      borderWidth: 1,
      borderColor:
        "#BBF7D0",
    },


    welcomeBadgeText: {
      marginLeft: 5,
      fontSize: 12,
      fontWeight:
        "700",
      color:
        "#16A34A",
    },


    description: {
      textAlign:
        "center",
      color:
        "#64748B",
      fontSize: 14,
      lineHeight: 21,
      marginTop: 13,
    },


    storeSection: {
      marginBottom: 27,
    },


    infoSection: {
      marginBottom: 20,
    },


    sectionTitle: {
      fontSize: 19,
      fontWeight:
        "800",
      color:
        "#0F172A",
    },


    sectionSubtitle: {
      fontSize: 13,
      color:
        "#64748B",
      marginTop: 4,
      marginBottom: 13,
    },


    createButton: {
      minHeight: 70,
      backgroundColor:
        "#22C55E",
      borderRadius: 18,
      flexDirection:
        "row",
      alignItems:
        "center",
      paddingHorizontal: 14,
      marginBottom: 11,
      shadowColor:
        "#22C55E",
      shadowOffset: {
        width: 0,
        height: 5,
      },
      shadowOpacity:
        0.18,
      shadowRadius:
        9,
      elevation: 4,
    },


    createIcon: {
      width: 45,
      height: 45,
      borderRadius: 14,
      backgroundColor:
        "rgba(255,255,255,0.18)",
      justifyContent:
        "center",
      alignItems:
        "center",
    },


    buttonContent: {
      flex: 1,
      marginLeft: 12,
    },


    createTitle: {
      color:
        "#FFFFFF",
      fontSize: 15,
      fontWeight:
        "800",
    },


    createSubtitle: {
      color:
        "rgba(255,255,255,0.85)",
      fontSize: 11,
      marginTop: 3,
    },


    loginButton: {
      minHeight: 70,
      backgroundColor:
        "#FFFFFF",
      borderRadius: 18,
      flexDirection:
        "row",
      alignItems:
        "center",
      paddingHorizontal: 14,
      borderWidth: 1.5,
      borderColor:
        "#BBF7D0",
    },


    loginIcon: {
      width: 45,
      height: 45,
      borderRadius: 14,
      backgroundColor:
        "#F0FDF4",
      justifyContent:
        "center",
      alignItems:
        "center",
    },


    loginTitle: {
      color:
        "#0F172A",
      fontSize: 15,
      fontWeight:
        "800",
    },


    loginSubtitle: {
      color:
        "#64748B",
      fontSize: 11,
      marginTop: 3,
    },


    infoCard: {
      backgroundColor:
        "#FFFFFF",
      borderRadius: 19,
      borderWidth: 1,
      borderColor:
        "#E2E8F0",
      overflow:
        "hidden",
    },


    infoRow: {
      minHeight: 72,
      flexDirection:
        "row",
      alignItems:
        "center",
      paddingHorizontal: 14,
      paddingVertical: 10,
    },


    infoIcon: {
      width: 43,
      height: 43,
      borderRadius: 13,
      justifyContent:
        "center",
      alignItems:
        "center",
    },


    helpIcon: {
      backgroundColor:
        "#F0FDF4",
    },


    termsIcon: {
      backgroundColor:
        "#EFF6FF",
    },


    privacyIcon: {
      backgroundColor:
        "#F5F3FF",
    },


    aboutIcon: {
      backgroundColor:
        "#FFFBEB",
    },


    infoContent: {
      flex: 1,
      marginLeft: 12,
      marginRight: 8,
    },


    infoTitle: {
      fontSize: 14,
      fontWeight:
        "700",
      color:
        "#1E293B",
    },


    infoDescription: {
      fontSize: 11,
      color:
        "#64748B",
      marginTop: 3,
      lineHeight: 16,
    },


    separator: {
      height: 1,
      backgroundColor:
        "#F1F5F9",
      marginLeft: 69,
    },


    footer: {
      alignItems:
        "center",
      paddingTop: 20,
    },


    footerBrand: {
      fontSize: 16,
      fontWeight:
        "800",
      color:
        "#0F172A",
    },


    footerText: {
      fontSize: 12,
      color:
        "#64748B",
      marginTop: 4,
    },


    version: {
      fontSize: 10,
      color:
        "#94A3B8",
      marginTop: 7,
    },


    /*
    ========================================================
    ADMIN
    ========================================================
    */

    adminScreen: {
      flex: 1,
      backgroundColor:
        "#F8FAFC",
    },


    adminScrollContent: {
      paddingHorizontal: 18,
      paddingTop: 30,
      paddingBottom: 45,
    },


    adminHeader: {
      alignItems:
        "center",
      marginBottom: 24,
    },


    adminLogoContainer: {
      width: 105,
      height: 105,
      borderRadius: 30,
      backgroundColor:
        "#FFFFFF",
      justifyContent:
        "center",
      alignItems:
        "center",
      marginBottom: 15,
      borderWidth: 1,
      borderColor:
        "#E2E8F0",
      shadowColor:
        "#000000",
      shadowOffset: {
        width: 0,
        height: 5,
      },
      shadowOpacity:
        0.08,
      shadowRadius:
        12,
      elevation: 4,
    },


    adminLogo: {
      width: 82,
      height: 82,
      resizeMode:
        "contain",
    },


    adminBrand: {
      fontSize: 28,
      fontWeight:
        "900",
      color:
        "#0F172A",
    },


    ownerBadge: {
      flexDirection:
        "row",
      alignItems:
        "center",
      backgroundColor:
        "#FFFBEB",
      borderRadius: 20,
      paddingHorizontal: 13,
      paddingVertical: 7,
      marginTop: 10,
      borderWidth: 1,
      borderColor:
        "#FDE68A",
    },


    ownerBadgeText: {
      fontSize: 10,
      fontWeight:
        "900",
      color:
        "#B45309",
      marginLeft: 6,
      letterSpacing: 0.4,
    },


    adminWelcome: {
      textAlign:
        "center",
      color:
        "#64748B",
      fontSize: 14,
      lineHeight: 21,
      marginTop: 12,
    },


    ownerCard: {
      backgroundColor:
        "#FFFFFF",
      borderRadius: 20,
      padding: 17,
      flexDirection:
        "row",
      alignItems:
        "center",
      borderWidth: 1,
      borderColor:
        "#E2E8F0",
      marginBottom: 25,
      shadowColor:
        "#000000",
      shadowOffset: {
        width: 0,
        height: 3,
      },
      shadowOpacity:
        0.04,
      shadowRadius:
        8,
      elevation: 2,
    },


    ownerAvatar: {
      width: 62,
      height: 62,
      borderRadius: 20,
      backgroundColor:
        "#22C55E",
      justifyContent:
        "center",
      alignItems:
        "center",
    },


    ownerInitials: {
      color:
        "#FFFFFF",
      fontSize: 20,
      fontWeight:
        "900",
    },


    ownerInfo: {
      flex: 1,
      marginLeft: 14,
    },


    ownerName: {
      fontSize: 18,
      fontWeight:
        "900",
      color:
        "#0F172A",
    },


    emailRow: {
      flexDirection:
        "row",
      alignItems:
        "center",
      marginTop: 5,
    },


    ownerEmail: {
      fontSize: 12,
      color:
        "#64748B",
      marginLeft: 5,
      flexShrink: 1,
    },


    adminStatus: {
      flexDirection:
        "row",
      alignItems:
        "center",
      marginTop: 7,
    },


    statusDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor:
        "#22C55E",
      marginRight: 6,
    },


    statusText: {
      fontSize: 11,
      color:
        "#16A34A",
      fontWeight:
        "700",
    },


    adminSection: {
      marginBottom: 25,
    },


    adminSectionTitle: {
      fontSize: 19,
      fontWeight:
        "900",
      color:
        "#0F172A",
    },


    adminSectionSubtitle: {
      fontSize: 13,
      color:
        "#64748B",
      marginTop: 4,
      marginBottom: 13,
    },


    adminPrimaryButton: {
      minHeight: 76,
      backgroundColor:
        "#22C55E",
      borderRadius: 19,
      flexDirection:
        "row",
      alignItems:
        "center",
      paddingHorizontal: 14,
      marginBottom: 11,
      shadowColor:
        "#22C55E",
      shadowOffset: {
        width: 0,
        height: 5,
      },
      shadowOpacity:
        0.17,
      shadowRadius:
        9,
      elevation: 4,
    },


    adminButtonIcon: {
      width: 45,
      height: 45,
      borderRadius: 14,
      backgroundColor:
        "rgba(255,255,255,0.18)",
      justifyContent:
        "center",
      alignItems:
        "center",
    },


    adminButtonContent: {
      flex: 1,
      marginLeft: 12,
    },


    adminPrimaryTitle: {
      color:
        "#FFFFFF",
      fontSize: 15,
      fontWeight:
        "900",
    },


    adminPrimarySubtitle: {
      color:
        "rgba(255,255,255,0.85)",
      fontSize: 11,
      marginTop: 3,
      lineHeight: 16,
    },


    adminSecondaryButton: {
      minHeight: 76,
      backgroundColor:
        "#FFFFFF",
      borderRadius: 19,
      borderWidth: 1.5,
      borderColor:
        "#BBF7D0",
      flexDirection:
        "row",
      alignItems:
        "center",
      paddingHorizontal: 14,
    },


    settingsIcon: {
      width: 45,
      height: 45,
      borderRadius: 14,
      backgroundColor:
        "#F0FDF4",
      justifyContent:
        "center",
      alignItems:
        "center",
    },


    adminSecondaryTitle: {
      color:
        "#0F172A",
      fontSize: 15,
      fontWeight:
        "900",
    },


    adminSecondarySubtitle: {
      color:
        "#64748B",
      fontSize: 11,
      marginTop: 3,
      lineHeight: 16,
    },


    adminInfoCard: {
      backgroundColor:
        "#FFFFFF",
      borderRadius: 20,
      padding: 18,
      borderWidth: 1,
      borderColor:
        "#E2E8F0",
      marginBottom: 25,
    },


    platformHeader: {
      flexDirection:
        "row",
      alignItems:
        "center",
    },


    platformIcon: {
      width: 46,
      height: 46,
      borderRadius: 14,
      backgroundColor:
        "#F0FDF4",
      justifyContent:
        "center",
      alignItems:
        "center",
    },


    platformHeaderText: {
      flex: 1,
      marginLeft: 12,
    },


    platformTitle: {
      fontSize: 17,
      fontWeight:
        "900",
      color:
        "#0F172A",
    },


    platformSubtitle: {
      fontSize: 11,
      color:
        "#64748B",
      marginTop: 3,
    },


    platformDivider: {
      height: 1,
      backgroundColor:
        "#F1F5F9",
      marginVertical: 15,
    },


    platformRow: {
      flexDirection:
        "row",
      justifyContent:
        "space-between",
      alignItems:
        "center",
      paddingVertical: 8,
    },


    platformLabel: {
      fontSize: 12,
      color:
        "#64748B",
    },


    platformValue: {
      fontSize: 12,
      color:
        "#1E293B",
      fontWeight:
        "700",
      maxWidth: "65%",
      textAlign:
        "right",
    },


    platformValueGreen: {
      fontSize: 12,
      color:
        "#16A34A",
      fontWeight:
        "800",
    },


    adminInfoSection: {
      marginBottom: 20,
    },


    adminMenuCard: {
      backgroundColor:
        "#FFFFFF",
      borderRadius: 20,
      borderWidth: 1,
      borderColor:
        "#E2E8F0",
      overflow:
        "hidden",
    },


    adminMenuRow: {
      minHeight: 73,
      flexDirection:
        "row",
      alignItems:
        "center",
      paddingHorizontal: 14,
      paddingVertical: 10,
    },


    menuIcon: {
      width: 43,
      height: 43,
      borderRadius: 13,
      justifyContent:
        "center",
      alignItems:
        "center",
    },


    menuContent: {
      flex: 1,
      marginLeft: 12,
      marginRight: 8,
    },


    menuTitle: {
      fontSize: 14,
      fontWeight:
        "800",
      color:
        "#1E293B",
    },


    menuDescription: {
      fontSize: 11,
      color:
        "#64748B",
      marginTop: 3,
      lineHeight: 16,
    },


    menuSeparator: {
      height: 1,
      backgroundColor:
        "#F1F5F9",
      marginLeft: 69,
    },


    /*
    ========================================================
    DÉCONNEXION
    ========================================================
    */

    logoutSection: {
      marginBottom: 20,
    },


    logoutButton: {
      minHeight: 72,
      backgroundColor:
        "#FFFFFF",
      borderRadius: 19,
      borderWidth: 1.5,
      borderColor:
        "#FECACA",
      flexDirection:
        "row",
      alignItems:
        "center",
      paddingHorizontal: 14,
    },


    logoutIcon: {
      width: 45,
      height: 45,
      borderRadius: 14,
      backgroundColor:
        "#FEF2F2",
      justifyContent:
        "center",
      alignItems:
        "center",
    },


    logoutContent: {
      flex: 1,
      marginLeft: 12,
    },


    logoutTitle: {
      fontSize: 15,
      fontWeight:
        "900",
      color:
        "#DC2626",
    },


    logoutSubtitle: {
      fontSize: 11,
      color:
        "#64748B",
      marginTop: 3,
    },


    ownerFooterCard: {
      backgroundColor:
        "#FFFFFF",
      borderRadius: 22,
      padding: 22,
      alignItems:
        "center",
      borderWidth: 1,
      borderColor:
        "#E2E8F0",
    },


    ownerFooterIcon: {
      width: 48,
      height: 48,
      borderRadius: 15,
      backgroundColor:
        "#FFFBEB",
      justifyContent:
        "center",
      alignItems:
        "center",
      marginBottom: 10,
    },


    ownerFooterTitle: {
      fontSize: 18,
      fontWeight:
        "900",
      color:
        "#0F172A",
    },


    ownerFooterText: {
      fontSize: 12,
      color:
        "#64748B",
      marginTop: 6,
    },


    ownerFooterName: {
      fontSize: 16,
      fontWeight:
        "900",
      color:
        "#22C55E",
      marginTop: 6,
    },


    ownerFooterEmail: {
      fontSize: 12,
      color:
        "#64748B",
      marginTop: 3,
    },


    ownerFooterLine: {
      width: "70%",
      height: 1,
      backgroundColor:
        "#E2E8F0",
      marginVertical: 15,
    },


    ownerFooterBottom: {
      fontSize: 12,
      color:
        "#64748B",
      textAlign:
        "center",
    },

  });