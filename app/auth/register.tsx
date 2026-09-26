import React, { useState } from "react";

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
  Linking,
} from "react-native";

import { router } from "expo-router";

import {
  Mail,
  Lock,
  User,
  Phone,
  CheckCircle2,
  RefreshCw,
  ArrowLeft,
  ExternalLink,
  ShieldCheck,
} from "lucide-react-native";

import { supabase } from "../../services/supabase";


export default function Register() {

  // =====================================================
  // ÉTATS
  // =====================================================

  const [nom, setNom] = useState("");

  const [telephone, setTelephone] = useState("");

  const [email, setEmail] = useState("");

  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);

  const [resending, setResending] = useState(false);

  const [verificationStep, setVerificationStep] =
    useState(false);


  // =====================================================
  // CRÉATION DU COMPTE
  // =====================================================

  async function createAccount() {

    if (
      !nom.trim() ||
      !telephone.trim() ||
      !email.trim() ||
      !password.trim()
    ) {

      Alert.alert(
        "Informations manquantes",
        "Veuillez remplir tous les champs."
      );

      return;
    }


    if (password.length < 6) {

      Alert.alert(
        "Mot de passe",
        "Le mot de passe doit contenir au moins 6 caractères."
      );

      return;
    }


    const cleanEmail =
      email.trim().toLowerCase();


    try {

      setLoading(true);


      console.log(
        "Création du compte client..."
      );


      const {
        data,
        error,
      } =
        await supabase.auth.signUp({

          email: cleanEmail,

          password,

          options: {

            data: {
              full_name: nom.trim(),
              role: "client",
            },

          },

        });


      if (error) {

        console.log(
          "ERREUR SIGNUP :",
          error
        );

        throw error;

      }


      if (!data.user) {

        throw new Error(
          "Impossible de créer le compte."
        );

      }


      console.log(
        "CLIENT CREE :",
        data.user.id
      );


      // =================================================
      // PROFIL CLIENT
      // =================================================

      const {
        error: profileError,
      } =
        await supabase

          .from("profiles")

          .insert({

            id: data.user.id,

            nom:
              nom.trim(),

            email:
              cleanEmail,

            telephone:
              telephone.trim(),

            role:
              "client",

          });


      if (profileError) {

        console.log(
          "ERREUR PROFIL :",
          profileError
        );

        /*
         * Le compte Auth existe déjà.
         * On ne bloque pas l'utilisateur ici.
         * La confirmation email reste prioritaire.
         */

      }


      // =================================================
      // ÉTAPE VÉRIFICATION EMAIL
      // =================================================

      setVerificationStep(true);


      Alert.alert(

        "Vérification nécessaire 📧",

        `Un email de confirmation a été envoyé à ${cleanEmail}. Vérifiez votre boîte mail avant de continuer.`

      );


    } catch (error: any) {

      console.log(
        "ERREUR CREATION CLIENT :",
        error
      );


      let message =
        error?.message ||
        "Impossible de créer votre compte.";


      const lowerMessage =
        message.toLowerCase();


      if (
        lowerMessage.includes(
          "already registered"
        ) ||
        lowerMessage.includes(
          "user already registered"
        )
      ) {

        message =
          "Cette adresse email est déjà utilisée. Essayez de vous connecter.";

      }


      Alert.alert(
        "Création impossible",
        message
      );


    } finally {

      setLoading(false);

    }

  }


  // =====================================================
  // RENVOYER EMAIL
  // =====================================================

  async function resendVerificationEmail() {

    const cleanEmail =
      email.trim().toLowerCase();


    if (!cleanEmail) {

      Alert.alert(
        "Email",
        "Adresse email introuvable."
      );

      return;

    }


    try {

      setResending(true);


      const {
        error,
      } =
        await supabase.auth.resend({

          type: "signup",

          email:
            cleanEmail,

        });


      if (error) {

        throw error;

      }


      Alert.alert(

        "Email envoyé 📧",

        "Un nouvel email de confirmation a été envoyé. Vérifiez également votre dossier spam."

      );


    } catch (error: any) {

      console.log(
        "ERREUR RENVOI :",
        error
      );


      Alert.alert(

        "Impossible",

        error?.message ||
        "Impossible de renvoyer l'email."

      );


    } finally {

      setResending(false);

    }

  }


  // =====================================================
  // OUVRIR APPLICATION EMAIL
  // =====================================================

  async function openEmailApp() {

    try {

      const supported =
        await Linking.canOpenURL(
          "mailto:"
        );


      if (supported) {

        await Linking.openURL(
          "mailto:"
        );

      } else {

        Alert.alert(

          "Email",

          "Ouvrez votre application de messagerie et recherchez l'email de confirmation MarketSev."

        );

      }

    } catch {

      Alert.alert(

        "Email",

        "Ouvrez votre boîte mail et recherchez le message de confirmation MarketSev."

      );

    }

  }


  // =====================================================
  // RETOUR À L'INSCRIPTION
  // =====================================================

  function goBackToRegister() {

    setVerificationStep(false);

  }


  // =====================================================
  // ÉCRAN VÉRIFICATION
  // =====================================================

  if (verificationStep) {

    return (

      <KeyboardAvoidingView

        style={
          styles.screen
        }

        behavior={
          Platform.OS === "ios"
            ? "padding"
            : undefined
        }

      >

        <ScrollView

          contentContainerStyle={
            styles.verificationContent
          }

          keyboardShouldPersistTaps="handled"

          showsVerticalScrollIndicator={
            false
          }

        >

          {/* RETOUR */}

          <TouchableOpacity

            style={
              styles.backButton
            }

            onPress={
              goBackToRegister
            }

            activeOpacity={
              0.8
            }

          >

            <ArrowLeft
              size={22}
              color="#0F172A"
            />

          </TouchableOpacity>


          {/* ICÔNE */}

          <View
            style={
              styles.emailIcon
            }
          >

            <Mail
              size={43}
              color="#22C55E"
            />

          </View>


          <Text
            style={
              styles.verificationTitle
            }
          >
            Vérifiez votre email
          </Text>


          <Text
            style={
              styles.verificationSubtitle
            }
          >
            Nous avons envoyé un lien de
            confirmation à :
          </Text>


          {/* EMAIL */}

          <View
            style={
              styles.emailBox
            }
          >

            <Mail
              size={20}
              color="#22C55E"
            />

            <Text
              style={
                styles.emailText
              }
            >
              {email}
            </Text>

          </View>


          {/* INSTRUCTIONS */}

          <View
            style={
              styles.instructionCard
            }
          >

            <View
              style={
                styles.instructionIcon
              }
            >

              <ShieldCheck
                size={22}
                color="#22C55E"
              />

            </View>


            <View
              style={
                styles.instructionContent
              }
            >

              <Text
                style={
                  styles.instructionTitle
                }
              >
                Comment faire ?
              </Text>


              <Text
                style={
                  styles.instructionText
                }
              >
                1. Ouvrez votre boîte mail.
                {"\n\n"}
                2. Recherchez l'email envoyé
                par MarketSev.
                {"\n\n"}
                3. Cliquez sur le lien de
                confirmation.
                {"\n\n"}
                4. Revenez ensuite dans
                l'application.
              </Text>

            </View>

          </View>


          {/* OUVRIR EMAIL */}

          <TouchableOpacity

            style={
              styles.emailButton
            }

            onPress={
              openEmailApp
            }

            activeOpacity={
              0.85
            }

          >

            <Mail
              size={20}
              color="#208AEF"
            />

            <Text
              style={
                styles.emailButtonText
              }
            >
              Ouvrir ma boîte mail
            </Text>

            <ExternalLink
              size={18}
              color="#208AEF"
            />

          </TouchableOpacity>


          {/* J'AI VÉRIFIÉ */}

          <TouchableOpacity

            style={
              styles.loginButton
            }

            onPress={() =>
              router.replace(
                "/auth/login"
              )
            }

            activeOpacity={
              0.85
            }

          >

            <CheckCircle2
              size={21}
              color="#FFFFFF"
            />

            <Text
              style={
                styles.loginButtonText
              }
            >
              J'ai vérifié mon email
            </Text>

          </TouchableOpacity>


          {/* RENVOYER */}

          <TouchableOpacity

            style={
              styles.resendButton
            }

            onPress={
              resendVerificationEmail
            }

            disabled={
              resending
            }

            activeOpacity={
              0.7
            }

          >

            {resending ? (

              <ActivityIndicator
                size="small"
                color="#22C55E"
              />

            ) : (

              <RefreshCw
                size={18}
                color="#22C55E"
              />

            )}


            <Text
              style={
                styles.resendText
              }
            >
              {resending
                ? "Envoi en cours..."
                : "Renvoyer l'email"}
            </Text>

          </TouchableOpacity>


          <Text
            style={
              styles.helpText
            }
          >
            Vous ne trouvez pas l'email ?
            Vérifiez votre dossier spam ou
            courrier indésirable.
          </Text>


          <Text
            style={
              styles.securityText
            }
          >
            🔒 Votre compte est protégé par
            la vérification de votre adresse email.
          </Text>

        </ScrollView>

      </KeyboardAvoidingView>

    );

  }


  // =====================================================
  // FORMULAIRE
  // =====================================================

  return (

    <KeyboardAvoidingView

      style={
        styles.screen
      }

      behavior={
        Platform.OS === "ios"
          ? "padding"
          : undefined
      }

    >

      <ScrollView

        contentContainerStyle={
          styles.container
        }

        keyboardShouldPersistTaps="handled"

        showsVerticalScrollIndicator={
          false
        }

      >

        <Text
          style={
            styles.logo
          }
        >
          🛒 MarketSev
        </Text>


        <Text
          style={
            styles.title
          }
        >
          Créer un compte
        </Text>


        <Text
          style={
            styles.subtitle
          }
        >
          Rejoignez MarketSev et découvrez
          les produits disponibles près de vous.
        </Text>


        {/* NOM */}

        <View
          style={
            styles.inputBox
          }
        >

          <User
            size={20}
            color="#22C55E"
          />

          <TextInput

            placeholder="Nom complet"

            placeholderTextColor="#94A3B8"

            value={
              nom
            }

            onChangeText={
              setNom
            }

            style={
              styles.input
            }

            autoCapitalize="words"

            autoCorrect={
              false
            }

          />

        </View>


        {/* TELEPHONE */}

        <View
          style={
            styles.inputBox
          }
        >

          <Phone
            size={20}
            color="#22C55E"
          />

          <TextInput

            placeholder="Téléphone"

            placeholderTextColor="#94A3B8"

            value={
              telephone
            }

            onChangeText={
              setTelephone
            }

            keyboardType="phone-pad"

            style={
              styles.input
            }

          />

        </View>


        {/* EMAIL */}

        <View
          style={
            styles.inputBox
          }
        >

          <Mail
            size={20}
            color="#22C55E"
          />

          <TextInput

            placeholder="Email"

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

            style={
              styles.input
            }

          />

        </View>


        {/* PASSWORD */}

        <View
          style={
            styles.inputBox
          }
        >

          <Lock
            size={20}
            color="#22C55E"
          />

          <TextInput

            placeholder="Mot de passe"

            placeholderTextColor="#94A3B8"

            value={
              password
            }

            onChangeText={
              setPassword
            }

            secureTextEntry

            autoCapitalize="none"

            autoCorrect={
              false
            }

            style={
              styles.input
            }

          />

        </View>


        {/* BOUTON */}

        <TouchableOpacity

          style={[
            styles.button,

            loading &&
              styles.buttonDisabled,
          ]}

          onPress={
            createAccount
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
              color="#FFFFFF"
            />

          ) : (

            <Text
              style={
                styles.buttonText
              }
            >
              Créer mon compte
            </Text>

          )}

        </TouchableOpacity>


        {/* LOGIN */}

        <TouchableOpacity

          onPress={() =>
            router.push(
              "/auth/login"
            )
          }

          activeOpacity={
            0.7
          }

        >

          <Text
            style={
              styles.login
            }
          >
            J'ai déjà un compte
          </Text>

        </TouchableOpacity>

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
        "#F5F9FF",
    },


    container: {
      flexGrow: 1,
      justifyContent:
        "center",
      padding: 25,
      paddingBottom: 45,
    },


    logo: {
      textAlign:
        "center",
      fontSize: 30,
      fontWeight:
        "bold",
      color:
        "#1FAF5A",
      marginBottom: 15,
    },


    title: {
      textAlign:
        "center",
      fontSize: 25,
      fontWeight:
        "800",
      color:
        "#1565C0",
      marginBottom: 8,
    },


    subtitle: {
      textAlign:
        "center",
      fontSize: 13,
      lineHeight: 19,
      color:
        "#64748B",
      marginBottom: 28,
    },


    inputBox: {
      width:
        "100%",
      minHeight: 56,
      backgroundColor:
        "#FFFFFF",
      borderWidth: 1,
      borderColor:
        "#D8EDE0",
      borderRadius: 14,
      flexDirection:
        "row",
      alignItems:
        "center",
      paddingHorizontal: 15,
      marginBottom: 15,
    },


    input: {
      flex: 1,
      marginLeft: 10,
      minHeight: 54,
      fontSize: 15,
      color:
        "#111827",
    },


    button: {
      width:
        "100%",
      minHeight: 56,
      backgroundColor:
        "#1FAF5A",
      paddingHorizontal: 15,
      borderRadius: 14,
      marginTop: 8,
      alignItems:
        "center",
      justifyContent:
        "center",
    },


    buttonDisabled: {
      opacity: 0.7,
    },


    buttonText: {
      color:
        "#FFFFFF",
      textAlign:
        "center",
      fontWeight:
        "800",
      fontSize: 16,
    },


    login: {
      textAlign:
        "center",
      marginTop: 25,
      color:
        "#1565C0",
      fontWeight:
        "700",
      fontSize: 14,
    },


    // ===================================================
    // VERIFICATION
    // ===================================================

    verificationContent: {
      flexGrow: 1,
      paddingHorizontal: 20,
      paddingTop: 25,
      paddingBottom: 45,
    },


    backButton: {
      width: 45,
      height: 45,
      borderRadius: 14,
      backgroundColor:
        "#FFFFFF",
      alignItems:
        "center",
      justifyContent:
        "center",
      borderWidth: 1,
      borderColor:
        "#E2E8F0",
      marginBottom: 28,
    },


    emailIcon: {
      width: 88,
      height: 88,
      borderRadius: 27,
      backgroundColor:
        "#DCFCE7",
      alignItems:
        "center",
      justifyContent:
        "center",
      alignSelf:
        "center",
      marginBottom: 22,
    },


    verificationTitle: {
      textAlign:
        "center",
      fontSize: 27,
      fontWeight:
        "800",
      color:
        "#0F172A",
    },


    verificationSubtitle: {
      textAlign:
        "center",
      marginTop: 9,
      fontSize: 14,
      lineHeight: 21,
      color:
        "#64748B",
    },


    emailBox: {
      flexDirection:
        "row",
      alignItems:
        "center",
      justifyContent:
        "center",
      backgroundColor:
        "#ECFDF5",
      borderWidth: 1,
      borderColor:
        "#BBF7D0",
      borderRadius: 15,
      paddingHorizontal: 15,
      paddingVertical: 14,
      marginTop: 18,
    },


    emailText: {
      flexShrink: 1,
      marginLeft: 8,
      fontSize: 14,
      fontWeight:
        "700",
      color:
        "#166534",
    },


    instructionCard: {
      flexDirection:
        "row",
      backgroundColor:
        "#FFFFFF",
      borderRadius: 18,
      borderWidth: 1,
      borderColor:
        "#E2E8F0",
      padding: 16,
      marginTop: 20,
    },


    instructionIcon: {
      width: 43,
      height: 43,
      borderRadius: 13,
      backgroundColor:
        "#ECFDF5",
      alignItems:
        "center",
      justifyContent:
        "center",
    },


    instructionContent: {
      flex: 1,
      marginLeft: 12,
    },


    instructionTitle: {
      fontSize: 15,
      fontWeight:
        "800",
      color:
        "#0F172A",
    },


    instructionText: {
      marginTop: 8,
      fontSize: 13,
      lineHeight: 20,
      color:
        "#64748B",
    },


    emailButton: {
      height: 54,
      borderRadius: 15,
      backgroundColor:
        "#FFFFFF",
      borderWidth: 1.5,
      borderColor:
        "#BFDBFE",
      flexDirection:
        "row",
      alignItems:
        "center",
      justifyContent:
        "center",
      marginTop: 18,
    },


    emailButtonText: {
      marginHorizontal: 9,
      color:
        "#208AEF",
      fontSize: 14,
      fontWeight:
        "800",
    },


    loginButton: {
      height: 56,
      borderRadius: 15,
      backgroundColor:
        "#22C55E",
      flexDirection:
        "row",
      alignItems:
        "center",
      justifyContent:
        "center",
      marginTop: 12,
    },


    loginButtonText: {
      color:
        "#FFFFFF",
      fontSize: 15,
      fontWeight:
        "800",
      marginLeft: 8,
    },


    resendButton: {
      height: 52,
      flexDirection:
        "row",
      alignItems:
        "center",
      justifyContent:
        "center",
      marginTop: 5,
    },


    resendText: {
      color:
        "#22C55E",
      fontSize: 14,
      fontWeight:
        "700",
      marginLeft: 8,
    },


    helpText: {
      textAlign:
        "center",
      color:
        "#64748B",
      fontSize: 12,
      lineHeight: 18,
      marginTop: 13,
      paddingHorizontal: 15,
    },


    securityText: {
      textAlign:
        "center",
      color:
        "#94A3B8",
      fontSize: 11,
      lineHeight: 17,
      marginTop: 25,
      paddingHorizontal: 10,
    },

  });