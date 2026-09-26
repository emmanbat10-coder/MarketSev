import React, { useState } from "react";

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";

import { router } from "expo-router";

import * as Location from "expo-location";

import { supabase } from "../../services/supabase";

import {
  Store,
  User,
  Mail,
  Lock,
  MapPin,
  Building2,
  Map,
  Navigation,
  Phone,
  CheckCircle2,
  ChevronRight,
  Eye,
  EyeOff,
} from "lucide-react-native";

// =======================================================
// COMPOSANT CHAMP
// IMPORTANT : en dehors de CreateStore
// pour éviter que le clavier se ferme à chaque frappe.
// =======================================================

function FormField({
  icon,
  label,
  placeholder,
  value,
  onChangeText,
  keyboardType,
  secureTextEntry,
  required,
  helper,
  rightElement,
}: {
  icon: React.ReactNode;
  label: string;
  placeholder: string;
  value: string;
  onChangeText: (text: string) => void;
  keyboardType?: any;
  secureTextEntry?: boolean;
  required?: boolean;
  helper?: string;
  rightElement?: React.ReactNode;
}) {
  return (
    <View style={styles.fieldContainer}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>

        {required && (
          <Text style={styles.required}>*</Text>
        )}
      </View>

      <View style={styles.inputWrapper}>
        <View style={styles.inputIcon}>
          {icon}
        </View>

        <TextInput
          style={[
            styles.input,
            rightElement
              ? styles.inputWithRightElement
              : null,
          ]}
          placeholder={placeholder}
          placeholderTextColor="#94A3B8"
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType}
          secureTextEntry={secureTextEntry}
          autoCapitalize="none"
          autoCorrect={false}
          blurOnSubmit={false}
        />

        {rightElement && (
          <View style={styles.rightElement}>
            {rightElement}
          </View>
        )}
      </View>

      {helper && (
        <Text style={styles.helper}>
          {helper}
        </Text>
      )}
    </View>
  );
}

// =======================================================
// CREATE STORE
// =======================================================

export default function CreateStore() {
  const [loading, setLoading] = useState(false);

  // =====================================================
  // LOCALISATION GPS
  // =====================================================

  const [locationLoading, setLocationLoading] =
    useState(false);

  const [latitude, setLatitude] =
    useState<number | null>(null);

  const [longitude, setLongitude] =
    useState<number | null>(null);

  // =====================================================
  // COMPTE COMMERÇANT
  // =====================================================

  const [nomProprietaire, setNomProprietaire] =
    useState("");

  const [email, setEmail] =
    useState("");

  const [password, setPassword] =
    useState("");

  // =====================================================
  // VISIBILITÉ DU MOT DE PASSE
  // =====================================================

  const [showPassword, setShowPassword] =
    useState(false);

  // =====================================================
  // BOUTIQUE
  // =====================================================

  const [nomBoutique, setNomBoutique] =
    useState("");

  // =====================================================
  // LOCALISATION
  // =====================================================

  const [ville, setVille] =
    useState("");

  const [commune, setCommune] =
    useState("");

  const [quartier, setQuartier] =
    useState("");

  const [avenue, setAvenue] =
    useState("");

  const [numeroMagasin, setNumeroMagasin] =
    useState("");

  // =====================================================
  // CONTACT
  // =====================================================

  const [whatsapp, setWhatsapp] =
    useState("");

  // =====================================================
  // FORMATAGE WHATSAPP RDC
  // =====================================================

  const formatWhatsApp = (value: string) => {
    let phone = value.replace(/\D/g, "");

    if (phone.startsWith("243")) {
      phone = phone.slice(3);
    }

    if (phone.startsWith("0")) {
      phone = phone.slice(1);
    }

    phone = phone.slice(0, 9);

    return "+243" + phone;
  };

  // =====================================================
  // VÉRIFIER SI LES NOUVEAUX COMMERÇANTS SONT AUTORISÉS
  // =====================================================

  const checkNewMerchantsAllowed =
    async (): Promise<boolean> => {
      try {
        const {
          data,
          error,
        } = await supabase.rpc(
          "is_new_merchant_allowed"
        );

        console.log(
          "🔐 AUTORISATION NOUVEAUX COMMERÇANTS :",
          data
        );

        if (error) {
          console.log(
            "❌ ERREUR RPC NOUVEAUX COMMERÇANTS :",
            error
          );

          Alert.alert(
            "Création impossible",
            "Impossible de vérifier si la création des boutiques est autorisée. Veuillez réessayer."
          );

          return false;
        }

        // =================================================
        // CRÉATION INTERDITE
        // =================================================

        if (data !== true) {
          Alert.alert(
            "Création désactivée",
            "La création de nouvelles boutiques est actuellement désactivée par l'administration de MarketSev."
          );

          return false;
        }

        // =================================================
        // CRÉATION AUTORISÉE
        // =================================================

        return true;
      } catch (error) {
        console.log(
          "❌ ERREUR CONTRÔLE NOUVEAUX COMMERÇANTS :",
          error
        );

        Alert.alert(
          "Création impossible",
          "Impossible de vérifier les paramètres de création des boutiques. Veuillez réessayer."
        );

        return false;
      }
    };

  // =====================================================
  // LOCALISER AUTOMATIQUEMENT LA BOUTIQUE
  // =====================================================

  const localiserBoutique = async () => {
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
          "Active la localisation de ton téléphone puis réessaie."
        );

        return;
      }

      // =================================================
      // DEMANDER L'AUTORISATION
      // =================================================

      const { status } =
        await Location.requestForegroundPermissionsAsync();

      if (status !== "granted") {
        Alert.alert(
          "Autorisation nécessaire",
          "MarketSev a besoin de votre position pour enregistrer automatiquement l'emplacement de votre boutique."
        );

        return;
      }

      // =================================================
      // RÉCUPÉRER LA POSITION ACTUELLE
      // =================================================

      const location =
        await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });

      const currentLatitude =
        location.coords.latitude;

      const currentLongitude =
        location.coords.longitude;

      // =================================================
      // ENREGISTRER LA POSITION EN MÉMOIRE
      // =================================================

      setLatitude(currentLatitude);
      setLongitude(currentLongitude);

      console.log(
        "📍 POSITION BOUTIQUE :",
        {
          latitude: currentLatitude,
          longitude: currentLongitude,
        }
      );

      Alert.alert(
        "Position enregistrée",
        "La position actuelle a été enregistrée. Assurez-vous d'être actuellement dans votre boutique : MarketSev utilisera cette position comme emplacement de votre boutique."
      );
    } catch (error) {
      console.log(
        "❌ ERREUR LOCALISATION BOUTIQUE :",
        error
      );

      Alert.alert(
        "Erreur de localisation",
        "Impossible de récupérer votre position. Vérifiez que la localisation de votre téléphone est activée puis réessayez."
      );
    } finally {
      setLocationLoading(false);
    }
  };

  // =====================================================
  // CRÉER LA BOUTIQUE
  // =====================================================

  const createStore = async () => {
    // ===================================================
    // 1. VÉRIFIER SI LES NOUVEAUX COMMERÇANTS SONT AUTORISÉS
    // ===================================================

    const merchantsAllowed =
      await checkNewMerchantsAllowed();

    if (!merchantsAllowed) {
      return;
    }

    // ===================================================
    // 2. CHAMPS OBLIGATOIRES
    // ===================================================

    if (
      !nomProprietaire.trim() ||
      !email.trim() ||
      !password.trim() ||
      !nomBoutique.trim() ||
      !ville.trim() ||
      !whatsapp.trim()
    ) {
      Alert.alert(
        "Informations manquantes",
        "Veuillez remplir votre nom, votre email, votre mot de passe, le nom de votre boutique, votre ville et votre numéro WhatsApp."
      );

      return;
    }

    // ===================================================
    // 3. MOT DE PASSE
    // ===================================================

    if (password.length < 6) {
      Alert.alert(
        "Mot de passe",
        "Le mot de passe doit contenir au moins 6 caractères."
      );

      return;
    }

    // ===================================================
    // 4. VILLE
    // ===================================================

    const villeNormalisee =
      ville.trim().toLowerCase();

    if (!villeNormalisee) {
      Alert.alert(
        "Ville obligatoire",
        "Veuillez saisir votre ville."
      );

      return;
    }

    // ===================================================
    // 5. BUKAVU UNIQUEMENT
    // ===================================================

    if (villeNormalisee !== "bukavu") {
      Alert.alert(
        "Ville non disponible",
        "Pour le moment, MarketSev accepte uniquement les boutiques situées à Bukavu."
      );

      return;
    }

    // ===================================================
    // 6. FORMATAGE WHATSAPP
    // ===================================================

    const formattedWhatsapp =
      formatWhatsApp(whatsapp);

    if (formattedWhatsapp.length !== 13) {
      Alert.alert(
        "Numéro WhatsApp incorrect",
        "Veuillez entrer un numéro congolais valide de 9 chiffres."
      );

      return;
    }

    try {
      setLoading(true);

      // =================================================
      // 7. DEUXIÈME VÉRIFICATION DE SÉCURITÉ
      // =================================================

      const merchantsStillAllowed =
        await checkNewMerchantsAllowed();

      if (!merchantsStillAllowed) {
        return;
      }

      // =================================================
      // 8. VÉRIFIER S'IL EXISTE DÉJÀ UNE SESSION
      // =================================================

      const {
        data: currentSessionData,
      } = await supabase.auth.getSession();

      let user =
        currentSessionData.session?.user ||
        null;

      // =================================================
      // 9. CRÉATION DU COMPTE SI AUCUN UTILISATEUR
      // =================================================

      if (!user) {
        console.log(
          "Création du compte..."
        );

        const {
          data: signUpData,
          error: signUpError,
        } =
          await supabase.auth.signUp({
            email: email.trim(),
            password,
            options: {
              data: {
                full_name:
                  nomProprietaire.trim(),

                role: "merchant",
              },
            },
          });

        if (signUpError) {
          throw signUpError;
        }

        user = signUpData.user;

        if (!user) {
          throw new Error(
            "Impossible de créer le compte."
          );
        }

        console.log(
          "Compte créé :",
          user.id
        );

        // =================================================
        // 10. SESSION APRÈS INSCRIPTION
        // =================================================

        if (!signUpData.session) {
          console.log(
            "Aucune session après inscription. Connexion..."
          );

          const {
            data: loginData,
            error: loginError,
          } =
            await supabase.auth.signInWithPassword({
              email: email.trim(),
              password,
            });

          if (loginError) {
            throw loginError;
          }

          if (
            !loginData.user ||
            !loginData.session
          ) {
            throw new Error(
              "Le compte a été créé, mais la connexion automatique n'a pas pu être effectuée."
            );
          }

          user = loginData.user;
        }
      }

      // =================================================
      // 11. SÉCURITÉ : USER OBLIGATOIRE
      // =================================================

      if (!user) {
        throw new Error(
          "Utilisateur introuvable."
        );
      }

      console.log(
        "Utilisateur connecté :",
        user.id
      );

      // =================================================
      // 12. VÉRIFICATION SI UNE BOUTIQUE EXISTE DÉJÀ
      // =================================================

      const {
        data: existingStore,
        error: existingStoreError,
      } =
        await supabase
          .from("stores")
          .select(
            "id, nom_boutique"
          )
          .eq(
            "user_id",
            user.id
          )
          .maybeSingle();

      if (existingStoreError) {
        console.log(
          "Erreur vérification boutique existante :",
          existingStoreError
        );

        throw existingStoreError;
      }

      if (existingStore) {
        Alert.alert(
          "Boutique déjà existante",
          `Vous avez déjà une boutique : "${existingStore.nom_boutique}".`
        );

        return;
      }

      // =================================================
      // 13. TROISIÈME VÉRIFICATION
      // =================================================

      const finalMerchantsCheck =
        await checkNewMerchantsAllowed();

      if (!finalMerchantsCheck) {
        return;
      }

      // =================================================
      // 14. CRÉER LA BOUTIQUE
      // =================================================

      console.log(
        "Création de la boutique..."
      );

      const {
        data: storeData,
        error: storeError,
      } =
        await supabase
          .from("stores")
          .insert({
            user_id:
              user.id,

            nom_boutique:
              nomBoutique.trim(),

            ville:
              ville.trim(),

            commune:
              commune.trim(),

            quartier:
              quartier.trim(),

            avenue:
              avenue.trim(),

            numero_magasin:
              numeroMagasin.trim(),

            whatsapp:
              formattedWhatsapp,

            // =================================================
            // POSITION GPS
            // FACULTATIVE
            //
            // Si le commerçant ne s'est pas localisé :
            // latitude et longitude seront NULL.
            // =================================================

            latitude:
              latitude,

            longitude:
              longitude,
          })
          .select()
          .single();

      // =================================================
      // 15. GESTION DES ERREURS DE CRÉATION
      // =================================================

      if (storeError) {
        console.log(
          "Erreur création boutique :",
          storeError
        );

        // =================================================
        // DOUBLON WHATSAPP
        // =================================================

        if (
          storeError.code === "23505"
        ) {
          Alert.alert(
            "Numéro WhatsApp déjà utilisé",
            "Ce numéro WhatsApp est déjà associé à une boutique MarketSev. Veuillez utiliser un autre numéro ou connecter vous à votre boutique pour continuer."
          );

          return;
        }

        // =================================================
        // CRÉATION DES NOUVEAUX COMMERÇANTS DÉSACTIVÉE
        // =================================================

        if (
          storeError.message
            ?.toLowerCase()
            .includes(
              "création de nouvelles boutiques"
            ) ||
          storeError.message
            ?.toLowerCase()
            .includes(
              "nouveaux commerçants"
            )
        ) {
          Alert.alert(
            "Création désactivée",
            "La création de nouvelles boutiques vient d'être désactivée par l'administration de MarketSev."
          );

          return;
        }

        throw storeError;
      }

      if (!storeData) {
        throw new Error(
          "La boutique n'a pas pu être créée."
        );
      }

      console.log(
        "Boutique créée :",
        storeData.id
      );

      // =================================================
      // 16. CRÉER L'ABONNEMENT
      // =================================================

      console.log(
        "Création de l'abonnement..."
      );

      const startDate =
        new Date();

      const endDate =
        new Date();

      endDate.setDate(
        endDate.getDate() + 30
      );

      const {
        data: subscriptionData,
        error: subscriptionError,
      } =
        await supabase
          .from("subscriptions")
          .insert({
            store_id:
              storeData.id,

            plan:
              "Premium",

            amount:
              5,

            currency:
              "USD",

            start_date:
              startDate.toISOString(),

            end_date:
              endDate.toISOString(),

            status:
              "active",

            payment_method:
              null,
          })
          .select()
          .single();

      // =================================================
      // 17. SI L'ABONNEMENT ÉCHOUE
      // =================================================

      if (subscriptionError) {
        console.log(
          "ERREUR ABONNEMENT :",
          subscriptionError
        );

        const {
          error: cleanupError,
        } =
          await supabase
            .from("stores")
            .delete()
            .eq(
              "id",
              storeData.id
            );

        if (cleanupError) {
          console.log(
            "Erreur suppression boutique après échec abonnement :",
            cleanupError
          );
        }

        throw new Error(
          "La boutique a été créée mais son abonnement n'a pas pu être activé. La création a donc été annulée. Veuillez réessayer."
        );
      }

      if (!subscriptionData) {
        throw new Error(
          "L'abonnement n'a pas pu être créé."
        );
      }

      console.log(
        "Abonnement créé :",
        subscriptionData.id
      );

      // =================================================
      // 18. VÉRIFICATION FINALE
      // =================================================

      const {
        data: finalSubscription,
        error: finalCheckError,
      } =
        await supabase
          .from("subscriptions")
          .select(
            "id, store_id, status, start_date, end_date"
          )
          .eq(
            "store_id",
            storeData.id
          )
          .eq(
            "status",
            "active"
          )
          .order(
            "created_at",
            {
              ascending: false,
            }
          )
          .limit(1)
          .maybeSingle();

      if (finalCheckError) {
        console.log(
          "Erreur vérification finale abonnement :",
          finalCheckError
        );

        throw finalCheckError;
      }

      if (!finalSubscription) {
        throw new Error(
          "La boutique a été créée mais aucun abonnement actif n'a été trouvé."
        );
      }

      console.log(
        "CONFIGURATION FINALE OK :",
        {
          storeId:
            storeData.id,

          subscriptionId:
            finalSubscription.id,

          status:
            finalSubscription.status,

          startDate:
            finalSubscription.start_date,

          endDate:
            finalSubscription.end_date,
        }
      );

      // =================================================
      // 19. SUCCÈS
      // =================================================

      Alert.alert(
        "Boutique créée 🎉",
        "Votre boutique est maintenant active pendant 30 jours.",
        [
          {
            text: "Continuer",

            onPress: () => {
              router.replace(
                "/merchant/profile"
              );
            },
          },
        ]
      );
    } catch (error: any) {
      console.log(
        "Erreur création boutique :",
        error
      );

      // =================================================
      // SÉCURITÉ SUPPLÉMENTAIRE
      // =================================================

      if (
        error?.code === "23505" ||
        error?.message
          ?.toLowerCase()
          .includes(
            "stores_whatsapp_unique_new_stores"
          )
      ) {
        Alert.alert(
          "Numéro WhatsApp déjà utilisé",
          "Ce numéro WhatsApp est déjà associé à une boutique MarketSev. Veuillez utiliser un autre numéro."
        );

        return;
      }

      Alert.alert(
        "Création impossible",
        error?.message ||
          "Une erreur est survenue pendant la création de votre boutique."
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // AFFICHAGE
  // =====================================================

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={
        Platform.OS === "ios"
          ? "padding"
          : undefined
      }
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={
          styles.scrollContent
        }
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={
          Platform.OS === "ios"
            ? "interactive"
            : "none"
        }
      >
        {/* =================================================
            HEADER
            ================================================= */}

        <View style={styles.header}>
          <View style={styles.headerIcon}>
            <Store
              size={32}
              color="#FFFFFF"
            />
          </View>

          <Text style={styles.title}>
            Créer ma boutique
          </Text>

          <Text style={styles.subtitle}>
            Présentez votre activité et
            commencez à vendre sur MarketSev.
          </Text>
        </View>

        {/* =================================================
            PROGRESS
            ================================================= */}

        <View style={styles.progressCard}>
          <View style={styles.progressIcon}>
            <CheckCircle2
              size={20}
              color="#22C55E"
            />
          </View>

          <View
            style={
              styles.progressTextContainer
            }
          >
            <Text
              style={styles.progressTitle}
            >
              Création de votre boutique
            </Text>

            <Text
              style={styles.progressText}
            >
              Quelques informations suffisent
              pour commencer.
            </Text>
          </View>
        </View>

        {/* =================================================
            SECTION 1
            ================================================= */}

        <View style={styles.sectionHeader}>
          <View style={styles.sectionNumber}>
            <Text
              style={
                styles.sectionNumberText
              }
            >
              1
            </Text>
          </View>

          <View>
            <Text style={styles.sectionTitle}>
              Votre compte
            </Text>

            <Text
              style={
                styles.sectionSubtitle
              }
            >
              Informations du propriétaire
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <FormField
            icon={
              <User
                size={19}
                color="#64748B"
              />
            }
            label="Nom du propriétaire"
            placeholder="Ex. Jean Kabeya"
            value={nomProprietaire}
            onChangeText={
              setNomProprietaire
            }
            required
          />

          <FormField
            icon={
              <Mail
                size={19}
                color="#64748B"
              />
            }
            label="Adresse email"
            placeholder="exemple@email.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            required
          />

          {/* =================================================
              MOT DE PASSE AVEC AFFICHER / MASQUER
              ================================================= */}

          <FormField
            icon={
              <Lock
                size={19}
                color="#64748B"
              />
            }
            label="Mot de passe"
            placeholder="Minimum 6 caractères"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={
              !showPassword
            }
            required
            helper="Ce mot de passe sera utilisé pour vous connecter."
            rightElement={
              <TouchableOpacity
                onPress={() =>
                  setShowPassword(
                    (previous) =>
                      !previous
                  )
                }
                activeOpacity={0.7}
                style={
                  styles.passwordToggle
                }
                accessibilityRole="button"
                accessibilityLabel={
                  showPassword
                    ? "Masquer le mot de passe"
                    : "Afficher le mot de passe"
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
            }
          />
        </View>

        {/* =================================================
            SECTION 2
            ================================================= */}

        <View style={styles.sectionHeader}>
          <View style={styles.sectionNumber}>
            <Text
              style={
                styles.sectionNumberText
              }
            >
              2
            </Text>
          </View>

          <View>
            <Text style={styles.sectionTitle}>
              Votre boutique
            </Text>

            <Text
              style={
                styles.sectionSubtitle
              }
            >
              Présentez votre activité
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <FormField
            icon={
              <Store
                size={19}
                color="#22C55E"
              />
            }
            label="Nom de la boutique"
            placeholder="Ex. La Gloire Store"
            value={nomBoutique}
            onChangeText={
              setNomBoutique
            }
            required
            helper="C'est le nom qui sera visible par les clients."
          />
        </View>

        {/* =================================================
            SECTION 3
            ================================================= */}

        <View style={styles.sectionHeader}>
          <View style={styles.sectionNumber}>
            <Text
              style={
                styles.sectionNumberText
              }
            >
              3
            </Text>
          </View>

          <View>
            <Text style={styles.sectionTitle}>
              Localisation
            </Text>

            <Text
              style={
                styles.sectionSubtitle
              }
            >
              La ville est obligatoire, le reste est facultatif.
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          {/* VILLE : OBLIGATOIRE */}

          <FormField
            icon={
              <MapPin
                size={19}
                color="#208AEF"
              />
            }
            label="Ville"
            placeholder="Ex. Bukavu"
            value={ville}
            onChangeText={setVille}
            required
            helper="Pour le moment, MarketSev est disponible uniquement à Bukavu."
          />

          {/* COMMUNE : FACULTATIVE */}

          <FormField
            icon={
              <Map
                size={19}
                color="#208AEF"
              />
            }
            label="Commune"
            placeholder="Ex. Ibanda"
            value={commune}
            onChangeText={
              setCommune
            }
          />

          {/* QUARTIER : FACULTATIF */}

          <FormField
            icon={
              <Navigation
                size={19}
                color="#208AEF"
              />
            }
            label="Quartier"
            placeholder="Ex. Ndendere"
            value={quartier}
            onChangeText={
              setQuartier
            }
          />

          {/* AVENUE : FACULTATIVE */}

          <FormField
            icon={
              <Navigation
                size={19}
                color="#208AEF"
              />
            }
            label="Avenue et (description de l'adresse)"
            placeholder="Ex. Avenue de la Paix"
            value={avenue}
            onChangeText={setAvenue}
          />

          {/* IMMEUBLE + NUMÉRO MAGASIN : FACULTATIF */}

          <FormField
            icon={
              <Building2
                size={19}
                color="#208AEF"
              />
            }
            label="Immeuble et numéro du magasin (si disponibles)"
            placeholder="Ex. Galerie Furaha, magasin 12"
            value={numeroMagasin}
            onChangeText={
              setNumeroMagasin
            }
            helper="Facultatif. Indiquez l'immeuble et le numéro du magasin si vous les connaissez."
          />

          {/* =================================================
              POSITION GPS AUTOMATIQUE
              ================================================= */}

          <View style={styles.locationCard}>
            <View style={styles.locationHeader}>
              <View style={styles.locationIcon}>
                <MapPin
                  size={22}
                  color={
                    latitude !== null &&
                    longitude !== null
                      ? "#22C55E"
                      : "#208AEF"
                  }
                />
              </View>

              <View style={styles.locationInfo}>
                <Text style={styles.locationTitle}>
                  Position GPS de la boutique
                </Text>

                <Text style={styles.locationDescription}>
                  Vous n'avez pas besoin de connaître vos coordonnées.
                  MarketSev peut récupérer automatiquement la position
                  de votre boutique.
                </Text>
              </View>
            </View>

            {/* =================================================
                ALERTE IMPORTANTE
                ================================================= */}

            <View style={styles.locationWarning}>
              <View style={styles.locationWarningIcon}>
                <MapPin
                  size={17}
                  color="#D97706"
                />
              </View>

              <View style={styles.locationWarningContent}>
                <Text style={styles.locationWarningTitle}>
                  Important avant de vous localiser
                </Text>

                <Text style={styles.locationWarningText}>
                  Utilisez cette fonctionnalité uniquement si vous
                  êtes actuellement dans votre boutique. MarketSev
                  utilisera votre position actuelle comme localisation
                  de votre boutique.
                </Text>

                <Text style={styles.locationWarningTextLast}>
                  Si vous êtes chez vous ou ailleurs, ne vous
                  localisez pas maintenant. Vous pourrez le faire
                  plus tard lorsque vous serez à votre boutique.
                </Text>
              </View>
            </View>

            {latitude !== null &&
            longitude !== null ? (
              <View style={styles.locationSuccess}>
                <CheckCircle2
                  size={19}
                  color="#22C55E"
                />

                <Text style={styles.locationSuccessText}>
                  Position de la boutique enregistrée
                </Text>
              </View>
            ) : (
              <Text style={styles.locationRequired}>
                Facultatif. Cette position permettra à MarketSev
                de proposer votre boutique aux clients qui
                recherchent des commerces autour d'eux.
              </Text>
            )}

            <TouchableOpacity
              style={[
                styles.locationButton,
                latitude !== null &&
                longitude !== null
                  ? styles.locationButtonSuccess
                  : null,
              ]}
              onPress={localiserBoutique}
              disabled={locationLoading}
              activeOpacity={0.85}
            >
              {locationLoading ? (
                <>
                  <ActivityIndicator
                    size="small"
                    color="#FFFFFF"
                  />

                  <Text style={styles.locationButtonText}>
                    Localisation en cours...
                  </Text>
                </>
              ) : (
                <>
                  <MapPin
                    size={19}
                    color="#FFFFFF"
                  />

                  <Text style={styles.locationButtonText}>
                    {latitude !== null &&
                    longitude !== null
                      ? "Actualiser ma position"
                      : "Localiser ma boutique"}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* =================================================
            SECTION 4
            ================================================= */}

        <View style={styles.sectionHeader}>
          <View style={styles.sectionNumber}>
            <Text
              style={
                styles.sectionNumberText
              }
            >
              4
            </Text>
          </View>

          <View>
            <Text style={styles.sectionTitle}>
              Contact
            </Text>

            <Text
              style={
                styles.sectionSubtitle
              }
            >
              Permettez aux clients de vous contacter
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <FormField
            icon={
              <Phone
                size={19}
                color="#22C55E"
              />
            }
            label="Numéro WhatsApp"
            placeholder="Ex. 099 155 6743"
            value={whatsapp}
            onChangeText={setWhatsapp}
            keyboardType="phone-pad"
            required
            helper="Entrez votre numéro normalement."
          />
        </View>

        {/* =================================================
            AVANTAGES
            ================================================= */}

        <View style={styles.benefitsCard}>
          <View style={styles.benefitsIcon}>
            <Store
              size={22}
              color="#22C55E"
            />
          </View>

          <View
            style={styles.benefitsContent}
          >
            <Text
              style={styles.benefitsTitle}
            >
              Votre boutique sera active
            </Text>

            <Text
              style={styles.benefitsText}
            >
              Après la création, votre boutique
              bénéficiera automatiquement d'un
              abonnement Premium de 30 jours.
            </Text>
          </View>
        </View>

        {/* =================================================
            BOUTON
            ================================================= */}

        <TouchableOpacity
          style={[
            styles.button,
            loading &&
              styles.buttonDisabled,
          ]}
          onPress={createStore}
          disabled={loading}
          activeOpacity={0.85}
        >
          {loading ? (
            <>
              <ActivityIndicator
                size="small"
                color="#FFFFFF"
              />

              <Text
                style={styles.buttonText}
              >
                Création en cours...
              </Text>
            </>
          ) : (
            <>
              <Text
                style={styles.buttonText}
              >
                Créer ma boutique
              </Text>

              <View
                style={
                  styles.buttonArrow
                }
              >
                <ChevronRight
                  size={20}
                  color="#22C55E"
                />
              </View>
            </>
          )}
        </TouchableOpacity>

        {/* =================================================
            FOOTER
            ================================================= */}

        <Text style={styles.footerText}>
          En créant votre boutique, vous pourrez
          ajouter vos produits et les rendre
          visibles aux clients de MarketSev.
        </Text>

        <View style={styles.bottomSpace} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// =======================================================
// STYLES
// =======================================================

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },

  container: {
    flex: 1,
  },

  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 25,
  },

  header: {
    alignItems: "center",
    marginBottom: 22,
  },

  headerIcon: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: "#22C55E",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
    elevation: 5,
    shadowColor: "#22C55E",
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: {
      width: 0,
      height: 5,
    },
  },

  title: {
    fontSize: 28,
    fontWeight: "800",
    color: "#0F172A",
    textAlign: "center",
  },

  subtitle: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 21,
    color: "#64748B",
    textAlign: "center",
    paddingHorizontal: 15,
  },

  progressCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ECFDF5",
    borderRadius: 18,
    padding: 14,
    marginBottom: 27,
    borderWidth: 1,
    borderColor: "#BBF7D0",
  },

  progressIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
  },

  progressTextContainer: {
    flex: 1,
    marginLeft: 11,
  },

  progressTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#166534",
  },

  progressText: {
    marginTop: 3,
    fontSize: 12,
    color: "#15803D",
    lineHeight: 18,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    marginTop: 5,
  },

  sectionNumber: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#DCFCE7",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 11,
  },

  sectionNumberText: {
    fontSize: 15,
    fontWeight: "800",
    color: "#16A34A",
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#0F172A",
  },

  sectionSubtitle: {
    fontSize: 12,
    color: "#94A3B8",
    marginTop: 2,
  },

  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 16,
    marginBottom: 25,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    elevation: 2,
    shadowColor: "#0F172A",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: {
      width: 0,
      height: 3,
    },
  },

  fieldContainer: {
    marginBottom: 17,
  },

  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 7,
  },

  label: {
    fontSize: 13,
    fontWeight: "700",
    color: "#334155",
  },

  required: {
    color: "#EF4444",
    fontSize: 14,
    marginLeft: 3,
  },

  inputWrapper: {
    minHeight: 54,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 14,
    backgroundColor: "#F8FAFC",
    flexDirection: "row",
    alignItems: "center",
  },

  inputIcon: {
    width: 48,
    alignItems: "center",
    justifyContent: "center",
  },

  input: {
    flex: 1,
    minHeight: 52,
    paddingRight: 14,
    fontSize: 15,
    color: "#0F172A",
  },

  inputWithRightElement: {
    paddingRight: 4,
  },

  rightElement: {
    width: 48,
    height: 52,
    justifyContent: "center",
    alignItems: "center",
  },

  passwordToggle: {
    width: 44,
    height: 44,
    justifyContent: "center",
    alignItems: "center",
  },

  helper: {
    marginTop: 6,
    marginLeft: 3,
    fontSize: 11,
    color: "#94A3B8",
    lineHeight: 16,
  },

  // =====================================================
  // GPS
  // =====================================================

  locationCard: {
    marginTop: 4,
    padding: 15,
    borderRadius: 17,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#CBD5E1",
  },

  locationHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
  },

  locationIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#ECFDF5",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 11,
  },

  locationInfo: {
    flex: 1,
  },

  locationTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 4,
  },

  locationDescription: {
    fontSize: 11,
    lineHeight: 17,
    color: "#64748B",
  },

  // =====================================================
  // ALERTE IMPORTANTE GPS
  // =====================================================

  locationWarning: {
    flexDirection: "row",
    marginTop: 14,
    padding: 12,
    borderRadius: 14,
    backgroundColor: "#FFFBEB",
    borderWidth: 1,
    borderColor: "#FDE68A",
  },

  locationWarningIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "#FEF3C7",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 9,
  },

  locationWarningContent: {
    flex: 1,
  },

  locationWarningTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: "#92400E",
    marginBottom: 5,
  },

  locationWarningText: {
    fontSize: 11,
    lineHeight: 17,
    color: "#78350F",
    marginBottom: 5,
  },

  locationWarningTextLast: {
    fontSize: 11,
    lineHeight: 17,
    color: "#78350F",
  },

  locationRequired: {
    marginTop: 12,
    marginBottom: 12,
    fontSize: 11,
    lineHeight: 17,
    color: "#475569",
  },

  locationSuccess: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
    marginBottom: 12,
    padding: 11,
    borderRadius: 12,
    backgroundColor: "#F0FDF4",
  },

  locationSuccessText: {
    flex: 1,
    marginLeft: 8,
    fontSize: 12,
    fontWeight: "700",
    color: "#15803D",
  },

  locationButton: {
    height: 50,
    borderRadius: 14,
    backgroundColor: "#208AEF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },

  locationButtonSuccess: {
    backgroundColor: "#16A34A",
  },

  locationButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },

  benefitsCard: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#DCFCE7",
  },

  benefitsIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#ECFDF5",
    justifyContent: "center",
    alignItems: "center",
  },

  benefitsContent: {
    flex: 1,
    marginLeft: 12,
  },

  benefitsTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#166534",
  },

  benefitsText: {
    marginTop: 5,
    fontSize: 12,
    lineHeight: 18,
    color: "#64748B",
  },

  button: {
    height: 58,
    borderRadius: 18,
    backgroundColor: "#22C55E",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
    elevation: 5,
    shadowColor: "#22C55E",
    shadowOpacity: 0.22,
    shadowRadius: 10,
    shadowOffset: {
      width: 0,
      height: 5,
    },
  },

  buttonDisabled: {
    opacity: 0.7,
  },

  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },

  buttonArrow: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 12,
  },

  footerText: {
    marginTop: 14,
    paddingHorizontal: 10,
    textAlign: "center",
    fontSize: 11,
    lineHeight: 17,
    color: "#94A3B8",
  },

  bottomSpace: {
    height: 35,
  },
});