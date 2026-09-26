import React, { useEffect, useState } from "react";

import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Switch,
  Alert,
  ActivityIndicator,
} from "react-native";

import {
  Settings,
  CreditCard,
  Smartphone,
  Bell,
  ShieldCheck,
  Headphones,
  Save,
  Wrench,
  Users,
  Store,
  CheckCircle2,
} from "lucide-react-native";

import { supabase } from "../../lib/supabase";

export default function AdminSettings() {
  // ============================================================
  // ÉTAT GÉNÉRAL
  // ============================================================

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [id, setId] = useState<number | null>(null);

  // ============================================================
  // PARAMÈTRES GÉNÉRAUX
  // ============================================================

  const [platformName, setPlatformName] = useState("MarketSev");

  const [maintenanceMode, setMaintenanceMode] =
    useState(false);

  const [allowNewMerchants, setAllowNewMerchants] =
    useState(true);

  const [allowNewClients, setAllowNewClients] =
    useState(true);

  // ============================================================
  // ABONNEMENT
  // ============================================================

  const [subscriptionUsd, setSubscriptionUsd] =
    useState("5");

  const [subscriptionCdf, setSubscriptionCdf] =
    useState("");

  const [rate, setRate] =
    useState("");

  const [expirationNoticeDays, setExpirationNoticeDays] =
    useState("5");

  // ============================================================
  // MOBILE MONEY
  // ============================================================

  const [airtel, setAirtel] =
    useState(true);

  const [orange, setOrange] =
    useState(true);

  const [mpesa, setMpesa] =
    useState(true);

  const [airtelNumber, setAirtelNumber] =
    useState("");

  const [orangeNumber, setOrangeNumber] =
    useState("");

  const [mpesaNumber, setMpesaNumber] =
    useState("");

  // ============================================================
  // NOTIFICATIONS
  // ============================================================

  const [notificationsEnabled, setNotificationsEnabled] =
    useState(true);

  // ============================================================
  // SUPPORT
  // ============================================================

  const [supportPhone, setSupportPhone] =
    useState("");

  const [supportWhatsapp, setSupportWhatsapp] =
    useState("");

  const [supportEmail, setSupportEmail] =
    useState("");

  // ============================================================
  // CHARGEMENT DES PARAMÈTRES
  // ============================================================

  async function loadSettings() {
    try {
      setLoading(true);

      console.log(
        "📥 CHARGEMENT DES PARAMÈTRES MARKETSEV..."
      );

      const {
        data,
        error,
      } = await supabase.rpc(
        "get_platform_settings"
      );

      if (error) {
        console.log(
          "❌ ERREUR RPC GET SETTINGS :",
          error
        );

        throw error;
      }

      console.log(
        "📦 PARAMÈTRES REÇUS :",
        data
      );

      // --------------------------------------------------------
      // Aucun paramètre
      // --------------------------------------------------------

      if (!data) {
        console.log(
          "⚠️ AUCUN PARAMÈTRE TROUVÉ"
        );

        setId(null);

        return;
      }

      // --------------------------------------------------------
      // ID
      // --------------------------------------------------------

      setId(
        data.id ?? null
      );

      // --------------------------------------------------------
      // GÉNÉRAL
      // --------------------------------------------------------

      setPlatformName(
        data.platform_name ??
          "MarketSev"
      );

      setMaintenanceMode(
        data.maintenance_mode ??
          false
      );

      setAllowNewMerchants(
        data.allow_new_merchants ??
          true
      );

      setAllowNewClients(
        data.allow_new_clients ??
          true
      );

      // --------------------------------------------------------
      // ABONNEMENT
      // --------------------------------------------------------

      setSubscriptionUsd(
        data.subscription_usd !== null &&
        data.subscription_usd !== undefined
          ? String(data.subscription_usd)
          : "5"
      );

      setSubscriptionCdf(
        data.subscription_cdf !== null &&
        data.subscription_cdf !== undefined
          ? String(data.subscription_cdf)
          : ""
      );

      setRate(
        data.usd_cdf_rate !== null &&
        data.usd_cdf_rate !== undefined
          ? String(data.usd_cdf_rate)
          : ""
      );

      setExpirationNoticeDays(
        data.expiration_notice_days !== null &&
        data.expiration_notice_days !== undefined
          ? String(data.expiration_notice_days)
          : "5"
      );

      // --------------------------------------------------------
      // MOBILE MONEY
      // --------------------------------------------------------

      setAirtel(
        data.airtel_money ??
          true
      );

      setOrange(
        data.orange_money ??
          true
      );

      setMpesa(
        data.mpesa ??
          true
      );

      setAirtelNumber(
        data.airtel_number ??
          ""
      );

      setOrangeNumber(
        data.orange_number ??
          ""
      );

      setMpesaNumber(
        data.mpesa_number ??
          ""
      );

      // --------------------------------------------------------
      // NOTIFICATIONS
      // --------------------------------------------------------

      setNotificationsEnabled(
        data.notifications_enabled ??
          true
      );

      // --------------------------------------------------------
      // SUPPORT
      // --------------------------------------------------------

      setSupportPhone(
        data.support_phone ??
          ""
      );

      setSupportWhatsapp(
        data.support_whatsapp ??
          ""
      );

      setSupportEmail(
        data.support_email ??
          ""
      );

      console.log(
        "🔐 NOUVEAUX COMMERÇANTS :",
        data.allow_new_merchants
      );

    } catch (error: any) {

      console.log(
        "❌ ERREUR CHARGEMENT PARAMÈTRES :",
        error
      );

      Alert.alert(
        "Erreur",
        error?.message ||
          "Impossible de charger les paramètres."
      );

    } finally {

      setLoading(false);
    }
  }

  // ============================================================
  // CHARGEMENT INITIAL
  // ============================================================

  useEffect(() => {
    loadSettings();
  }, []);

  // ============================================================
  // SAUVEGARDE DES PARAMÈTRES
  // ============================================================

  async function saveSettings() {
  try {
    setSaving(true);

    // ========================================================
    // VÉRIFIER L'UTILISATEUR AVEC SUPABASE
    // ========================================================

    console.log(
      "🔐 VÉRIFICATION DE LA SESSION AVANT SAUVEGARDE..."
    );

    const {
      data: userData,
      error: userError,
    } = await supabase.auth.getUser();

    if (userError) {
      console.log(
        "❌ ERREUR VÉRIFICATION UTILISATEUR :",
        userError
      );

      Alert.alert(
        "Session expirée",
        "Votre session n'est plus valide. Veuillez vous reconnecter."
      );

      return;
    }

    if (!userData?.user) {
      console.log(
        "❌ AUCUN UTILISATEUR AUTHENTIFIÉ"
      );

      Alert.alert(
        "Session expirée",
        "Veuillez vous reconnecter à votre compte Super Admin."
      );

      return;
    }

    console.log(
      "👤 UTILISATEUR AUTHENTIFIÉ :",
      userData.user.id
    );

    console.log(
      "📧 EMAIL :",
      userData.user.email
    );

    // ========================================================
    // VÉRIFIER LE RÔLE
    // ========================================================

    const {
      data: roleData,
      error: roleError,
    } = await supabase
      .from("roles")
      .select(
        "user_id, role, status, is_suspended"
      )
      .eq(
        "user_id",
        userData.user.id
      )
      .eq(
        "role",
        "super_admin"
      )
      .eq(
        "status",
        "active"
      )
      .eq(
        "is_suspended",
        false
      )
      .maybeSingle();

    if (roleError) {
      console.log(
        "❌ ERREUR VÉRIFICATION ROLE :",
        roleError
      );

      Alert.alert(
        "Erreur",
        "Impossible de vérifier les droits Super Admin."
      );

      return;
    }

    if (!roleData) {
      console.log(
        "❌ UTILISATEUR NON SUPER ADMIN"
      );

      Alert.alert(
        "Accès refusé",
        "Ce compte ne possède pas les droits Super Admin."
      );

      return;
    }

    console.log(
      "✅ SUPER ADMIN CONFIRMÉ :",
      roleData
    );

    // ========================================================
    // RAFRAÎCHIR LA SESSION
    // ========================================================

    console.log(
      "🔄 ACTUALISATION DE LA SESSION..."
    );

    const {
      data: refreshData,
      error: refreshError,
    } = await supabase.auth.refreshSession();

    if (refreshError) {
      console.log(
        "⚠️ IMPOSSIBLE DE RAFRAÎCHIR LA SESSION :",
        refreshError
      );

      // On essaie quand même avec la session existante
      const {
        data: currentSessionData,
      } = await supabase.auth.getSession();

      if (!currentSessionData.session) {
        Alert.alert(
          "Session expirée",
          "Veuillez vous reconnecter à votre compte Super Admin."
        );

        return;
      }

      console.log(
        "ℹ️ SESSION EXISTANTE UTILISÉE."
      );
    } else {

      console.log(
        "✅ SESSION ACTUALISÉE :",
        refreshData.session?.user?.id
      );

    }

    // ========================================================
    // CONVERSION DES NOMBRES
    // ========================================================

    const usdValue =
      subscriptionUsd.trim() === ""
        ? 5
        : Number(subscriptionUsd);

    const cdfValue =
      subscriptionCdf.trim() === ""
        ? 0
        : Number(subscriptionCdf);

    const rateValue =
      rate.trim() === ""
        ? 0
        : Number(rate);

    const noticeDaysValue =
      expirationNoticeDays.trim() === ""
        ? 5
        : Number(expirationNoticeDays);

    // ========================================================
    // VALIDATION
    // ========================================================

    if (
      !Number.isFinite(usdValue) ||
      usdValue <= 0
    ) {
      Alert.alert(
        "Prix USD incorrect",
        "Veuillez entrer un prix d'abonnement USD valide."
      );

      return;
    }

    if (
      !Number.isFinite(cdfValue) ||
      cdfValue < 0
    ) {
      Alert.alert(
        "Prix CDF incorrect",
        "Veuillez entrer un prix CDF valide."
      );

      return;
    }

    if (
      !Number.isFinite(rateValue) ||
      rateValue < 0
    ) {
      Alert.alert(
        "Taux incorrect",
        "Veuillez entrer un taux USD → CDF valide."
      );

      return;
    }

    if (
      !Number.isFinite(noticeDaysValue) ||
      noticeDaysValue <= 0
    ) {
      Alert.alert(
        "Délai incorrect",
        "Veuillez entrer un nombre de jours valide."
      );

      return;
    }

    // ========================================================
    // LOGS
    // ========================================================

    console.log(
      "💾 SAUVEGARDE DES PARAMÈTRES..."
    );

    console.log(
      "🔐 allow_new_merchants =",
      allowNewMerchants
    );

    // ========================================================
    // VÉRIFICATION FINALE DE SESSION
    // ========================================================

    const {
      data: finalSessionData,
      error: finalSessionError,
    } = await supabase.auth.getSession();

    if (finalSessionError) {
      console.log(
        "❌ ERREUR SESSION FINALE :",
        finalSessionError
      );

      throw finalSessionError;
    }

    const session =
      finalSessionData.session;

    if (!session) {
      console.log(
        "❌ AUCUNE SESSION DISPONIBLE POUR LE RPC"
      );

      Alert.alert(
        "Session expirée",
        "Veuillez vous reconnecter."
      );

      return;
    }

    console.log(
      "👤 SESSION RPC USER ID :",
      session.user.id
    );

    console.log(
      "📧 SESSION RPC EMAIL :",
      session.user.email
    );

    console.log(
      "🔑 ACCESS TOKEN PRÉSENT :",
      !!session.access_token
    );

    // ========================================================
    // RPC
    // ========================================================

    const {
      data,
      error,
    } = await supabase.rpc(
      "update_platform_settings",
      {
        p_platform_name:
          platformName.trim() ||
          "MarketSev",

        p_maintenance_mode:
          Boolean(maintenanceMode),

        p_allow_new_merchants:
          Boolean(allowNewMerchants),

        p_allow_new_clients:
          Boolean(allowNewClients),

        p_subscription_usd:
          usdValue,

        p_subscription_cdf:
          cdfValue,

        p_usd_cdf_rate:
          rateValue,

        p_expiration_notice_days:
          noticeDaysValue,

        p_airtel_money:
          Boolean(airtel),

        p_orange_money:
          Boolean(orange),

        p_mpesa:
          Boolean(mpesa),

        p_airtel_number:
          airtelNumber.trim(),

        p_orange_number:
          orangeNumber.trim(),

        p_mpesa_number:
          mpesaNumber.trim(),

        p_notifications_enabled:
          Boolean(
            notificationsEnabled
          ),

        p_support_phone:
          supportPhone.trim(),

        p_support_whatsapp:
          supportWhatsapp.trim(),

        p_support_email:
          supportEmail.trim(),
      }
    );

    // ========================================================
    // ERREUR RPC
    // ========================================================

    if (error) {
      console.log(
        "❌ ERREUR RPC SAUVEGARDE :",
        error
      );

      throw error;
    }

    // ========================================================
    // RÉSULTAT
    // ========================================================

    console.log(
      "✅ PARAMÈTRES ENREGISTRÉS :",
      data
    );

    console.log(
      "🔐 VALEUR allow_new_merchants ENREGISTRÉE :",
      data?.allow_new_merchants
    );

    // ========================================================
    // VÉRIFICATION
    // ========================================================

    if (
      data?.allow_new_merchants !==
      allowNewMerchants
    ) {
      Alert.alert(
        "Erreur",
        "La valeur « Nouveaux commerçants » n'a pas été correctement enregistrée."
      );

      return;
    }

    // ========================================================
    // RECHARGER DEPUIS SUPABASE
    // ========================================================

    await loadSettings();

    // ========================================================
    // MESSAGE
    // ========================================================

    Alert.alert(
      "Paramètres enregistrés",
      allowNewMerchants
        ? "Les nouveaux commerçants sont maintenant autorisés."
        : "La création de nouvelles boutiques est maintenant désactivée."
    );

  } catch (error: any) {

    console.log(
      "❌ ERREUR SAUVEGARDE PARAMÈTRES :",
      error
    );

    Alert.alert(
      "Erreur",
      error?.message ||
        "Impossible d'enregistrer les paramètres."
    );

  } finally {

    setSaving(false);
  }

  }

  // ============================================================
  // ÉCRAN DE CHARGEMENT
  // ============================================================

  if (loading) {
    return (
      <View
        style={
          styles.loadingContainer
        }
      >
        <ActivityIndicator
          size="large"
          color="#208AEF"
        />

        <Text
          style={
            styles.loadingText
          }
        >
          Chargement des paramètres...
        </Text>
      </View>
    );
  }

  // ============================================================
  // INTERFACE
  // ============================================================

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={
          styles.content
        }
        showsVerticalScrollIndicator={
          false
        }
      >

        {/* ================================================== */}
        {/* HEADER */}
        {/* ================================================== */}

        <View style={styles.header}>

          <View
            style={
              styles.headerIcon
            }
          >
            <Settings
              size={26}
              color="#208AEF"
            />
          </View>

          <View
            style={
              styles.headerTextContainer
            }
          >
            <Text
              style={
                styles.title
              }
            >
              Paramètres
            </Text>

            <Text
              style={
                styles.subtitle
              }
            >
              Configuration générale de MarketSev
            </Text>
          </View>

        </View>

        {/* ================================================== */}
        {/* GÉNÉRAL */}
        {/* ================================================== */}

        <View
          style={
            styles.section
          }
        >

          <View
            style={
              styles.sectionHeader
            }
          >
            <Settings
              size={21}
              color="#208AEF"
            />

            <Text
              style={
                styles.sectionTitle
              }
            >
              Général
            </Text>
          </View>

          {/* Nom plateforme */}

          <View
            style={
              styles.field
            }
          >
            <Text
              style={
                styles.label
              }
            >
              Nom de la plateforme
            </Text>

            <TextInput
              value={
                platformName
              }
              onChangeText={
                setPlatformName
              }
              placeholder="MarketSev"
              placeholderTextColor="#9CA3AF"
              style={
                styles.input
              }
            />
          </View>

          {/* Maintenance */}

          <View
            style={
              styles.settingRow
            }
          >

            <View
              style={
                styles.settingIcon
              }
            >
              <Wrench
                size={20}
                color="#F59E0B"
              />
            </View>

            <View
              style={
                styles.settingContent
              }
            >
              <Text
                style={
                  styles.settingTitle
                }
              >
                Mode maintenance
              </Text>

              <Text
                style={
                  styles.settingDescription
                }
              >
                Désactiver temporairement l'accès à la plateforme.
              </Text>
            </View>

            <Switch
              value={
                maintenanceMode
              }
              onValueChange={
                setMaintenanceMode
              }
              trackColor={{
                false: "#D1D5DB",
                true: "#93C5FD",
              }}
              thumbColor={
                maintenanceMode
                  ? "#208AEF"
                  : "#F9FAFB"
              }
            />

          </View>

          {/* Nouveaux commerçants */}

          <View
            style={[
              styles.settingRow,
              allowNewMerchants
                ? styles.activeSetting
                : styles.disabledSetting,
            ]}
          >

            <View
              style={[
                styles.settingIcon,
                {
                  backgroundColor:
                    allowNewMerchants
                      ? "#DCFCE7"
                      : "#F3F4F6",
                },
              ]}
            >
              <Store
                size={20}
                color={
                  allowNewMerchants
                    ? "#16A34A"
                    : "#6B7280"
                }
              />
            </View>

            <View
              style={
                styles.settingContent
              }
            >
              <Text
                style={
                  styles.settingTitle
                }
              >
                Nouveaux commerçants
              </Text>

              <Text
                style={
                  styles.settingDescription
                }
              >
                Autoriser la création de nouvelles boutiques.
              </Text>

              <Text
                style={[
                  styles.statusText,
                  {
                    color:
                      allowNewMerchants
                        ? "#16A34A"
                        : "#DC2626",
                  },
                ]}
              >
                {allowNewMerchants
                  ? "Création autorisée"
                  : "Création désactivée"}
              </Text>
            </View>

            <Switch
              value={
                allowNewMerchants
              }
              onValueChange={
                (value) => {
                  console.log(
                    "🔄 NOUVEAUX COMMERÇANTS :",
                    value
                  );

                  setAllowNewMerchants(
                    value
                  );
                }
              }
              trackColor={{
                false: "#D1D5DB",
                true: "#86EFAC",
              }}
              thumbColor={
                allowNewMerchants
                  ? "#16A34A"
                  : "#F9FAFB"
              }
            />

          </View>

          {/* Nouveaux clients */}

          <View
            style={
              styles.settingRow
            }
          >

            <View
              style={
                styles.settingIcon
              }
            >
              <Users
                size={20}
                color="#208AEF"
              />
            </View>

            <View
              style={
                styles.settingContent
              }
            >
              <Text
                style={
                  styles.settingTitle
                }
              >
                Nouveaux clients
              </Text>

              <Text
                style={
                  styles.settingDescription
                }
              >
                Autoriser la création de nouveaux comptes clients.
              </Text>
            </View>

            <Switch
              value={
                allowNewClients
              }
              onValueChange={
                setAllowNewClients
              }
              trackColor={{
                false: "#D1D5DB",
                true: "#93C5FD",
              }}
              thumbColor={
                allowNewClients
                  ? "#208AEF"
                  : "#F9FAFB"
              }
            />

          </View>

        </View>

        {/* ================================================== */}
        {/* ABONNEMENT */}
        {/* ================================================== */}

        <View
          style={
            styles.section
          }
        >

          <View
            style={
              styles.sectionHeader
            }
          >
            <CreditCard
              size={21}
              color="#208AEF"
            />

            <Text
              style={
                styles.sectionTitle
              }
            >
              Abonnement
            </Text>
          </View>

          <View
            style={
              styles.row
            }
          >

            <View
              style={
                styles.halfField
              }
            >
              <Text
                style={
                  styles.label
                }
              >
                Prix USD
              </Text>

              <TextInput
                value={
                  subscriptionUsd
                }
                onChangeText={
                  setSubscriptionUsd
                }
                keyboardType="numeric"
                placeholder="5"
                placeholderTextColor="#9CA3AF"
                style={
                  styles.input
                }
              />
            </View>

            <View
              style={
                styles.halfField
              }
            >
              <Text
                style={
                  styles.label
                }
              >
                Prix CDF
              </Text>

              <TextInput
                value={
                  subscriptionCdf
                }
                onChangeText={
                  setSubscriptionCdf
                }
                keyboardType="numeric"
                placeholder="Ex : 14000"
                placeholderTextColor="#9CA3AF"
                style={
                  styles.input
                }
              />
            </View>

          </View>

          <View
            style={
              styles.row
            }
          >

            <View
              style={
                styles.halfField
              }
            >
              <Text
                style={
                  styles.label
                }
              >
                Taux USD → CDF
              </Text>

              <TextInput
                value={
                  rate
                }
                onChangeText={
                  setRate
                }
                keyboardType="numeric"
                placeholder="Ex : 2800"
                placeholderTextColor="#9CA3AF"
                style={
                  styles.input
                }
              />
            </View>

            <View
              style={
                styles.halfField
              }
            >
              <Text
                style={
                  styles.label
                }
              >
                Notification avant expiration
              </Text>

              <TextInput
                value={
                  expirationNoticeDays
                }
                onChangeText={
                  setExpirationNoticeDays
                }
                keyboardType="numeric"
                placeholder="5"
                placeholderTextColor="#9CA3AF"
                style={
                  styles.input
                }
              />

              <Text
                style={
                  styles.helperText
                }
              >
                Nombre de jours avant expiration
              </Text>
            </View>

          </View>

        </View>

        {/* ================================================== */}
        {/* MOBILE MONEY */}
        {/* ================================================== */}

        <View
          style={
            styles.section
          }
        >

          <View
            style={
              styles.sectionHeader
            }
          >
            <Smartphone
              size={21}
              color="#208AEF"
            />

            <Text
              style={
                styles.sectionTitle
              }
            >
              Mobile Money
            </Text>
          </View>

          {/* Airtel */}

          <View
            style={
              styles.paymentRow
            }
          >

            <View
              style={
                styles.paymentInfo
              }
            >

              <Text
                style={
                  styles.paymentTitle
                }
              >
                Airtel Money
              </Text>

              <TextInput
                value={
                  airtelNumber
                }
                onChangeText={
                  setAirtelNumber
                }
                placeholder="Numéro Airtel Money"
                placeholderTextColor="#9CA3AF"
                keyboardType="phone-pad"
                style={
                  styles.smallInput
                }
              />

            </View>

            <Switch
              value={
                airtel
              }
              onValueChange={
                setAirtel
              }
              trackColor={{
                false: "#D1D5DB",
                true: "#93C5FD",
              }}
              thumbColor={
                airtel
                  ? "#208AEF"
                  : "#F9FAFB"
              }
            />

          </View>

          {/* Orange */}

          <View
            style={
              styles.paymentRow
            }
          >

            <View
              style={
                styles.paymentInfo
              }>

              <Text
                style={
                  styles.paymentTitle
                }
              >
                Orange Money
              </Text>

              <TextInput
                value={
                  orangeNumber
                }
                onChangeText={
                  setOrangeNumber
                }
                placeholder="Numéro Orange Money"
                placeholderTextColor="#9CA3AF"
                keyboardType="phone-pad"
                style={
                  styles.smallInput
                }
              />

            </View>

            <Switch
              value={
                orange
              }
              onValueChange={
                setOrange
              }
              trackColor={{
                false: "#D1D5DB",
                true: "#93C5FD",
              }}
              thumbColor={
                orange
                  ? "#208AEF"
                  : "#F9FAFB"
              }
            />

          </View>

          {/* M-Pesa */}

          <View
            style={
              styles.paymentRow
            }
          >

            <View
              style={
                styles.paymentInfo
              }>

              <Text
                style={
                  styles.paymentTitle
                }
              >
                M-Pesa
              </Text>

              <TextInput
                value={
                  mpesaNumber
                }
                onChangeText={
                  setMpesaNumber
                }
                placeholder="Numéro M-Pesa"
                placeholderTextColor="#9CA3AF"
                keyboardType="phone-pad"
                style={
                  styles.smallInput
                }
              />

            </View>

            <Switch
              value={
                mpesa
              }
              onValueChange={
                setMpesa
              }
              trackColor={{
                false: "#D1D5DB",
                true: "#93C5FD",
              }}
              thumbColor={
                mpesa
                  ? "#208AEF"
                  : "#F9FAFB"
              }
            />

          </View>

        </View>

        {/* ================================================== */}
        {/* NOTIFICATIONS */}
        {/* ================================================== */}

        <View
          style={
            styles.section
          }
        >

          <View
            style={
              styles.sectionHeader
            }
          >
            <Bell
              size={21}
              color="#208AEF"
            />

            <Text
              style={
                styles.sectionTitle
              }
            >
              Notifications
            </Text>
          </View>

          <View
            style={
              styles.settingRow
            }
          >

            <View
              style={
                styles.settingIcon
              }
            >
              <Bell
                size={20}
                color="#208AEF"
              />
            </View>

            <View
              style={
                styles.settingContent
              }
            >

              <Text
                style={
                  styles.settingTitle
                }
              >
                Notifications de la plateforme
              </Text>

              <Text
                style={
                  styles.settingDescription
                }
              >
                Activer les notifications système de MarketSev.
              </Text>

            </View>

            <Switch
              value={
                notificationsEnabled
              }
              onValueChange={
                setNotificationsEnabled
              }
              trackColor={{
                false: "#D1D5DB",
                true: "#93C5FD",
              }}
              thumbColor={
                notificationsEnabled
                  ? "#208AEF"
                  : "#F9FAFB"
              }
            />

          </View>

        </View>

        {/* ================================================== */}
        {/* SUPPORT */}
        {/* ================================================== */}

        <View
          style={
            styles.section
          }
        >

          <View
            style={
              styles.sectionHeader
            }
          >
            <Headphones
              size={21}
              color="#208AEF"
            />

            <Text
              style={
                styles.sectionTitle
              }
            >
              Support
            </Text>
          </View>

          <View
            style={
              styles.field
            }
          >

            <Text
              style={
                styles.label
              }
            >
              Téléphone
            </Text>

            <TextInput
              value={
                supportPhone
              }
              onChangeText={
                setSupportPhone
              }
              placeholder="Numéro du support"
              placeholderTextColor="#9CA3AF"
              keyboardType="phone-pad"
              style={
                styles.input
              }
            />

          </View>

          <View
            style={
              styles.field
            }
          >

            <Text
              style={
                styles.label
              }
            >
              WhatsApp
            </Text>

            <TextInput
              value={
                supportWhatsapp
              }
              onChangeText={
                setSupportWhatsapp
              }
              placeholder="Numéro WhatsApp"
              placeholderTextColor="#9CA3AF"
              keyboardType="phone-pad"
              style={
                styles.input
              }
            />

          </View>

          <View
            style={
              styles.field
            }
          >

            <Text
              style={
                styles.label
              }
            >
              Email
            </Text>

            <TextInput
              value={
                supportEmail
              }
              onChangeText={
                setSupportEmail
              }
              placeholder="support@market-rdc.com"
              placeholderTextColor="#9CA3AF"
              keyboardType="email-address"
              autoCapitalize="none"
              style={
                styles.input
              }
            />

          </View>

        </View>

        {/* ================================================== */}
        {/* SÉCURITÉ */}
        {/* ================================================== */}

        <View
          style={
            styles.securityCard
          }
        >

          <View
            style={
              styles.securityIcon
            }
          >
            <ShieldCheck
              size={22}
              color="#16A34A"
            />
          </View>

          <View
            style={
              styles.securityContent
            }
          >

            <Text
              style={
                styles.securityTitle
              }
            >
              Contrôle sécurisé
            </Text>

            <Text
              style={
                styles.securityText
              }
            >
              Les règles importantes de MarketSev sont également
              contrôlées côté serveur.
            </Text>

          </View>

        </View>

        {/* ================================================== */}
        {/* BOUTON ENREGISTRER */}
        {/* ================================================== */}

        <TouchableOpacity
          activeOpacity={0.85}
          style={[
            styles.saveButton,
            saving &&
              styles.saveButtonDisabled,
          ]}
          onPress={
            saveSettings
          }
          disabled={
            saving
          }
        >

          {saving ? (
            <ActivityIndicator
              size="small"
              color="#FFFFFF"
            />
          ) : (
            <Save
              size={20}
              color="#FFFFFF"
            />
          )}

          <Text
            style={
              styles.saveButtonText
            }
          >
            {saving
              ? "Enregistrement..."
              : "Enregistrer les paramètres"}
          </Text>

        </TouchableOpacity>

        {/* ================================================== */}
        {/* INFORMATION */}
        {/* ================================================== */}

        <View
          style={
            styles.savedInfo
          }
        >

          <CheckCircle2
            size={17}
            color="#16A34A"
          />

          <Text
            style={
              styles.savedInfoText
            }
          >
            Les paramètres sont enregistrés dans Supabase.
          </Text>

        </View>

        <View
          style={{
            height: 40,
          }}
        />

      </ScrollView>
    </View>
  );
}

// ============================================================
// STYLES
// ============================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FA",
  },

  content: {
    padding: 20,
    paddingBottom: 40,
  },

  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F5F7FA",
  },

  loadingText: {
    marginTop: 12,
    fontSize: 15,
    color: "#6B7280",
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 22,
  },

  headerIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: "#EAF3FF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 13,
  },

  headerTextContainer: {
    flex: 1,
  },

  title: {
    fontSize: 25,
    fontWeight: "800",
    color: "#111827",
  },

  subtitle: {
    marginTop: 3,
    fontSize: 14,
    color: "#6B7280",
  },

  section: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 18,
  },

  sectionTitle: {
    marginLeft: 9,
    fontSize: 18,
    fontWeight: "800",
    color: "#111827",
  },

  field: {
    marginBottom: 16,
  },

  label: {
    fontSize: 13,
    fontWeight: "700",
    color: "#374151",
    marginBottom: 7,
  },

  input: {
    height: 48,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 15,
    color: "#111827",
    backgroundColor: "#FFFFFF",
  },

  smallInput: {
    height: 44,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 11,
    paddingHorizontal: 12,
    fontSize: 14,
    color: "#111827",
    backgroundColor: "#FFFFFF",
    marginTop: 7,
  },

  helperText: {
    marginTop: 5,
    fontSize: 11,
    color: "#9CA3AF",
  },

  row: {
    flexDirection: "row",
    gap: 12,
  },

  halfField: {
    flex: 1,
    marginBottom: 12,
  },

  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 13,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },

  activeSetting: {
    backgroundColor: "#F8FFF9",
    borderRadius: 14,
    paddingHorizontal: 8,
    marginHorizontal: -8,
  },

  disabledSetting: {
    backgroundColor: "#FFF8F8",
    borderRadius: 14,
    paddingHorizontal: 8,
    marginHorizontal: -8,
  },

  settingIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "#EEF6FF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },

  settingContent: {
    flex: 1,
    paddingRight: 10,
  },

  settingTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
  },

  settingDescription: {
    marginTop: 3,
    fontSize: 12,
    lineHeight: 17,
    color: "#6B7280",
  },

  statusText: {
    marginTop: 5,
    fontSize: 11,
    fontWeight: "700",
  },

  paymentRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 11,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },

  paymentInfo: {
    flex: 1,
    paddingRight: 12,
  },

  paymentTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
  },

  securityCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F0FDF4",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#BBF7D0",
    padding: 15,
    marginBottom: 18,
  },

  securityIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "#DCFCE7",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },

  securityContent: {
    flex: 1,
  },

  securityTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#166534",
  },

  securityText: {
    marginTop: 3,
    fontSize: 12,
    lineHeight: 17,
    color: "#4B5563",
  },

  saveButton: {
    minHeight: 54,
    borderRadius: 15,
    backgroundColor: "#208AEF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
    gap: 9,
    elevation: 3,
    shadowColor: "#208AEF",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: {
      width: 0,
      height: 4,
    },
  },

  saveButtonDisabled: {
    opacity: 0.65,
  },

  saveButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },

  savedInfo: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 14,
    gap: 6,
  },

  savedInfoText: {
    fontSize: 12,
    color: "#6B7280",
  },
});