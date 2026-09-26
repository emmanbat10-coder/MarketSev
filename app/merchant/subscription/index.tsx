
import React, {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  ActivityIndicator,
  Alert,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import * as DocumentPicker from "expo-document-picker";
import * as ImageManipulator from "expo-image-manipulator";
import * as FileSystem from "expo-file-system/legacy";

import {
  ArrowLeft,
  Banknote,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  CreditCard,
  Image as ImageIcon,
  LockKeyhole,
  Smartphone,
  X,
} from "lucide-react-native";

import { router } from "expo-router";

import { supabase } from "../../../services/supabase";


type SubscriptionType = {
  id?: number;
  plan?: string;
  status?: string;
  start_date?: string;
  end_date?: string;
  amount?: number;
  currency?: string;
  duration_months?: number;
};


type SettingsType = {
  id?: number;
  subscription_usd?: number;
  subscription_cdf?: number;
  subscription_duration_days?: number;
  notification_days_before?: number;
  airtel_money?: boolean;
  orange_money?: boolean;
  mpesa?: boolean;
  airtel_number?: string;
  orange_number?: string;
  mpesa_number?: string;
};


type StoreType = {
  id: number;
};


const DURATION_OPTIONS = [
  {
    months: 1,
    label: "1 mois",
  },
  {
    months: 3,
    label: "3 mois",
  },
  {
    months: 6,
    label: "6 mois",
  },
  {
    months: 12,
    label: "12 mois",
  },
];


/*
============================================================
LOGOS DES MODES DE PAIEMENT
============================================================
*/

const PAYMENT_LOGOS: Record<string, any> = {
  "Airtel Money":
    require(
      "../../../assets/image/Airtel_logo-01.png"
    ),

  "Orange Money":
    require(
      "../../../assets/image/orange-money-logo-png_seeklogo-440383.png"
    ),

  "M-Pesa Vodacom":
    require(
      "../../../assets/image/M-pesa-logo.png"
    ),
};


export default function SubscriptionScreen() {

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);


  const [subscription, setSubscription] =
    useState<SubscriptionType | null>(
      null
    );


  const [settings, setSettings] =
    useState<SettingsType | null>(
      null
    );


  const [paymentMethod, setPaymentMethod] =
    useState("");


  const [phoneNumber, setPhoneNumber] =
    useState("");


  const [currency, setCurrency] =
    useState<"USD" | "CDF">("USD");


  const [paymentImage, setPaymentImage] =
    useState<string | null>(null);


  const [uploading, setUploading] =
    useState(false);


  const [store, setStore] =
    useState<StoreType | null>(null);


  const [durationMonths, setDurationMonths] =
    useState(1);


  const priceUSD =
    Number(
      settings?.subscription_usd ?? 0
    );


  const priceCDF =
    Number(
      settings?.subscription_cdf ?? 0
    );


  const monthlyPrice =
    currency === "USD"
      ? priceUSD
      : priceCDF;


  const totalAmount =
    monthlyPrice * durationMonths;


  const formatAmount = (
    amount: number
  ) => {

    return Number(
      amount || 0
    ).toLocaleString(
      "fr-FR"
    );

  };


  const formatDate = (
    date?: string
  ) => {

    if (!date) {
      return "—";
    }


    try {

      return new Date(
        date
      ).toLocaleDateString(
        "fr-FR",
        {
          day: "2-digit",
          month: "long",
          year: "numeric",
        }
      );

    } catch {

      return "—";

    }

  };


  const dateToUTC = (
    dateString?: string
  ) => {

    if (!dateString) {
      return null;
    }


    const match =
      dateString
        .substring(0, 10)
        .split("-");


    if (
      match.length !== 3
    ) {
      return null;
    }


    const year =
      Number(match[0]);


    const month =
      Number(match[1]);


    const day =
      Number(match[2]);


    return Date.UTC(
      year,
      month - 1,
      day
    );

  };


  const subscriptionStats =
    useMemo(() => {

      const endUTC =
        dateToUTC(
          subscription?.end_date
        );


      if (!endUTC) {

        return {
          daysRemaining: 0,
          totalDays: 0,
          elapsedDays: 0,
          progress: 0,
          isExpired: false,
          expiresToday: false,
          isExpiringSoon: false,
        };

      }


      const startUTC =
        dateToUTC(
          subscription?.start_date
        ) ??
        endUTC -
          30 *
            86400000;


      const today =
        new Date();


      const todayUTC =
        Date.UTC(
          today.getFullYear(),
          today.getMonth(),
          today.getDate()
        );


      const totalDays =
        Math.max(
          1,
          Math.ceil(
            (endUTC -
              startUTC) /
              86400000
          )
        );


      const daysRemaining =
        Math.ceil(
          (endUTC -
            todayUTC) /
            86400000
        );


      const elapsedDays =
        Math.max(
          0,
          Math.min(
            totalDays,
            Math.ceil(
              (todayUTC -
                startUTC) /
                86400000
            )
          )
        );


      const progress =
        Math.max(
          0,
          Math.min(
            1,
            elapsedDays /
              totalDays
          )
        );


      const isExpired =
        daysRemaining < 0;


      const expiresToday =
        daysRemaining === 0;


      const isExpiringSoon =
        daysRemaining > 0 &&
        daysRemaining <= 7;


      return {
        daysRemaining:
          Math.max(
            0,
            daysRemaining
          ),
        totalDays,
        elapsedDays,
        progress,
        isExpired,
        expiresToday,
        isExpiringSoon,
      };

    }, [subscription]);


  const displayStatus =
    useMemo(() => {

      if (
        subscriptionStats.isExpired
      ) {
        return "expired";
      }


      if (
        subscriptionStats.expiresToday
      ) {
        return "today";
      }


      if (
        subscription?.status ===
        "active"
      ) {
        return "active";
      }


      if (
        subscription?.status ===
        "pending"
      ) {
        return "pending";
      }


      return (
        subscription?.status ??
        "pending"
      );

    }, [
      subscription,
      subscriptionStats,
    ]);


  const getStatusLabel =
    () => {

      switch (
        displayStatus
      ) {

        case "active":
          return "Abonnement actif";

        case "today":
          return "Expire aujourd'hui";

        case "expired":
          return "Abonnement expiré";

        case "pending":
          return "En attente";

        case "cancelled":
          return "Annulé";

        default:
          return "En attente";

      }

    };


  const getStatusColor =
    () => {

      switch (
        displayStatus
      ) {

        case "active":
          return "#16A34A";

        case "today":
          return "#D97706";

        case "expired":
          return "#DC2626";

        default:
          return "#D97706";

      }

    };


  const getStatusBackground =
    () => {

      switch (
        displayStatus
      ) {

        case "active":
          return "#ECFDF3";

        case "today":
          return "#FFF7ED";

        case "expired":
          return "#FEF2F2";

        default:
          return "#FFF7ED";

      }

    };


  const getPaymentNumber =
    () => {

      if (
        paymentMethod ===
        "Airtel Money"
      ) {
        return (
          settings?.airtel_number ??
          ""
        );
      }


      if (
        paymentMethod ===
        "Orange Money"
      ) {
        return (
          settings?.orange_number ??
          ""
        );
      }


      if (
        paymentMethod ===
        "M-Pesa Vodacom"
      ) {
        return (
          settings?.mpesa_number ??
          ""
        );
      }


      return "";

    };


  const paymentMethods =
    useMemo(() => {

      const methods: {
        name: string;
        number?: string;
      }[] = [];


      if (
        settings?.airtel_money
      ) {

        methods.push({
          name:
            "Airtel Money",
          number:
            settings.airtel_number,
        });

      }


      if (
        settings?.orange_money
      ) {

        methods.push({
          name:
            "Orange Money",
          number:
            settings.orange_number,
        });

      }


      if (
        settings?.mpesa
      ) {

        methods.push({
          name:
            "M-Pesa Vodacom",
          number:
            settings.mpesa_number,
        });

      }


      return methods;

    }, [settings]);


  /*
  ==========================================================
  CHARGEMENT INITIAL
  ==========================================================
  */

  useEffect(() => {

    loadSubscription();

  }, []);


  /*
  ==========================================================
  CHARGER ABONNEMENT
  ==========================================================
  */

  const loadSubscription =
    async () => {

      try {

        setLoading(true);


        const {
          data: {
            session,
          },
        } =
          await supabase.auth.getSession();


        if (!session) {

          router.replace(
            "/auth/login"
          );

          return;

        }


        const {
          data: storeData,
          error: storeError,
        } =
          await supabase
            .from("stores")
            .select("id")
            .eq(
              "user_id",
              session.user.id
            )
            .maybeSingle();


        if (storeError) {

          console.error(
            "Erreur boutique :",
            storeError
          );

          throw storeError;

        }


        if (!storeData) {

          setStore(null);

          setSubscription(
            null
          );

        } else {

          setStore(
            storeData
          );


          const {
            data:
              subscriptionData,
            error:
              subscriptionError,
          } =
            await supabase
              .from(
                "subscriptions"
              )
              .select("*")
              .eq(
                "store_id",
                storeData.id
              )
              .order(
                "created_at",
                {
                  ascending:
                    false,
                }
              )
              .limit(1);


          if (
            subscriptionError
          ) {

            console.error(
              "Erreur abonnement :",
              subscriptionError
            );

          }


          setSubscription(
            subscriptionData?.[0] ??
              null
          );

        }


        const {
          data:
            settingsData,
          error:
            settingsError,
        } =
          await supabase
            .from(
              "platform_settings"
            )
            .select(
              `
                id,
                subscription_usd,
                subscription_cdf,
                subscription_duration_days,
                notification_days_before,
                airtel_money,
                orange_money,
                mpesa,
                airtel_number,
                orange_number,
                mpesa_number
              `
            )
            .order(
              "id",
              {
                ascending:
                  true,
              }
            )
            .limit(1)
            .maybeSingle();


        if (settingsError) {

          console.error(
            "Erreur paramètres :",
            settingsError
          );

        }


        setSettings(
          settingsData ??
            null
        );

      } catch (error) {

        console.error(
          "Erreur chargement abonnement :",
          error
        );


        Alert.alert(
          "Erreur",
          "Impossible de charger les informations de votre abonnement."
        );

      } finally {

        setLoading(false);

        setRefreshing(false);

      }

    };


  /*
  ==========================================================
  REFRESH
  ==========================================================
  */

  const onRefresh =
    async () => {

      setRefreshing(true);

      await loadSubscription();

    };


  /*
  ==========================================================
  COMPRESSER L'IMAGE
  ==========================================================

  Cette compression sert à réduire le poids du fichier
  avant son stockage dans Supabase.

  - largeur maximale : 1200 px
  - qualité JPEG : 65 %
  - sortie : JPEG
  - pas de base64
  ==========================================================
  */

  const compressPaymentImage =
  async (
    uri: string
  ) => {

    try {

      if (
        !uri ||
        typeof uri !== "string"
      ) {

        return null;

      }


      const result =
        await ImageManipulator.manipulateAsync(
          uri,

          [
            {
              resize: {
                width: 1200,
              },
            },
          ],

          {
            compress: 0.65,

            format:
              ImageManipulator.SaveFormat.JPEG,

            base64: false,
          }
        );


      if (
        !result?.uri
      ) {

        return null;

      }


      console.log(
        "Preuve compressée :",
        result.uri
      );


      return result.uri;

    } catch (error) {

      console.error(
        "Erreur compression preuve :",
        error
      );

      return null;

    }

  };


  /*
  ==========================================================
  RÉCUPÉRER LE RÉSULTAT DU DOCUMENT PICKER
  ==========================================================
  */

  const handleDocumentResult =
    async (
      result:
        DocumentPicker.DocumentPickerResult
    ) => {

      if (
        result.canceled
      ) {

        return;

      }


      const asset =
        result.assets?.[0];


      if (
        !asset?.uri
      ) {

        Alert.alert(
          "Image invalide",
          "Impossible de récupérer cette image."
        );

        return;

      }


      const mimeType =
        asset.mimeType ??
        "";


      if (
        !mimeType.startsWith(
          "image/"
        )
      ) {

        Alert.alert(
          "Fichier invalide",
          "Veuillez sélectionner uniquement une image."
        );

        return;

      }


      console.log(
        "Image sélectionnée :",
        asset.uri
      );


      console.log(
        "Type :",
        mimeType
      );


      console.log(
  "Image sélectionnée :",
  asset.uri
);


/*
 * Compression locale avant affichage
 * et avant stockage.
 */
const compressedUri =
  await compressPaymentImage(
    asset.uri
  );


      if (
        !compressedUri
      ) {

        Alert.alert(
          "Erreur",
          "Impossible de compresser cette image. Veuillez essayer une autre image."
        );

        return;

      }


      setPaymentImage(
        compressedUri
      );

    };


  /*
  ==========================================================
  CHOISIR LA PREUVE DE PAIEMENT
  ==========================================================
  */

  const pickPaymentImage =
    async () => {

      if (
        uploading
      ) {

        return;

      }


      try {

        const result =
          await DocumentPicker.getDocumentAsync({

            type:
              "image/*",

            multiple:
              false,

            copyToCacheDirectory:
              true,

          });


        await handleDocumentResult(
          result
        );

      } catch (error) {

        console.error(
          "Erreur sélection preuve :",
          error
        );


        Alert.alert(
          "Impossible d'ajouter la preuve",
          "Une erreur s'est produite lors de la sélection de votre preuve de paiement. Veuillez réessayer."
        );

      }

    };


  /*
  ==========================================================
  SUPPRIMER LA PREUVE
  ==========================================================
  */

  const removePaymentImage =
    () => {

      setPaymentImage(
        null
      );

    };


  /*
  ==========================================================
  CONVERTIR BASE64 EN BYTES
  ==========================================================
  */

  const decode =
    (
      base64: string
    ) => {

      const binaryString =
        atob(
          base64
        );


      const bytes =
        new Uint8Array(
          binaryString.length
        );


      for (
        let i = 0;
        i <
        binaryString.length;
        i++
      ) {

        bytes[i] =
          binaryString.charCodeAt(
            i
          );

      }


      return bytes;

    };


  /*
  ==========================================================
  CRÉER LE PAIEMENT
  ==========================================================
  */

  const createPayment =
    async () => {

      if (
        ![
          1,
          3,
          6,
          12,
        ].includes(
          durationMonths
        )
      ) {

        Alert.alert(
          "Durée invalide",
          "Veuillez sélectionner une durée valide."
        );

        return;

      }


      if (
        monthlyPrice <= 0
      ) {

        Alert.alert(
          "Tarif indisponible",
          "Le tarif de l'abonnement n'est pas encore configuré."
        );

        return;

      }


      if (
        !paymentMethod
      ) {

        Alert.alert(
          "Mode de paiement",
          "Veuillez sélectionner un mode de paiement."
        );

        return;

      }


      if (
        !phoneNumber.trim()
      ) {

        Alert.alert(
          "Numéro de téléphone",
          "Veuillez saisir le numéro utilisé pour le paiement."
        );

        return;

      }


      if (
        !paymentImage
      ) {

        Alert.alert(
          "Preuve de paiement obligatoire",
          "Veuillez ajouter une preuve de paiement avant d'envoyer votre demande."
        );

        return;

      }


      if (
        !store?.id
      ) {

        Alert.alert(
          "Boutique introuvable",
          "Impossible d'identifier votre boutique."
        );

        return;

      }


      try {

        setUploading(true);


        /*
        ======================================================
        SESSION
        ======================================================
        */

        console.log(
          "========================================"
        );

        console.log(
          "DÉBUT ENVOI DEMANDE DE PAIEMENT"
        );

        console.log(
          "========================================"
        );


        const {
          data: {
            session,
          },
          error: sessionError,
        } =
          await supabase.auth.getSession();


        if (
          sessionError
        ) {

          console.error(
            "ERREUR SESSION :",
            sessionError
          );

          throw sessionError;

        }


        if (
          !session
        ) {

          Alert.alert(
            "Session expirée",
            "Veuillez vous reconnecter."
          );

          router.replace(
            "/auth/login"
          );

          return;

        }


        console.log(
          "SESSION OK - USER ID :",
          session.user.id
        );

        console.log(
          "STORE ID :",
          store.id
        );

        console.log(
          "SUBSCRIPTION ID :",
          subscription?.id ?? null
        );

        console.log(
          "MONTANT :",
          totalAmount
        );

        console.log(
          "DEVISE :",
          currency
        );

        console.log(
          "DURÉE :",
          durationMonths
        );

        console.log(
          "MODE PAIEMENT :",
          paymentMethod
        );


        /*
        ======================================================
        LECTURE IMAGE
        ======================================================
        */

        console.log(
          "Lecture de la preuve..."
        );


        const base64 =
          await FileSystem.readAsStringAsync(
            paymentImage,
            {
              encoding:
                "base64",
            }
          );


        if (
          !base64
        ) {

          throw new Error(
            "Impossible de lire la preuve de paiement."
          );

        }


        const fileBytes =
          decode(
            base64
          );


        console.log(
          "Taille finale de la preuve :",
          fileBytes.byteLength,
          "bytes"
        );


        /*
        ======================================================
        NOM FICHIER
        ======================================================
        */

        const filePath =
          `${session.user.id}_${Date.now()}.jpg`;


        console.log(
          "CHEMIN FICHIER :",
          filePath
        );


        /*
        ======================================================
        UPLOAD STORAGE
        ======================================================
        */

        console.log(
          "Upload vers bucket paiements..."
        );


        const {
          data:
            uploadData,
          error:
            uploadError,
        } =
          await supabase.storage
            .from(
              "paiements"
            )
            .upload(
              filePath,
              fileBytes,
              {
                contentType:
                  "image/jpeg",

                upsert:
                  false,
              }
            );


        console.log(
          "RÉSULTAT UPLOAD :",
          uploadData
        );


        if (
          uploadError
        ) {

          console.error(
            "ERREUR UPLOAD PAIEMENT :",
            uploadError
          );

          throw uploadError;

        }


        console.log(
          "UPLOAD STORAGE RÉUSSI"
        );


        /*
        ======================================================
        URL PUBLIQUE
        ======================================================
        */

        const {
          data:
            publicUrlData,
        } =
          supabase.storage
            .from(
              "paiements"
            )
            .getPublicUrl(
              filePath
            );


        const paymentImageUrl =
          publicUrlData.publicUrl;


        console.log(
          "URL IMAGE :",
          paymentImageUrl
        );


        /*
        ======================================================
        DONNÉES PAYMENT
        ======================================================
        */

        const amount =
          totalAmount;


        const paymentPayload = {
          store_id:
            store.id,

          subscription_id:
            subscription?.id ??
            null,

          payment_method:
            paymentMethod,

          phone_number:
            phoneNumber.trim(),

          amount,

          currency,

          duration_months:
            durationMonths,

          status:
            "pending",

          payment_image:
            paymentImageUrl,
        };


        console.log(
          "DONNÉES PAYMENT :",
          JSON.stringify(
            paymentPayload,
            null,
            2
          )
        );


        /*
        ======================================================
        INSERTION DANS PAYMENTS
        ======================================================
        */

        console.log(
          "INSERTION DANS payments..."
        );


        const {
          error:
            paymentError,
        } =
          await supabase
            .from(
              "payments"
            )
            .insert(
              paymentPayload
            );


        if (
          paymentError
        ) {

          console.error(
            "========================================"
          );

          console.error(
            "ERREUR INSERTION PAYMENTS"
          );

          console.error(
            "MESSAGE :",
            paymentError.message
          );

          console.error(
            "CODE :",
            paymentError.code
          );

          console.error(
            "DETAILS :",
            paymentError.details
          );

          console.error(
            "HINT :",
            paymentError.hint
          );

          console.error(
            "ERREUR COMPLÈTE :",
            JSON.stringify(
              paymentError,
              null,
              2
            )
          );

          console.error(
            "========================================"
          );

          throw paymentError;

        }


        /*
        ======================================================
        SUCCÈS
        ======================================================
        */

        console.log(
          "========================================"
        );

        console.log(
          "PAIEMENT CRÉÉ AVEC SUCCÈS"
        );

        console.log(
          "========================================"
        );


        Alert.alert(
          "Demande envoyée",
          `Votre demande de paiement de ${formatAmount(
            amount
          )} ${currency} pour ${durationMonths} mois a été envoyée avec succès.\n\nVotre paiement sera vérifié par le Super Admin.`
        );


        setPhoneNumber("");

        setPaymentMethod("");

        setPaymentImage(
          null
        );

        setDurationMonths(
          1
        );


      } catch (
        error
      ) {

        console.error(
          "ERREUR GLOBALE ENVOI PAIEMENT :",
          error
        );


        Alert.alert(
          "Erreur",
          "Impossible d'envoyer votre demande de paiement. Vérifiez votre connexion et réessayez."
        );

      } finally {

        setUploading(
          false
        );

      }

    };


  /*
  ==========================================================
  LOADING
  ==========================================================
  */

  if (
    loading
  ) {

    return (

      <View
        style={
          styles.loadingContainer
        }
      >

        <ActivityIndicator
          size="large"
          color="#16A34A"
        />

        <Text
          style={
            styles.loadingText
          }
        >
          Chargement de votre abonnement...
        </Text>

      </View>

    );

  }


  const statusColor =
    getStatusColor();


  const statusBackground =
    getStatusBackground();


  const paymentNumber =
    getPaymentNumber();


  return (

    <View
      style={
        styles.screen
      }
    >

      {/* DECORATION VERTE */}

      <View
        pointerEvents="none"
        style={
          styles.topDecoration
        }
      >

        <View
          style={
            styles.greenCircleOne
          }
        />

        <View
          style={
            styles.greenCircleTwo
          }
        />

        <View
          style={
            styles.greenLine
          }
        />

      </View>


      <ScrollView
        style={
          styles.scroll
        }
        contentContainerStyle={
          styles.container
        }
        showsVerticalScrollIndicator={
          false
        }
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={
              refreshing
            }
            onRefresh={
              onRefresh
            }
            tintColor="#16A34A"
          />
        }
      >

        {/* HEADER */}

        <View
          style={
            styles.header
          }
        >

          <TouchableOpacity
            style={
              styles.backButton
            }
            onPress={() =>
              router.back()
            }
            activeOpacity={
              0.8
            }
          >

            <ArrowLeft
              size={
                20
              }
              color="#111827"
            />

          </TouchableOpacity>


          <View
            style={
              styles.headerText
            }
          >

            <Text
              style={
                styles.title
              }
            >
              Mon abonnement
            </Text>


            <Text
              style={
                styles.subtitle
              }
            >
              Gérez votre abonnement MarketSev
            </Text>

          </View>


          <View
            style={
              styles.headerGreenIcon
            }
          >

            <CreditCard
              size={
                20
              }
              color="#16A34A"
            />

          </View>

        </View>


        {/* ABONNEMENT ACTUEL */}

        <View
          style={
            styles.subscriptionCard
          }
        >

          <View
            style={
              styles.subscriptionAccent
            }
          />


          <View
            style={
              styles.subscriptionContent
            }
          >

            <View
              style={
                styles.subscriptionTop
              }
            >

              <View>

                <Text
                  style={
                    styles.overline
                  }
                >
                  ABONNEMENT
                </Text>


                <Text
                  style={
                    styles.planName
                  }
                >
                  {
                    subscription?.plan ||
                    "Premium"
                  }
                </Text>

              </View>


              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor:
                      statusBackground,
                  },
                ]}
              >

                <View
                  style={[
                    styles.statusDot,
                    {
                      backgroundColor:
                        statusColor,
                    },
                  ]}
                />

                <Text
                  style={[
                    styles.statusText,
                    {
                      color:
                        statusColor,
                    },
                  ]}
                >
                  {
                    getStatusLabel()
                  }
                </Text>

              </View>

            </View>


            <View
              style={
                styles.remainingRow
              }
            >

              <View>

                <Text
                  style={
                    styles.remainingLabel
                  }
                >
                  {
                    subscriptionStats.isExpired
                      ? "Abonnement terminé"
                      : "Jours restants"
                  }
                </Text>


                <Text
                  style={
                    styles.remainingValue
                  }
                >
                  {
                    subscriptionStats.isExpired
                      ? "0"
                      : subscriptionStats.daysRemaining
                  }
                </Text>

              </View>


              <View
                style={
                  styles.expirationInfo
                }
              >

                <Text
                  style={
                    styles.expirationLabel
                  }
                >
                  Date d'expiration
                </Text>


                <Text
                  style={
                    styles.expirationValue
                  }
                >
                  {
                    formatDate(
                      subscription?.end_date
                    )
                  }
                </Text>

              </View>

            </View>


            <View
              style={
                styles.progressTrack
              }
            >

              <View
                style={[
                  styles.progressBar,
                  {
                    width: `${Math.round(
                      subscriptionStats.progress *
                        100
                    )}%`,
                    backgroundColor:
                      statusColor,
                  },
                ]}
              />

            </View>


            <Text
              style={
                styles.progressText
              }
            >
              {
                subscriptionStats.isExpired
                  ? "Votre abonnement a expiré."
                  : `${subscriptionStats.daysRemaining} jour${
                      subscriptionStats.daysRemaining >
                      1
                        ? "s"
                        : ""
                    } restant${
                      subscriptionStats.daysRemaining >
                      1
                        ? "s"
                        : ""
                    } sur ${
                      subscriptionStats.totalDays
                    }`
              }
            </Text>

          </View>

        </View>


        {/* ALERTES */}

        {
          subscriptionStats.isExpiringSoon &&
          !subscriptionStats.isExpired && (

            <View
              style={
                styles.warningBox
              }
            >

              <View
                style={
                  styles.warningIcon
                }
              >

                <Clock3
                  size={
                    18
                  }
                  color="#B45309"
                />

              </View>


              <View
                style={
                  styles.warningContent
                }
              >

                <Text
                  style={
                    styles.warningTitle
                  }
                >
                  Votre abonnement arrive bientôt à expiration
                </Text>


                <Text
                  style={
                    styles.warningText
                  }
                >
                  Pensez à renouveler votre abonnement avant la date d'expiration.
                </Text>

              </View>

            </View>

          )
        }


        {
          subscriptionStats.expiresToday && (

            <View
              style={
                styles.warningBox
              }
            >

              <View
                style={
                  styles.warningIcon
                }
              >

                <Clock3
                  size={
                    18
                  }
                  color="#B45309"
                />

              </View>


              <View
                style={
                  styles.warningContent
                }
              >

                <Text
                  style={
                    styles.warningTitle
                  }
                >
                  Votre abonnement expire aujourd'hui
                </Text>


                <Text
                  style={
                    styles.warningText
                  }
                >
                  Renouvelez-le pour continuer à utiliser votre boutique normalement.
                </Text>

              </View>

            </View>

          )
        }


        {
          subscriptionStats.isExpired && (

            <View
              style={
                styles.expiredBox
              }
            >

              <View
                style={
                  styles.expiredIcon
                }
              >

                <X
                  size={
                    18
                  }
                  color="#DC2626"
                />

              </View>


              <View
                style={
                  styles.warningContent
                }
              >

                <Text
                  style={
                    styles.expiredTitle
                  }
                >
                  Abonnement expiré
                </Text>


                <Text
                  style={
                    styles.expiredText
                  }
                >
                  Renouvelez votre abonnement pour réactiver votre boutique et vos produits.
                </Text>

              </View>

            </View>

          )
        }


        {/* INFORMATIONS */}

        <View
          style={
            styles.section
          }
        >

          <View
            style={
              styles.sectionHeading
            }
          >

            <View
              style={
                styles.sectionIndicator
              }
            />

            <Text
              style={
                styles.sectionTitle
              }
            >
              Informations
            </Text>

          </View>


          <View
            style={
              styles.infoCard
            }
          >

            <View
              style={
                styles.infoItem
              }
            >

              <CalendarDays
                size={
                  19
                }
                color="#16A34A"
              />

              <View
                style={
                  styles.infoText
                }
              >

                <Text
                  style={
                    styles.infoLabel
                  }
                >
                  Début
                </Text>


                <Text
                  style={
                    styles.infoValue
                  }
                >
                  {
                    formatDate(
                      subscription?.start_date
                    )
                  }
                </Text>

              </View>

            </View>


            <View
              style={
                styles.infoItem
              }
            >

              <Clock3
                size={
                  19
                }
                color="#16A34A"
              />

              <View
                style={
                  styles.infoText
                }
              >

                <Text
                  style={
                    styles.infoLabel
                  }
                >
                  Durée
                </Text>


                <Text
                  style={
                    styles.infoValue
                  }
                >
                  {
                    subscription?.duration_months
                      ? `${subscription.duration_months} mois`
                      : "—"
                  }
                </Text>

              </View>

            </View>


            <View
              style={
                styles.infoItem
              }
            >

              <Banknote
                size={
                  19
                }
                color="#16A34A"
              />

              <View
                style={
                  styles.infoText
                }
              >

                <Text
                  style={
                    styles.infoLabel
                  }
                >
                  Montant
                </Text>


                <Text
                  style={
                    styles.infoValue
                  }
                >
                  {
                    subscription?.amount
                      ? `${formatAmount(
                          Number(
                            subscription.amount
                          )
                        )} ${
                          subscription.currency ||
                          ""
                        }`
                      : "—"
                  }
                </Text>

              </View>

            </View>


            <View
              style={
                styles.infoItem
              }
            >

              <CreditCard
                size={
                  19
                }
                color="#16A34A"
              />

              <View
                style={
                  styles.infoText
                }
              >

                <Text
                  style={
                    styles.infoLabel
                  }
                >
                  Plan
                </Text>


                <Text
                  style={
                    styles.infoValue
                  }
                >
                  {
                    subscription?.plan ||
                    "Premium"
                  }
                </Text>

              </View>

            </View>

          </View>

        </View>


        {/* RENOUVELLEMENT */}

        <View
          style={
            styles.section
          }
        >

          <View
            style={
              styles.sectionHeading
            }
          >

            <View
              style={
                styles.sectionIndicator
              }
            />

            <Text
              style={
                styles.sectionTitle
              }
            >
              Renouveler l'abonnement
            </Text>

          </View>


          <Text
            style={
              styles.sectionDescription
            }
          >
            Choisissez la durée et la devise de votre renouvellement.
          </Text>


          {/* DUREE */}

          <View
            style={
              styles.card
            }
          >

            <Text
              style={
                styles.cardTitle
              }
            >
              1. Choisir la durée
            </Text>


            <View
              style={
                styles.durationGrid
              }
            >

              {
                DURATION_OPTIONS.map(
                  (
                    option
                  ) => {

                    const selected =
                      durationMonths ===
                      option.months;


                    return (

                      <TouchableOpacity
                        key={
                          option.months
                        }
                        activeOpacity={
                          0.8
                        }
                        onPress={() =>
                          setDurationMonths(
                            option.months
                          )
                        }
                        style={[
                          styles.durationOption,
                          selected &&
                            styles.durationOptionSelected,
                        ]}
                      >

                        <View
                          style={[
                            styles.radio,
                            selected &&
                              styles.radioSelected,
                          ]}
                        >

                          {
                            selected && (

                              <Check
                                size={
                                  12
                                }
                                color="#FFFFFF"
                              />

                            )
                          }

                        </View>


                        <View>

                          <Text
                            style={[
                              styles.durationLabel,
                              selected &&
                                styles.durationLabelSelected,
                            ]}
                          >
                            {
                              option.label
                            }
                          </Text>


                          <Text
                            style={[
                              styles.durationPrice,
                              selected &&
                                styles.durationPriceSelected,
                            ]}
                          >
                            {
                              formatAmount(
                                monthlyPrice *
                                  option.months
                              )
                            }{" "}
                            {
                              currency
                            }
                          </Text>

                        </View>

                      </TouchableOpacity>

                    );

                  }
                )
              }

            </View>

          </View>


          {/* DEVISE */}

          <View
            style={
              styles.card
            }
          >

            <Text
              style={
                styles.cardTitle
              }
            >
              2. Choisir la devise
            </Text>


            <View
              style={
                styles.currencySelector
              }
            >

              <TouchableOpacity
                activeOpacity={
                  0.8
                }
                onPress={() =>
                  setCurrency(
                    "USD"
                  )
                }
                style={[
                  styles.currencyOption,
                  currency ===
                    "USD" &&
                    styles.currencyOptionSelected,
                ]}
              >

                <View
                  style={
                    styles.currencyIcon
                  }
                >

                  <Text
                    style={
                      styles.currencyIconText
                    }
                  >
                    $
                  </Text>

                </View>


                <View
                  style={
                    styles.currencyText
                  }
                >

                  <Text
                    style={[
                      styles.currencyCode,
                      currency ===
                        "USD" &&
                        styles.currencyCodeSelected,
                    ]}
                  >
                    USD
                  </Text>


                  <Text
                    style={
                      styles.currencyName
                    }
                  >
                    Dollar américain
                  </Text>

                </View>


                {
                  currency ===
                    "USD" && (

                    <CheckCircle2
                      size={
                        19
                      }
                      color="#16A34A"
                    />

                  )
                }

              </TouchableOpacity>


              <TouchableOpacity
                activeOpacity={
                  0.8
                }
                onPress={() =>
                  setCurrency(
                    "CDF"
                  )
                }
                style={[
                  styles.currencyOption,
                  currency ===
                    "CDF" &&
                    styles.currencyOptionSelected,
                ]}
              >

                <View
                  style={
                    styles.currencyIcon
                  }
                >

                  <Text
                    style={
                      styles.currencyIconText
                    }
                  >
                    C
                  </Text>

                </View>


                <View
                  style={
                    styles.currencyText
                  }
                >

                  <Text
                    style={[
                      styles.currencyCode,
                      currency ===
                        "CDF" &&
                        styles.currencyCodeSelected,
                    ]}
                  >
                    CDF
                  </Text>


                  <Text
                    style={
                      styles.currencyName
                    }
                  >
                    Franc congolais
                  </Text>

                </View>


                {
                  currency ===
                    "CDF" && (

                    <CheckCircle2
                      size={
                        19
                      }
                      color="#16A34A"
                    />

                  )
                }

              </TouchableOpacity>

            </View>

          </View>


          {/* TOTAL */}

          <View
            style={
              styles.totalCard
            }
          >

            <View
              style={
                styles.totalLeft
              }
            >

              <View
                style={
                  styles.totalIcon
                }
              >

                <CreditCard
                  size={
                    18
                  }
                  color="#16A34A"
                />

              </View>


              <View>

                <Text
                  style={
                    styles.totalLabel
                  }
                >
                  Total à payer
                </Text>


                <Text
                  style={
                    styles.totalDuration
                  }
                >
                  {
                    durationMonths
                  } mois d'abonnement Premium
                </Text>

              </View>

            </View>


            <View
              style={
                styles.totalRight
              }
            >

              <Text
                style={
                  styles.totalAmount
                }
              >
                {
                  formatAmount(
                    totalAmount
                  )
                }
              </Text>


              <Text
                style={
                  styles.totalCurrency
                }
              >
                {
                  currency
                }
              </Text>

            </View>

          </View>

        </View>


        {/* PAIEMENT */}

        <View
          style={
            styles.section
          }
        >

          <View
            style={
              styles.sectionHeading
            }
          >

            <View
              style={
                styles.sectionIndicator
              }
            />

            <Text
              style={
                styles.sectionTitle
              }
            >
              Paiement
            </Text>

          </View>


          <Text
            style={
              styles.sectionDescription
            }
          >
            Effectuez le paiement puis envoyez la preuve pour validation.
          </Text>


          <View
            style={
              styles.card
            }
          >

            <Text
              style={
                styles.cardTitle
              }
            >
              3. Mode de paiement
            </Text>


            {
              paymentMethods.length ===
              0 ? (

                <View
                  style={
                    styles.emptyPayment
                  }
                >

                  <Text
                    style={
                      styles.emptyPaymentText
                    }
                  >
                    Aucun mode de paiement n'est actuellement disponible.
                  </Text>

                </View>

              ) : (

                <View
                  style={
                    styles.paymentMethods
                  }
                >

                  {
                    paymentMethods.map(
                      (
                        method
                      ) => {

                        const selected =
                          paymentMethod ===
                          method.name;


                        return (

                          <TouchableOpacity
                            key={
                              method.name
                            }
                            activeOpacity={
                              0.8
                            }
                            onPress={() =>
                              setPaymentMethod(
                                method.name
                              )
                            }
                            style={[
                              styles.paymentMethod,
                              selected &&
                                styles.paymentMethodSelected,
                            ]}
                          >

                            <View
                              style={[
                                styles.radio,
                                selected &&
                                  styles.radioSelected,
                              ]}
                            >

                              {
                                selected && (

                                  <Check
                                    size={
                                      12
                                    }
                                    color="#FFFFFF"
                                  />

                                )
                              }

                            </View>


                            {
                              PAYMENT_LOGOS[
                                method.name
                              ] ? (

                                <View
                                  style={
                                    styles.paymentLogoContainer
                                  }
                                >

                                  <Image
                                    source={
                                      PAYMENT_LOGOS[
                                        method.name
                                      ]
                                    }
                                    style={
                                      styles.paymentLogo
                                    }
                                    resizeMode="contain"
                                  />

                                </View>

                              ) : (

                                <View
                                  style={
                                    styles.paymentLogoContainer
                                  }
                                >

                                  <Smartphone
                                    size={
                                      19
                                    }
                                    color={
                                      selected
                                        ? "#16A34A"
                                        : "#64748B"
                                    }
                                  />

                                </View>

                              )
                            }


                            <View
                              style={
                                styles.paymentMethodText
                              }
                            >

                              <Text
                                style={[
                                  styles.paymentMethodName,
                                  selected &&
                                    styles.paymentMethodNameSelected,
                                ]}
                              >
                                {
                                  method.name
                                }
                              </Text>


                              {
                                method.number && (

                                  <Text
                                    style={
                                      styles.paymentMethodNumber
                                    }
                                  >
                                    {
                                      method.number
                                    }
                                  </Text>

                                )
                              }

                            </View>


                            <ChevronRight
                              size={
                                18
                              }
                              color="#94A3B8"
                            />

                          </TouchableOpacity>

                        );

                      }
                    )
                  }

                </View>

              )
            }


            {/* NUMERO DESTINATAIRE */}

            {
              paymentMethod &&
              paymentNumber ? (

                <View
                  style={
                    styles.destinationBox
                  }
                >

                  <View
                    style={
                      styles.destinationIcon
                    }
                  >

                    <Smartphone
                      size={
                        17
                      }
                      color="#16A34A"
                    />

                  </View>


                  <View
                    style={
                      styles.destinationText
                    }
                  >

                    <Text
                      style={
                        styles.destinationLabel
                      }
                    >
                      Numéro à utiliser
                    </Text>


                    <Text
                      style={
                        styles.destinationNumber
                      }
                    >
                      {
                        paymentNumber
                      }
                    </Text>

                  </View>

                </View>

              ) : null
            }


            {/* NUMERO UTILISATEUR */}

            <View
              style={
                styles.inputBlock
              }
            >

              <Text
                style={
                  styles.inputLabel
                }
              >
                Votre numéro de paiement
              </Text>


              <View
                style={
                  styles.inputContainer
                }
              >

                <Smartphone
                  size={
                    19
                  }
                  color="#94A3B8"
                />


                <TextInput
                  value={
                    phoneNumber
                  }
                  onChangeText={
                    setPhoneNumber
                  }
                  placeholder="Ex. +243 81 234 5678"
                  placeholderTextColor="#94A3B8"
                  keyboardType="phone-pad"
                  style={
                    styles.input
                  }
                />

              </View>


              <Text
                style={
                  styles.inputHelp
                }
              >
                Saisissez le numéro utilisé pour effectuer le paiement.
              </Text>

            </View>


            {/* PREUVE DE PAIEMENT */}

            <View
              style={
                styles.inputBlock
              }
            >

              <View
                style={
                  styles.proofHeader
                }
              >

                <View
                  style={
                    styles.proofTitleRow
                  }
                >

                  <View
                    style={
                      styles.proofTitleIcon
                    }
                  >

                    <ImageIcon
                      size={
                        17
                      }
                      color="#16A34A"
                    />

                  </View>


                  <View
                    style={
                      styles.proofTitleContent
                    }
                  >

                    <View
                      style={
                        styles.proofTitleLine
                      }
                    >

                      <Text
                        style={
                          styles.inputLabel
                        }
                      >
                        Preuve de paiement
                      </Text>


                      <View
                        style={
                          styles.requiredBadge
                        }
                      >

                        <Text
                          style={
                            styles.requiredBadgeText
                          }
                        >
                          OBLIGATOIRE
                        </Text>

                      </View>

                    </View>


                    <Text
                      style={
                        styles.proofDescription
                      }
                    >
                      Ajoutez une capture d'écran ou une photo confirmant votre paiement.
                    </Text>

                  </View>

                </View>

              </View>


              {
                !paymentImage ? (

                  <TouchableOpacity
                    activeOpacity={
                      0.82
                    }
                    onPress={
                      pickPaymentImage
                    }
                    disabled={
                      uploading
                    }
                    style={
                      styles.proofUploadCard
                    }
                  >

                    <View
                      style={
                        styles.proofUploadIcon
                      }
                    >

                      <ImageIcon
                        size={
                          25
                        }
                        color="#16A34A"
                      />

                    </View>


                    <View
                      style={
                        styles.proofUploadContent
                      }
                    >

                      <Text
                        style={
                          styles.proofUploadTitle
                        }
                      >
                        Ajouter une preuve de paiement
                      </Text>


                      <Text
                        style={
                          styles.proofUploadSubtitle
                        }
                      >
                        Appuyez ici pour sélectionner votre capture ou votre reçu de paiement.
                      </Text>


                      <View
                        style={
                          styles.proofFormatRow
                        }
                      >

                        <View
                          style={
                            styles.proofFormatDot
                          }
                        />


                        <Text
                          style={
                            styles.proofFormatText
                          }
                        >
                          JPG, PNG ou autre image • Compression automatique
                        </Text>

                      </View>

                    </View>


                    <View
                      style={
                        styles.proofArrow
                      }
                    >

                      <ChevronRight
                        size={
                          19
                        }
                        color="#16A34A"
                      />

                    </View>

                  </TouchableOpacity>

                ) : (

                  <View
                    style={
                      styles.proofSelectedCard
                    }
                  >

                    <View
                      style={
                        styles.proofPreviewWrapper
                      }
                    >

                      <Image
                        source={{
                          uri:
                            paymentImage,
                        }}
                        style={
                          styles.proofPreviewImage
                        }
                        resizeMode="cover"
                      />


                      <View
                        style={
                          styles.proofVerifiedBadge
                        }
                      >

                        <CheckCircle2
                          size={
                            15
                          }
                          color="#FFFFFF"
                        />


                        <Text
                          style={
                            styles.proofVerifiedText
                          }
                        >
                          Preuve ajoutée
                        </Text>

                      </View>

                    </View>


                    <View
                      style={
                        styles.proofSelectedBottom
                      }
                    >

                      <View
                        style={
                          styles.proofSelectedInfo
                        }
                      >

                        <View
                          style={
                            styles.proofSuccessIcon
                          }
                        >

                          <Check
                            size={
                              15
                            }
                            color="#16A34A"
                          />

                        </View>


                        <View
                          style={
                            styles.proofSelectedText
                          }
                        >

                          <Text
                            style={
                              styles.proofSelectedTitle
                            }
                          >
                            Preuve de paiement sélectionnée
                          </Text>


                          <Text
                            style={
                              styles.proofSelectedSubtitle
                            }
                          >
                            L'image a été compressée avant son envoi.
                          </Text>

                        </View>

                      </View>


                      <View
                        style={
                          styles.proofActions
                        }
                      >

                        <TouchableOpacity
                          activeOpacity={
                            0.8
                          }
                          onPress={
                            pickPaymentImage
                          }
                          disabled={
                            uploading
                          }
                          style={
                            styles.proofChangeButton
                          }
                        >

                          <ImageIcon
                            size={
                              16
                            }
                            color="#16A34A"
                          />

                          <Text
                            style={
                              styles.proofChangeText
                            }
                          >
                            Modifier
                          </Text>

                        </TouchableOpacity>


                        <TouchableOpacity
                          activeOpacity={
                            0.8
                          }
                          onPress={
                            removePaymentImage
                          }
                          disabled={
                            uploading
                          }
                          style={
                            styles.proofRemoveButton
                          }
                        >

                          <X
                            size={
                              17
                            }
                            color="#DC2626"
                          />

                        </TouchableOpacity>

                      </View>

                    </View>

                  </View>

                )
              }


              {
                !paymentImage && (

                  <View
                    style={
                      styles.proofRequiredMessage
                    }
                  >

                    <View
                      style={
                        styles.proofRequiredIcon
                      }
                    >

                      <LockKeyhole
                        size={
                          13
                        }
                        color="#B45309"
                      />

                    </View>


                    <Text
                      style={
                        styles.proofRequiredText
                      }
                    >
                      Une preuve de paiement est requise pour envoyer votre demande.
                    </Text>

                  </View>

                )
              }

            </View>

          </View>

        </View>


        {/* RESUME */}

        <View
          style={
            styles.section
          }
        >

          <View
            style={
              styles.sectionHeading
            }
          >

            <View
              style={
                styles.sectionIndicator
              }
            />

            <Text
              style={
                styles.sectionTitle
              }
            >
              Récapitulatif
            </Text>

          </View>


          <View
            style={
              styles.summaryCard
            }
          >

            <View
              style={
                styles.summaryRow
              }
            >

              <Text
                style={
                  styles.summaryLabel
                }
              >
                Abonnement
              </Text>


              <Text
                style={
                  styles.summaryValue
                }
              >
                Premium
              </Text>

            </View>


            <View
              style={
                styles.summaryRow
              }
            >

              <Text
                style={
                  styles.summaryLabel
                }
              >
                Durée
              </Text>


              <Text
                style={
                  styles.summaryValue
                }
              >
                {
                  durationMonths
                } mois
              </Text>

            </View>


            <View
              style={
                styles.summaryRow
              }
            >

              <Text
                style={
                  styles.summaryLabel
                }
              >
                Devise
              </Text>


              <Text
                style={
                  styles.summaryValue
                }
              >
                {
                  currency
                }
              </Text>

            </View>


            <View
              style={
                styles.summaryDivider
              }
            />


            <View
              style={
                styles.summaryTotalRow
              }
            >

              <Text
                style={
                  styles.summaryTotalLabel
                }
              >
                Total
              </Text>


              <Text
                style={
                  styles.summaryTotalValue
                }
              >
                {
                  formatAmount(
                    totalAmount
                  )
                }{" "}
                {
                  currency
                }
              </Text>

            </View>

          </View>

        </View>


        {/* SECURITE */}

        <View
          style={
            styles.securityBox
          }
        >

          <View
            style={
              styles.securityIcon
            }
          >

            <LockKeyhole
              size={
                18
              }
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
              Paiement sécurisé
            </Text>


            <Text
              style={
                styles.securityText
              }
            >
              Votre demande sera vérifiée par le Super Admin avant l'activation ou le renouvellement de votre abonnement.
            </Text>

          </View>

        </View>


        {/* BOUTON */}

        <TouchableOpacity
          activeOpacity={
            0.85
          }
          onPress={
            createPayment
          }
          disabled={
            uploading
          }
          style={[
            styles.submitButton,
            uploading &&
              styles.submitButtonDisabled,
          ]}
        >

          {
            uploading ? (

              <>

                <ActivityIndicator
                  size="small"
                  color="#FFFFFF"
                />


                <Text
                  style={
                    styles.submitButtonText
                  }
                >
                  Envoi en cours...
                </Text>

              </>

            ) : (

              <>

                <CreditCard
                  size={
                    20
                  }
                  color="#FFFFFF"
                />


                <Text
                  style={
                    styles.submitButtonText
                  }
                >
                  Envoyer la demande de paiement
                </Text>

              </>

            )
          }

        </TouchableOpacity>


        <Text
          style={
            styles.footerText
          }
        >
          Après vérification du paiement, votre abonnement sera traité par l'administration.
        </Text>


        <View
          style={
            styles.bottomSpace
          }
        />

      </ScrollView>

    </View>

  );
}


const styles =
  StyleSheet.create({

    screen: {
      flex: 1,
      backgroundColor:
        "#F3FAF6",
    },

    scroll: {
      flex: 1,
    },

    container: {
      paddingHorizontal: 16,
      paddingTop: 18,
      paddingBottom: 30,
    },

    topDecoration: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      height: 155,
      overflow: "hidden",
    },

    greenCircleOne: {
      position: "absolute",
      width: 190,
      height: 190,
      borderRadius: 95,
      backgroundColor:
        "#DCFCE7",
      top: -115,
      right: -55,
    },

    greenCircleTwo: {
      position: "absolute",
      width: 115,
      height: 115,
      borderRadius: 60,
      backgroundColor:
        "#BBF7D0",
      top: -75,
      left: -55,
      opacity: 0.65,
    },

    greenLine: {
      position: "absolute",
      left: 16,
      right: 16,
      bottom: 0,
      height: 3,
      borderRadius: 3,
      backgroundColor:
        "#22C55E",
      opacity: 0.22,
    },

    loadingContainer: {
      flex: 1,
      backgroundColor:
        "#F3FAF6",
      alignItems: "center",
      justifyContent: "center",
    },

    loadingText: {
      marginTop: 12,
      fontSize: 14,
      color: "#64748B",
    },

    header: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 18,
    },

    backButton: {
      width: 42,
      height: 42,
      borderRadius: 12,
      backgroundColor:
        "#FFFFFF",
      borderWidth: 1,
      borderColor:
        "#D9F0E1",
      alignItems: "center",
      justifyContent: "center",
      marginRight: 12,
    },

    headerText: {
      flex: 1,
    },

    title: {
      fontSize: 24,
      fontWeight: "700",
      color: "#0F172A",
    },

    subtitle: {
      marginTop: 3,
      fontSize: 13,
      color: "#64748B",
    },

    headerGreenIcon: {
      width: 42,
      height: 42,
      borderRadius: 12,
      backgroundColor:
        "#ECFDF3",
      borderWidth: 1,
      borderColor:
        "#BBF7D0",
      alignItems: "center",
      justifyContent: "center",
    },

    subscriptionCard: {
      backgroundColor:
        "#FFFFFF",
      borderRadius: 17,
      borderWidth: 1,
      borderColor:
        "#D7EBDD",
      marginBottom: 14,
      overflow: "hidden",
      shadowColor:
        "#166534",
      shadowOffset: {
        width: 0,
        height: 4,
      },
      shadowOpacity: 0.07,
      shadowRadius: 12,
      elevation: 2,
    },

    subscriptionAccent: {
      height: 5,
      backgroundColor:
        "#22C55E",
    },

    subscriptionContent: {
      padding: 18,
    },

    subscriptionTop: {
      flexDirection: "row",
      justifyContent:
        "space-between",
      alignItems:
        "flex-start",
    },

    overline: {
      fontSize: 11,
      fontWeight: "700",
      letterSpacing: 0.8,
      color: "#16A34A",
      marginBottom: 5,
    },

    planName: {
      fontSize: 24,
      fontWeight: "700",
      color: "#0F172A",
    },

    statusBadge: {
      flexDirection: "row",
      alignItems: "center",
      borderRadius: 20,
      paddingHorizontal: 10,
      paddingVertical: 7,
    },

    statusDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      marginRight: 6,
    },

    statusText: {
      fontSize: 11,
      fontWeight: "700",
    },

    remainingRow: {
      marginTop: 24,
      flexDirection: "row",
      justifyContent:
        "space-between",
      alignItems:
        "flex-end",
    },

    remainingLabel: {
      fontSize: 12,
      color: "#64748B",
      marginBottom: 2,
    },

    remainingValue: {
      fontSize: 30,
      lineHeight: 34,
      fontWeight: "700",
      color: "#166534",
    },

    expirationInfo: {
      alignItems: "flex-end",
    },

    expirationLabel: {
      fontSize: 12,
      color: "#64748B",
      marginBottom: 3,
    },

    expirationValue: {
      fontSize: 13,
      fontWeight: "600",
      color: "#334155",
    },

    progressTrack: {
      height: 7,
      backgroundColor:
        "#DCFCE7",
      borderRadius: 10,
      overflow: "hidden",
      marginTop: 20,
    },

    progressBar: {
      height: "100%",
      borderRadius: 10,
    },

    progressText: {
      marginTop: 8,
      fontSize: 11,
      color: "#64748B",
    },

    warningBox: {
      flexDirection: "row",
      alignItems:
        "flex-start",
      backgroundColor:
        "#FFFBEB",
      borderWidth: 1,
      borderColor:
        "#FDE68A",
      borderRadius: 13,
      padding: 14,
      marginBottom: 14,
    },

    warningIcon: {
      width: 32,
      height: 32,
      borderRadius: 9,
      backgroundColor:
        "#FEF3C7",
      alignItems:
        "center",
      justifyContent:
        "center",
    },

    warningContent: {
      flex: 1,
      marginLeft: 10,
    },

    warningTitle: {
      fontSize: 13,
      fontWeight: "700",
      color: "#92400E",
    },

    warningText: {
      marginTop: 4,
      fontSize: 12,
      lineHeight: 18,
      color: "#A16207",
    },

    expiredBox: {
      flexDirection: "row",
      alignItems:
        "flex-start",
      backgroundColor:
        "#FEF2F2",
      borderWidth: 1,
      borderColor:
        "#FECACA",
      borderRadius: 13,
      padding: 14,
      marginBottom: 14,
    },

    expiredIcon: {
      width: 32,
      height: 32,
      borderRadius: 9,
      backgroundColor:
        "#FEE2E2",
      alignItems:
        "center",
      justifyContent:
        "center",
    },

    expiredTitle: {
      fontSize: 13,
      fontWeight: "700",
      color: "#991B1B",
    },

    expiredText: {
      marginTop: 4,
      fontSize: 12,
      lineHeight: 18,
      color: "#B91C1C",
    },

    section: {
      marginTop: 8,
      marginBottom: 14,
    },

    sectionHeading: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 5,
    },

    sectionIndicator: {
      width: 4,
      height: 19,
      borderRadius: 4,
      backgroundColor:
        "#22C55E",
      marginRight: 8,
    },

    sectionTitle: {
      fontSize: 17,
      fontWeight: "700",
      color: "#0F172A",
    },

    sectionDescription: {
      fontSize: 12,
      lineHeight: 18,
      color: "#64748B",
      marginBottom: 12,
    },

    infoCard: {
      backgroundColor:
        "#FFFFFF",
      borderRadius: 15,
      borderWidth: 1,
      borderColor:
        "#D7EBDD",
      padding: 15,
      flexDirection: "row",
      flexWrap: "wrap",
    },

    infoItem: {
      width: "50%",
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 9,
    },

    infoText: {
      marginLeft: 9,
      flex: 1,
    },

    infoLabel: {
      fontSize: 11,
      color: "#94A3B8",
      marginBottom: 2,
    },

    infoValue: {
      fontSize: 13,
      fontWeight: "600",
      color: "#334155",
    },

    card: {
      backgroundColor:
        "#FFFFFF",
      borderRadius: 15,
      borderWidth: 1,
      borderColor:
        "#D7EBDD",
      padding: 16,
      marginBottom: 10,
    },

    cardTitle: {
      fontSize: 14,
      fontWeight: "700",
      color: "#1E293B",
      marginBottom: 13,
    },

    durationGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent:
        "space-between",
    },

    durationOption: {
      width: "48.5%",
      minHeight: 66,
      borderWidth: 1,
      borderColor:
        "#E2E8F0",
      borderRadius: 11,
      paddingHorizontal: 11,
      paddingVertical: 10,
      flexDirection: "row",
      alignItems:
        "center",
      marginBottom: 9,
      backgroundColor:
        "#FFFFFF",
    },

    durationOptionSelected: {
      borderColor:
        "#4ADE80",
      backgroundColor:
        "#F0FDF4",
    },

    radio: {
      width: 20,
      height: 20,
      borderRadius: 10,
      borderWidth: 1.5,
      borderColor:
        "#CBD5E1",
      alignItems:
        "center",
      justifyContent:
        "center",
      marginRight: 9,
    },

    radioSelected: {
      backgroundColor:
        "#16A34A",
      borderColor:
        "#16A34A",
    },

    durationLabel: {
      fontSize: 13,
      fontWeight: "600",
      color: "#334155",
    },

    durationLabelSelected: {
      color: "#166534",
    },

    durationPrice: {
      marginTop: 3,
      fontSize: 11,
      color: "#64748B",
    },

    durationPriceSelected: {
      color: "#16A34A",
      fontWeight: "600",
    },

    currencySelector: {
      gap: 8,
    },

    currencyOption: {
      minHeight: 61,
      borderWidth: 1,
      borderColor:
        "#E2E8F0",
      borderRadius: 11,
      paddingHorizontal: 11,
      flexDirection: "row",
      alignItems:
        "center",
    },

    currencyOptionSelected: {
      borderColor:
        "#86EFAC",
      backgroundColor:
        "#F0FDF4",
    },

    currencyIcon: {
      width: 36,
      height: 36,
      borderRadius: 9,
      backgroundColor:
        "#ECFDF3",
      alignItems:
        "center",
      justifyContent:
        "center",
    },

    currencyIconText: {
      fontSize: 16,
      fontWeight: "800",
      color: "#16A34A",
    },

    currencyText: {
      flex: 1,
      marginLeft: 10,
    },

    currencyCode: {
      fontSize: 14,
      fontWeight: "700",
      color: "#334155",
    },

    currencyCodeSelected: {
      color: "#166534",
    },

    currencyName: {
      marginTop: 2,
      fontSize: 11,
      color: "#64748B",
    },

    totalCard: {
      backgroundColor:
        "#ECFDF3",
      borderRadius: 15,
      borderWidth: 1,
      borderColor:
        "#BBF7D0",
      padding: 16,
      flexDirection: "row",
      justifyContent:
        "space-between",
      alignItems:
        "center",
      marginTop: 2,
    },

    totalLeft: {
      flexDirection: "row",
      alignItems:
        "center",
      flex: 1,
    },

    totalIcon: {
      width: 38,
      height: 38,
      borderRadius: 10,
      backgroundColor:
        "#FFFFFF",
      alignItems:
        "center",
      justifyContent:
        "center",
      marginRight: 10,
    },

    totalLabel: {
      fontSize: 13,
      fontWeight: "700",
      color: "#166534",
    },

    totalDuration: {
      marginTop: 4,
      fontSize: 11,
      color: "#64748B",
    },

    totalRight: {
      alignItems:
        "flex-end",
    },

    totalAmount: {
      fontSize: 21,
      fontWeight: "800",
      color: "#166534",
    },

    totalCurrency: {
      marginTop: 1,
      fontSize: 11,
      fontWeight: "600",
      color: "#16A34A",
    },

    paymentMethods: {
      gap: 8,
    },

    paymentMethod: {
      minHeight: 61,
      borderWidth: 1,
      borderColor:
        "#E2E8F0",
      borderRadius: 11,
      paddingHorizontal: 11,
      flexDirection: "row",
      alignItems:
        "center",
    },

    paymentMethodSelected: {
      borderColor:
        "#86EFAC",
      backgroundColor:
        "#F0FDF4",
    },

    paymentLogoContainer: {
      width: 42,
      height: 42,
      borderRadius: 9,
      backgroundColor:
        "#FFFFFF",
      borderWidth: 1,
      borderColor:
        "#E2E8F0",
      alignItems:
        "center",
      justifyContent:
        "center",
      overflow: "hidden",
    },

    paymentLogo: {
      width: 34,
      height: 34,
    },

    paymentMethodText: {
      flex: 1,
      marginLeft: 9,
    },

    paymentMethodName: {
      fontSize: 13,
      fontWeight: "600",
      color: "#334155",
    },

    paymentMethodNameSelected: {
      color: "#166534",
    },

    paymentMethodNumber: {
      marginTop: 3,
      fontSize: 11,
      color: "#64748B",
    },

    emptyPayment: {
      backgroundColor:
        "#F8FAFC",
      borderRadius: 10,
      padding: 13,
    },

    emptyPaymentText: {
      fontSize: 12,
      color: "#64748B",
      lineHeight: 18,
    },

    destinationBox: {
      flexDirection: "row",
      alignItems:
        "center",
      backgroundColor:
        "#F0FDF4",
      borderWidth: 1,
      borderColor:
        "#BBF7D0",
      borderRadius: 10,
      padding: 12,
      marginTop: 12,
    },

    destinationIcon: {
      width: 35,
      height: 35,
      borderRadius: 9,
      backgroundColor:
        "#FFFFFF",
      alignItems:
        "center",
      justifyContent:
        "center",
    },

    destinationText: {
      marginLeft: 9,
    },

    destinationLabel: {
      fontSize: 11,
      color: "#64748B",
      marginBottom: 3,
    },

    destinationNumber: {
      fontSize: 16,
      fontWeight: "700",
      color: "#166534",
    },

    inputBlock: {
      marginTop: 16,
    },

    inputLabel: {
      fontSize: 12,
      fontWeight: "600",
      color: "#334155",
      marginBottom: 7,
    },

    inputContainer: {
      height: 48,
      borderWidth: 1,
      borderColor:
        "#CBD5E1",
      borderRadius: 10,
      backgroundColor:
        "#FFFFFF",
      paddingHorizontal: 12,
      flexDirection: "row",
      alignItems:
        "center",
    },

    input: {
      flex: 1,
      marginLeft: 9,
      fontSize: 14,
      color: "#0F172A",
    },

    inputHelp: {
      marginTop: 6,
      fontSize: 11,
      lineHeight: 16,
      color: "#94A3B8",
    },

    proofHeader: {
      marginBottom: 9,
    },

    proofTitleRow: {
      flexDirection: "row",
      alignItems:
        "flex-start",
    },

    proofTitleIcon: {
      width: 34,
      height: 34,
      borderRadius: 9,
      backgroundColor:
        "#ECFDF3",
      borderWidth: 1,
      borderColor:
        "#BBF7D0",
      alignItems:
        "center",
      justifyContent:
        "center",
      marginRight: 9,
    },

    proofTitleContent: {
      flex: 1,
    },

    proofTitleLine: {
      flexDirection: "row",
      alignItems:
        "center",
      flexWrap: "wrap",
    },

    proofDescription: {
      marginTop: 3,
      fontSize: 11,
      lineHeight: 16,
      color: "#64748B",
    },

    requiredBadge: {
      marginLeft: 7,
      paddingHorizontal: 7,
      paddingVertical: 3,
      borderRadius: 6,
      backgroundColor:
        "#FEF2F2",
      borderWidth: 1,
      borderColor:
        "#FECACA",
    },

    requiredBadgeText: {
      fontSize: 8,
      fontWeight: "800",
      letterSpacing: 0.4,
      color: "#DC2626",
    },

    proofUploadCard: {
      minHeight: 105,
      borderWidth: 1.5,
      borderColor:
        "#4ADE80",
      borderStyle: "dashed",
      borderRadius: 14,
      padding: 13,
      backgroundColor:
        "#F0FDF4",
      flexDirection: "row",
      alignItems:
        "center",
    },

    proofUploadIcon: {
      width: 48,
      height: 48,
      borderRadius: 12,
      backgroundColor:
        "#FFFFFF",
      borderWidth: 1,
      borderColor:
        "#BBF7D0",
      alignItems:
        "center",
      justifyContent:
        "center",
      marginRight: 11,
    },

    proofUploadContent: {
      flex: 1,
    },

    proofUploadTitle: {
      fontSize: 13,
      fontWeight: "800",
      color: "#166534",
    },

    proofUploadSubtitle: {
      marginTop: 4,
      fontSize: 11,
      lineHeight: 16,
      color: "#64748B",
    },

    proofFormatRow: {
      flexDirection: "row",
      alignItems:
        "center",
      marginTop: 6,
    },

    proofFormatDot: {
      width: 5,
      height: 5,
      borderRadius: 3,
      backgroundColor:
        "#22C55E",
      marginRight: 5,
    },

    proofFormatText: {
      fontSize: 9,
      fontWeight: "600",
      color: "#16A34A",
    },

    proofArrow: {
      width: 30,
      height: 30,
      borderRadius: 8,
      backgroundColor:
        "#FFFFFF",
      alignItems:
        "center",
      justifyContent:
        "center",
      marginLeft: 7,
    },

    proofSelectedCard: {
      borderWidth: 1,
      borderColor:
        "#86EFAC",
      borderRadius: 14,
      backgroundColor:
        "#FFFFFF",
      overflow: "hidden",
    },

    proofPreviewWrapper: {
      width: "100%",
      height: 190,
      backgroundColor:
        "#F1F5F9",
      position: "relative",
    },

    proofPreviewImage: {
      width: "100%",
      height: "100%",
    },

    proofVerifiedBadge: {
      position: "absolute",
      top: 10,
      left: 10,
      flexDirection:
        "row",
      alignItems:
        "center",
      backgroundColor:
        "#16A34A",
      borderRadius: 8,
      paddingHorizontal: 9,
      paddingVertical: 6,
    },

    proofVerifiedText: {
      marginLeft: 5,
      fontSize: 10,
      fontWeight: "700",
      color: "#FFFFFF",
    },

    proofSelectedBottom: {
      padding: 11,
    },

    proofSelectedInfo: {
      flexDirection:
        "row",
      alignItems:
        "center",
    },

    proofSuccessIcon: {
      width: 30,
      height: 30,
      borderRadius: 8,
      backgroundColor:
        "#ECFDF3",
      alignItems:
        "center",
      justifyContent:
        "center",
    },

    proofSelectedText: {
      flex: 1,
      marginLeft: 8,
    },

    proofSelectedTitle: {
      fontSize: 12,
      fontWeight: "700",
      color: "#166534",
    },

    proofSelectedSubtitle: {
      marginTop: 2,
      fontSize: 10,
      lineHeight: 15,
      color: "#64748B",
    },

    proofActions: {
      flexDirection:
        "row",
      alignItems:
        "center",
      justifyContent:
        "flex-end",
      marginTop: 10,
    },

    proofChangeButton: {
      height: 35,
      paddingHorizontal: 11,
      borderRadius: 8,
      backgroundColor:
        "#ECFDF3",
      borderWidth: 1,
      borderColor:
        "#BBF7D0",
      flexDirection:
        "row",
      alignItems:
        "center",
    },

    proofChangeText: {
      marginLeft: 5,
      fontSize: 11,
      fontWeight: "700",
      color: "#166534",
    },

    proofRemoveButton: {
      width: 35,
      height: 35,
      borderRadius: 8,
      backgroundColor:
        "#FEF2F2",
      borderWidth: 1,
      borderColor:
        "#FECACA",
      alignItems:
        "center",
      justifyContent:
        "center",
      marginLeft: 7,
    },

    proofRequiredMessage: {
      flexDirection:
        "row",
      alignItems:
        "center",
      backgroundColor:
        "#FFFBEB",
      borderWidth: 1,
      borderColor:
        "#FDE68A",
      borderRadius: 9,
      paddingHorizontal: 9,
      paddingVertical: 8,
      marginTop: 8,
    },

    proofRequiredIcon: {
      width: 24,
      height: 24,
      borderRadius: 6,
      backgroundColor:
        "#FEF3C7",
      alignItems:
        "center",
      justifyContent:
        "center",
      marginRight: 7,
    },

    proofRequiredText: {
      flex: 1,
      fontSize: 10,
      lineHeight: 15,
      color: "#92400E",
      fontWeight: "600",
    },

    summaryCard: {
      backgroundColor:
        "#FFFFFF",
      borderRadius: 15,
      borderWidth: 1,
      borderColor:
        "#D7EBDD",
      padding: 16,
    },

    summaryRow: {
      flexDirection:
        "row",
      justifyContent:
        "space-between",
      alignItems:
        "center",
      paddingVertical: 7,
    },

    summaryLabel: {
      fontSize: 12,
      color: "#64748B",
    },

    summaryValue: {
      fontSize: 13,
      fontWeight: "600",
      color: "#334155",
    },

    summaryDivider: {
      height: 1,
      backgroundColor:
        "#D7EBDD",
      marginVertical: 7,
    },

    summaryTotalRow: {
      flexDirection:
        "row",
      justifyContent:
        "space-between",
      alignItems:
        "center",
      paddingTop: 5,
    },

    summaryTotalLabel: {
      fontSize: 14,
      fontWeight: "700",
      color: "#0F172A",
    },

    summaryTotalValue: {
      fontSize: 17,
      fontWeight: "800",
      color: "#16A34A",
    },

    securityBox: {
      flexDirection:
        "row",
      backgroundColor:
        "#ECFDF3",
      borderWidth: 1,
      borderColor:
        "#BBF7D0",
      borderRadius: 12,
      padding: 13,
      marginTop: 4,
      marginBottom: 14,
    },

    securityIcon: {
      width: 32,
      height: 32,
      borderRadius: 8,
      backgroundColor:
        "#FFFFFF",
      alignItems:
        "center",
      justifyContent:
        "center",
    },

    securityContent: {
      flex: 1,
      marginLeft: 10,
    },

    securityTitle: {
      fontSize: 12,
      fontWeight: "700",
      color: "#166534",
    },

    securityText: {
      marginTop: 3,
      fontSize: 11,
      lineHeight: 17,
      color: "#64748B",
    },

    submitButton: {
      minHeight: 53,
      borderRadius: 12,
      backgroundColor:
        "#16A34A",
      flexDirection:
        "row",
      alignItems:
        "center",
      justifyContent:
        "center",
      paddingHorizontal: 16,
      gap: 9,
      shadowColor:
        "#16A34A",
      shadowOffset: {
        width: 0,
        height: 4,
      },
      shadowOpacity: 0.18,
      shadowRadius: 8,
      elevation: 3,
    },

    submitButtonDisabled: {
      opacity: 0.7,
    },

    submitButtonText: {
      fontSize: 14,
      fontWeight: "700",
      color: "#FFFFFF",
    },

    footerText: {
      textAlign:
        "center",
      marginTop: 10,
      paddingHorizontal: 20,
      fontSize: 10,
      lineHeight: 15,
      color: "#94A3B8",
    },

    bottomSpace: {
      height: 15,
    },

  });

