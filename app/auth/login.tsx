
import React, {
  useRef,
  useState,
} from "react";

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
  Keyboard,
} from "react-native";

import {
  router,
} from "expo-router";

import {
  supabase,
} from "../../services/supabase";

import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  Store,
  ShieldCheck,
  ArrowLeft,
} from "lucide-react-native";


export default function Login() {

  const [email, setEmail] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const [showPassword, setShowPassword] =
    useState(false);


  const passwordRef =
    useRef<TextInput>(null);


  // =====================================================
  // CONNEXION
  // =====================================================

  async function login() {

    Keyboard.dismiss();


    if (!email.trim() || !password) {

      Alert.alert(
        "Informations manquantes",
        "Veuillez remplir votre adresse email et votre mot de passe."
      );

      return;
    }


    try {

      setLoading(true);


      const cleanEmail =
        email.trim().toLowerCase();


      console.log(
        "========================================"
      );

      console.log(
        "TENTATIVE DE CONNEXION"
      );

      console.log(
        "EMAIL :",
        cleanEmail
      );

      console.log(
        "========================================"
      );


      // =================================================
      // 1. CONNEXION SUPABASE
      // =================================================

      const {
        data,
        error,
      } =
        await supabase.auth.signInWithPassword({

          email: cleanEmail,

          password,

        });


      if (error) {

        console.log(
          "ERREUR AUTH :",
          error
        );


        let message =
          error.message;


        if (
          message
            .toLowerCase()
            .includes("email not confirmed")
        ) {

          message =
            "Votre adresse email n'est pas encore vérifiée. Vérifiez votre boîte mail puis réessayez.";

        }


        Alert.alert(
          "Connexion impossible",
          message
        );

        return;

      }


      const user =
        data.user;


      if (!user) {

        Alert.alert(
          "Erreur",
          "Utilisateur introuvable."
        );

        return;

      }


      console.log(
        "UTILISATEUR CONNECTÉ :",
        user.id
      );


      // =================================================
      // 2. VÉRIFICATION EMAIL
      // =================================================

      if (!user.email_confirmed_at) {

        Alert.alert(
          "Email non vérifié 📧",
          "Veuillez confirmer votre adresse email avant de vous connecter."
        );

        await supabase.auth.signOut();

        return;

      }


      // =================================================
      // 3. VÉRIFICATION DU RÔLE
      //
      // IMPORTANT :
      //
      // On vérifie le rôle AVANT la boutique.
      //
      // Le Super Admin et l'Admin peuvent ne pas avoir
      // de boutique.
      // =================================================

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
            user.id
          )

          .maybeSingle();


      if (roleError) {

        console.log(
          "ERREUR VÉRIFICATION RÔLE :",
          roleError
        );

      }


      console.log(
        "RÔLE UTILISATEUR :",
        roleData
      );


      // =================================================
      // 4. SUPER ADMIN
      //
      // NE PAS MODIFIER
      // =================================================

      if (
        roleData?.role ===
        "super_admin"
      ) {

        console.log(
          "SUPER ADMIN DÉTECTÉ"
        );


        // Vérification éventuelle du statut
        if (
          roleData.status &&
          roleData.status !== "active"
        ) {

          await supabase.auth.signOut();


          Alert.alert(
            "Compte désactivé",
            "Votre compte administrateur n'est pas actif."
          );


          return;

        }


        if (
          roleData.is_suspended ===
          true
        ) {

          await supabase.auth.signOut();


          Alert.alert(
            "Compte suspendu",
            "Votre compte administrateur est actuellement suspendu."
          );


          return;

        }


        // =================================================
        // IMPORTANT :
        //
        // AUCUNE VÉRIFICATION DE BOUTIQUE ICI.
        //
        // Le Super Admin n'a pas besoin de boutique.
        //
        // LOGIQUE CONSERVÉE
        // =================================================

        Alert.alert(
          "Bienvenue 👑",
          "Connexion Super Admin réussie.",
          [
            {
              text: "Continuer",

              onPress: () => {

                router.replace(
                  "/(tabs)/profile"
                );

              },

            },
          ]
        );


        return;

      }


      // =================================================
      // 5. ADMIN
      // =================================================

      if (
        roleData?.role ===
        "admin"
      ) {

        console.log(
          "ADMIN DÉTECTÉ"
        );


        if (
          roleData.status &&
          roleData.status !== "active"
        ) {

          await supabase.auth.signOut();


          Alert.alert(
            "Compte désactivé",
            "Votre compte administrateur n'est pas actif."
          );


          return;

        }


        if (
          roleData.is_suspended ===
          true
        ) {

          await supabase.auth.signOut();


          Alert.alert(
            "Compte suspendu",
            "Votre compte administrateur est actuellement suspendu."
          );


          return;

        }


        // =================================================
        // ADMIN
        //
        // L'ADMIN ACCÈDE DIRECTEMENT À :
        //
        // app/admin/admin-dashboard.tsx
        //
        // AUCUNE VÉRIFICATION DE BOUTIQUE.
        // =================================================

        Alert.alert(
          "Bienvenue 👋",
          "Connexion administrateur réussie.",
          [
            {
              text: "Continuer",

              onPress: () => {

                router.replace(
                  "/admin/admin-dashboard"
                );

              },

            },
          ]
        );


        return;

      }


      // =================================================
      // 6. UTILISATEUR / COMMERÇANT
      //
      // NE PAS MODIFIER
      //
      // Seulement maintenant, on vérifie la boutique.
      // =================================================

      console.log(
        "UTILISATEUR NORMAL / COMMERÇANT"
      );


      const {
        data: store,
        error: storeError,
      } =
        await supabase

          .from("stores")

          .select("id")

          .eq(
            "user_id",
            user.id
          )

          .maybeSingle();


      if (storeError) {

        console.log(
          "ERREUR STORE :",
          storeError
        );


        Alert.alert(
          "Erreur",
          "Impossible de vérifier votre boutique. Veuillez réessayer."
        );


        return;

      }


      // =================================================
      // 7. PAS DE BOUTIQUE
      // =================================================

      if (!store) {

        console.log(
          "AUCUNE BOUTIQUE TROUVÉE"
        );


        Alert.alert(
          "Boutique introuvable",
          "Ce compte n'a pas encore de boutique. Créez votre boutique pour continuer.",
          [
            {
              text: "Créer ma boutique",

              onPress: () => {

                router.replace(
                  "/merchant/create-store"
                );

              },

            },

            {
              text: "Annuler",

              style: "cancel",

            },

          ]
        );


        return;

      }


      // =================================================
      // 8. BOUTIQUE TROUVÉE
      // =================================================

      console.log(
        "BOUTIQUE TROUVÉE :",
        store.id
      );


      Alert.alert(
        "Bienvenue 👋",
        "Connexion réussie.",
        [
          {
            text: "Continuer",

            onPress: () => {

              router.replace(
                "/(tabs)/profile"
              );

            },

          },
        ]
      );


    }

    catch (error: any) {

      console.log(
        "ERREUR CONNEXION :",
        error
      );


      Alert.alert(
        "Erreur",
        error?.message ||
          "Une erreur est survenue pendant la connexion."
      );

    }

    finally {

      setLoading(false);

    }

  }


  // =====================================================
  // RETOUR
  // =====================================================

  function goBack() {

    Keyboard.dismiss();

    router.back();

  }


  // =====================================================
  // ÉCRAN
  // =====================================================

  return (

    <KeyboardAvoidingView

      style={
        styles.screen
      }

      behavior={
        Platform.OS === "ios"
          ? "padding"
          : "height"
      }

    >

      <ScrollView

        style={
          styles.scrollView
        }

        contentContainerStyle={
          styles.scrollContent
        }

        keyboardShouldPersistTaps="handled"

        keyboardDismissMode={
          Platform.OS === "ios"
            ? "interactive"
            : "on-drag"
        }

        showsVerticalScrollIndicator={
          false
        }

      >

        {/* =================================================
            RETOUR
        ================================================= */}

        <TouchableOpacity

          style={
            styles.backButton
          }

          onPress={
            goBack
          }

          activeOpacity={
            0.75
          }

        >

          <ArrowLeft
            size={21}
            color="#0F172A"
          />

        </TouchableOpacity>


        {/* =================================================
            LOGO
        ================================================= */}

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
            styles.brand
          }
        >
          MarketSev
        </Text>


        <Text
          style={
            styles.title
          }
        >
          Bienvenue !
        </Text>


        <Text
          style={
            styles.subtitle
          }
        >
          Connectez-vous à votre espace
          commerçant pour gérer votre boutique.
        </Text>


        {/* =================================================
            CARD CONNEXION
        ================================================= */}

        <View
          style={
            styles.card
          }
        >

          {/* EMAIL */}

          <View
            style={
              styles.labelContainer
            }
          >

            <Text
              style={
                styles.label
              }
            >
              Adresse email
            </Text>

          </View>


          <View
            style={
              styles.inputContainer
            }
          >

            <View
              style={
                styles.inputIcon
              }
            >

              <Mail
                size={20}
                color="#22C55E"
              />

            </View>


            <TextInput

              style={
                styles.input
              }

              placeholder="exemple@email.com"

              placeholderTextColor="#94A3B8"

              value={
                email
              }

              onChangeText={
                setEmail
              }

              keyboardType="email-address"

              autoCapitalize="none"

              autoCorrect={
                false
              }

              autoComplete="email"

              returnKeyType="next"

              onSubmitEditing={() => {

                passwordRef.current?.focus();

              }}

              blurOnSubmit={
                false
              }

              textContentType="emailAddress"

            />

          </View>


          {/* MOT DE PASSE */}

          <View
            style={
              styles.labelContainerPassword
            }
          >

            <Text
              style={
                styles.label
              }
            >
              Mot de passe
            </Text>

          </View>


          <View
            style={
              styles.inputContainer
            }
          >

            <View
              style={
                styles.inputIcon
              }
            >

              <Lock
                size={20}
                color="#22C55E"
              />

            </View>


            <TextInput

              ref={
                passwordRef
              }

              style={
                styles.input
              }

              placeholder="Votre mot de passe"

              placeholderTextColor="#94A3B8"

              value={
                password
              }

              onChangeText={
                setPassword
              }

              secureTextEntry={
                !showPassword
              }

              autoCapitalize="none"

              autoCorrect={
                false
              }

              autoComplete="password"

              textContentType="password"

              returnKeyType="done"

              onSubmitEditing={
                login
              }

            />


            <TouchableOpacity

              style={
                styles.eyeButton
              }

              onPress={() =>
                setShowPassword(
                  !showPassword
                )
              }

              activeOpacity={
                0.7
              }

            >

              {showPassword ? (

                <EyeOff
                  size={21}
                  color="#64748B"
                />

              ) : (

                <Eye
                  size={21}
                  color="#64748B"
                />

              )}

            </TouchableOpacity>

          </View>


          {/* BOUTON CONNEXION */}

          <TouchableOpacity

            style={[
              styles.loginButton,

              loading &&
                styles.disabledButton,

            ]}

            onPress={
              login
            }

            disabled={
              loading
            }

            activeOpacity={
              0.85
            }

          >

            {loading ? (

              <ActivityIndicator
                size="small"
                color="#FFFFFF"
              />

            ) : (

              <>

                <LogIn
                  size={20}
                  color="#FFFFFF"
                />

                <Text
                  style={
                    styles.loginButtonText
                  }
                >
                  Se connecter
                </Text>

              </>

            )}

          </TouchableOpacity>


          {/* SÉCURITÉ */}

          <View
            style={
              styles.security
            }
          >

            <ShieldCheck
              size={17}
              color="#22C55E"
            />

            <Text
              style={
                styles.securityText
              }
            >
              Votre connexion est sécurisée
            </Text>

          </View>

        </View>


        {/* =================================================
            CRÉATION BOUTIQUE
        ================================================= */}

        <View
          style={
            styles.createSection
          }
        >

          <Text
            style={
              styles.noAccount
            }
          >
            Vous n'avez pas encore de boutique ?
          </Text>


          <TouchableOpacity

            style={
              styles.createButton
            }

            onPress={() => {

              Keyboard.dismiss();

              router.push(
                "/merchant/create-store"
              );

            }}

            activeOpacity={
              0.8
            }

          >

            <Store
              size={20}
              color="#22C55E"
            />

            <Text
              style={
                styles.createButtonText
              }
            >
              Créer ma boutique
            </Text>

          </TouchableOpacity>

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
            MarketSev 🇨🇩
          </Text>


          <Text
            style={
              styles.footerText
            }
          >
            Votre marché en ligne en RDC
          </Text>

        </View>


      </ScrollView>

    </KeyboardAvoidingView>

  );

}


// =======================================================
// STYLES
// =======================================================

const styles =
  StyleSheet.create({

    screen: {
      flex: 1,
      backgroundColor:
        "#F8FAFC",
    },


    scrollView: {
      flex: 1,
    },


    scrollContent: {
      flexGrow: 1,
      paddingHorizontal: 20,
      paddingTop: 25,
      paddingBottom: 45,
    },


    // ===================================================
    // RETOUR
    // ===================================================

    backButton: {
      width: 44,
      height: 44,
      borderRadius: 14,
      backgroundColor:
        "#FFFFFF",
      justifyContent:
        "center",
      alignItems:
        "center",
      borderWidth: 1,
      borderColor:
        "#E2E8F0",
      marginBottom: 25,
    },


    // ===================================================
    // LOGO
    // ===================================================

    logoContainer: {
      alignSelf:
        "center",
      width: 95,
      height: 95,
      borderRadius: 28,
      backgroundColor:
        "#FFFFFF",
      justifyContent:
        "center",
      alignItems:
        "center",
      borderWidth: 1,
      borderColor:
        "#E2E8F0",
      shadowColor:
        "#0F172A",
      shadowOffset: {
        width: 0,
        height: 5,
      },
      shadowOpacity:
        0.07,
      shadowRadius:
        10,
      elevation: 4,
    },


    logo: {
      width: 75,
      height: 75,
      resizeMode:
        "contain",
    },


    brand: {
      textAlign:
        "center",
      fontSize: 17,
      fontWeight:
        "800",
      color:
        "#22C55E",
      marginTop: 14,
    },


    title: {
      textAlign:
        "center",
      fontSize: 28,
      fontWeight:
        "800",
      color:
        "#0F172A",
      marginTop: 6,
    },


    subtitle: {
      textAlign:
        "center",
      fontSize: 14,
      lineHeight: 21,
      color:
        "#64748B",
      marginTop: 8,
      marginBottom: 25,
      paddingHorizontal: 8,
    },


    // ===================================================
    // CARD
    // ===================================================

    card: {
      backgroundColor:
        "#FFFFFF",
      borderRadius: 22,
      padding: 18,
      borderWidth: 1,
      borderColor:
        "#E2E8F0",
      shadowColor:
        "#0F172A",
      shadowOffset: {
        width: 0,
        height: 4,
      },
      shadowOpacity:
        0.04,
      shadowRadius:
        10,
      elevation: 3,
    },


    // ===================================================
    // LABEL
    // ===================================================

    labelContainer: {
      marginBottom: 8,
    },


    labelContainerPassword: {
      marginTop: 17,
      marginBottom: 8,
    },


    label: {
      fontSize: 13,
      fontWeight:
        "700",
      color:
        "#334155",
    },


    // ===================================================
    // INPUT
    // ===================================================

    inputContainer: {
      minHeight: 55,
      borderRadius: 15,
      backgroundColor:
        "#F8FAFC",
      borderWidth: 1,
      borderColor:
        "#E2E8F0",
      flexDirection:
        "row",
      alignItems:
        "center",
    },


    inputIcon: {
      width: 48,
      alignItems:
        "center",
      justifyContent:
        "center",
    },


    input: {
      flex: 1,
      minHeight: 53,
      fontSize: 15,
      color:
        "#0F172A",
      paddingRight: 8,
    },


    eyeButton: {
      width: 48,
      height: 53,
      justifyContent:
        "center",
      alignItems:
        "center",
    },


    // ===================================================
    // CONNEXION
    // ===================================================

    loginButton: {
      height: 56,
      borderRadius: 16,
      backgroundColor:
        "#22C55E",
      flexDirection:
        "row",
      justifyContent:
        "center",
      alignItems:
        "center",
      marginTop: 20,
      elevation: 4,
      shadowColor:
        "#22C55E",
      shadowOffset: {
        width: 0,
        height: 4,
      },
      shadowOpacity:
        0.18,
      shadowRadius:
        8,
    },


    disabledButton: {
      opacity: 0.7,
    },


    loginButtonText: {
      color:
        "#FFFFFF",
      fontSize: 15,
      fontWeight:
        "800",
      marginLeft: 8,
    },


    security: {
      flexDirection:
        "row",
      justifyContent:
        "center",
      alignItems:
        "center",
      marginTop: 15,
    },


    securityText: {
      fontSize: 11,
      color:
        "#64748B",
      marginLeft: 5,
    },


    // ===================================================
    // CRÉATION
    // ===================================================

    createSection: {
      alignItems:
        "center",
      marginTop: 25,
    },


    noAccount: {
      fontSize: 13,
      color:
        "#64748B",
      marginBottom: 12,
      textAlign:
        "center",
    },


    createButton: {
      minHeight: 52,
      width: "100%",
      borderRadius: 16,
      backgroundColor:
        "#FFFFFF",
      borderWidth: 1.5,
      borderColor:
        "#BBF7D0",
      flexDirection:
        "row",
      justifyContent:
        "center",
      alignItems:
        "center",
    },


    createButtonText: {
      color:
        "#16A34A",
      fontSize: 14,
      fontWeight:
        "800",
      marginLeft: 8,
    },


    // ===================================================
    // FOOTER
    // ===================================================

    footer: {
      alignItems:
        "center",
      marginTop: 35,
    },


    footerBrand: {
      fontSize: 14,
      fontWeight:
        "800",
      color:
        "#0F172A",
    },


    footerText: {
      fontSize: 11,
      color:
        "#94A3B8",
      marginTop: 4,
    },

  });

