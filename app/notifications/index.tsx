import React, {
  useCallback,
  useState,
} from "react";

import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from "react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  Bell,
  CheckCheck,
  CreditCard,
  AlertCircle,
  Info,
  Trash2,
  Store,
  ChevronRight,
  CalendarDays,
} from "lucide-react-native";

import {
  router,
  useFocusEffect,
} from "expo-router";

import { supabase } from "../../services/supabase";


/*
============================================================
CONFIGURATION
============================================================
*/

const MAX_NOTIFICATIONS = 15;

const NOTIFICATION_LAST_VISIT_KEY =
  "@market_rdc_notifications_last_visit";


/*
============================================================
TYPE NOTIFICATION
============================================================
*/

type Notification = {
  id: string;
  user_id: string | null;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  created_at: string;
  is_new?: boolean;
};


/*
============================================================
TYPE DATABASE NOTIFICATION
============================================================
*/

type DatabaseNotification = {
  id: string;
  user_id: string | null;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  created_at: string;
};


/*
============================================================
TYPE INFORMATIONS ABONNEMENT
============================================================
*/

type SubscriptionInfo = {
  expiryDate?: string;
  amount?: string;
};


/*
============================================================
ÉCRAN NOTIFICATIONS
============================================================
*/

export default function Notifications() {

  const [
    notifications,
    setNotifications,
  ] = useState<Notification[]>([]);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    refreshing,
    setRefreshing,
  ] = useState(false);

  const [
    subscriptionInfo,
    setSubscriptionInfo,
  ] = useState<SubscriptionInfo>({});


  /*
  ==========================================================
  CHARGER À CHAQUE RETOUR SUR L'ÉCRAN
  ==========================================================
  */

  useFocusEffect(
    useCallback(() => {
      loadNotifications();
    }, [])
  );


  /*
  ==========================================================
  VÉRIFIER SUPER ADMIN
  ==========================================================
  */

  async function checkIsSuperAdmin(
    userId: string
  ): Promise<boolean> {

    try {

      const {
        data: roleData,
        error: roleError,
      } = await supabase
        .from("roles")
        .select("role")
        .eq("user_id", userId)
        .eq("role", "super_admin")
        .maybeSingle();

      if (roleError) {

        console.log(
          "ERREUR VÉRIFICATION SUPER ADMIN :",
          roleError
        );

        return false;
      }

      return roleData?.role === "super_admin";

    } catch (error) {

      console.log(
        "ERREUR CHECK SUPER ADMIN :",
        error
      );

      return false;
    }
  }


  /*
  ==========================================================
  DATE DE DÉBUT DES NOTIFICATIONS
  ==========================================================
  */

  async function getNotificationStartDate(
    userId: string,
    accountCreatedAt?: string
  ): Promise<string> {

    try {

      const {
        data: store,
        error: storeError,
      } = await supabase
        .from("stores")
        .select("id, created_at")
        .eq("user_id", userId)
        .order("created_at", {
          ascending: true,
        })
        .limit(1)
        .maybeSingle();

      if (
        !storeError &&
        store &&
        store.created_at
      ) {

        return store.created_at;
      }

      if (accountCreatedAt) {
        return accountCreatedAt;
      }

      return new Date().toISOString();

    } catch (error) {

      console.log(
        "ERREUR DATE DÉBUT NOTIFICATIONS :",
        error
      );

      return (
        accountCreatedAt ||
        new Date().toISOString()
      );
    }
  }


  /*
  ==========================================================
  DERNIÈRE VISITE
  ==========================================================
  */

  async function getLastNotificationVisit(): Promise<number> {

    try {

      const value =
        await AsyncStorage.getItem(
          NOTIFICATION_LAST_VISIT_KEY
        );

      if (!value) {
        return 0;
      }

      const timestamp = Number(value);

      if (Number.isNaN(timestamp)) {
        return 0;
      }

      return timestamp;

    } catch (error) {

      console.log(
        "ERREUR RÉCUPÉRATION DERNIÈRE VISITE :",
        error
      );

      return 0;
    }
  }


  /*
  ==========================================================
  ENREGISTRER LA VISITE
  ==========================================================
  */

  async function saveCurrentNotificationVisit() {

    try {

      await AsyncStorage.setItem(
        NOTIFICATION_LAST_VISIT_KEY,
        Date.now().toString()
      );

    } catch (error) {

      console.log(
        "ERREUR ENREGISTREMENT DERNIÈRE VISITE :",
        error
      );
    }
  }


  /*
  ==========================================================
  LIMITER À 15
  ==========================================================
  */

  function limitNotifications(
    list: Notification[]
  ): Notification[] {

    return [...list]
      .sort(
        (a, b) =>
          new Date(
            b.created_at
          ).getTime() -
          new Date(
            a.created_at
          ).getTime()
      )
      .slice(
        0,
        MAX_NOTIFICATIONS
      );
  }


  /*
  ==========================================================
  TROUVER UNE VALEUR DANS UN OBJET
  ==========================================================
  */

  function getFirstValue(
    object: Record<string, unknown>,
    keys: string[]
  ): unknown {

    for (const key of keys) {

      const value = object[key];

      if (
        value !== undefined &&
        value !== null &&
        value !== ""
      ) {
        return value;
      }
    }

    return undefined;
  }


  /*
  ==========================================================
  FORMATER UNE DATE
  ==========================================================
  */

  function formatDate(
    date: string
  ) {

    const parsedDate =
      new Date(date);

    if (
      Number.isNaN(
        parsedDate.getTime()
      )
    ) {
      return date;
    }

    return parsedDate.toLocaleDateString(
      "fr-FR",
      {
        day: "2-digit",
        month: "long",
        year: "numeric",
      }
    );
  }


  /*
  ==========================================================
  AJOUTER DES JOURS À UNE DATE
  ==========================================================
  */

  function addDays(
    dateString: string,
    days: number
  ): Date {

    const date =
      new Date(dateString);

    date.setDate(
      date.getDate() + days
    );

    return date;
  }


  /*
  ==========================================================
  FORMATER UN MONTANT
  ==========================================================
  */

  function formatAmount(
    value: unknown
  ): string | undefined {

    if (
      value === undefined ||
      value === null ||
      value === ""
    ) {
      return undefined;
    }

    if (
      typeof value === "number"
    ) {

      return `${value} USD`;
    }

    const text =
      String(value).trim();

    if (!text) {
      return undefined;
    }

    if (
      text.includes("$") ||
      /usd/i.test(text) ||
      /cdf/i.test(text)
    ) {

      return text;
    }

    return `${text} USD`;
  }


  /*
  ==========================================================
  EXTRAIRE UN MONTANT DE LA NOTIFICATION
  ==========================================================
  */

  function extractAmountFromText(
    text: string
  ): string | undefined {

    const match =
      text.match(
        /(?:\$|USD|usd)\s*([0-9]+(?:[.,][0-9]+)?)/i
      );

    if (match?.[1]) {

      return `${match[1].replace(
        ",",
        "."
      )} USD`;
    }

    const reverseMatch =
      text.match(
        /([0-9]+(?:[.,][0-9]+)?)\s*(?:USD|usd|\$)/i
      );

    if (reverseMatch?.[1]) {

      return `${reverseMatch[1].replace(
        ",",
        "."
      )} USD`;
    }

    return undefined;
  }


  /*
  ==========================================================
  CHARGER LES INFORMATIONS DE L'ABONNEMENT
  ==========================================================
  */

  async function loadSubscriptionInfo(
    userId: string
  ): Promise<SubscriptionInfo> {

    try {

      /*
      --------------------------------------------------------
      RÉCUPÉRER LA BOUTIQUE
      --------------------------------------------------------
      */

      const {
        data: store,
        error: storeError,
      } = await supabase
        .from("stores")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", {
          ascending: true,
        })
        .limit(1)
        .maybeSingle();

      if (storeError || !store) {

        console.log(
          "AUCUNE BOUTIQUE POUR L'ABONNEMENT :",
          storeError
        );

        return {};
      }


      /*
      --------------------------------------------------------
      RÉCUPÉRER LES ABONNEMENTS
      --------------------------------------------------------
      */

      const {
        data: subscriptions,
        error: subscriptionError,
      } = await supabase
        .from("subscriptions")
        .select("*")
        .eq("store_id", store.id)
        .order("created_at", {
          ascending: false,
        })
        .limit(10);

      if (
        subscriptionError ||
        !subscriptions ||
        subscriptions.length === 0
      ) {

        console.log(
          "AUCUN ABONNEMENT TROUVÉ :",
          subscriptionError
        );

        return {};
      }


      /*
      --------------------------------------------------------
      CHERCHER L'ABONNEMENT LE PLUS PERTINENT
      --------------------------------------------------------
      */

      const now =
        new Date().getTime();

      const subscriptionRows =
        subscriptions as Record<string, unknown>[];


      const futureSubscription =
        subscriptionRows.find(
          (subscription) => {

            const expiry =
              getFirstValue(
                subscription,
                [
                  "expires_at",
                  "expiry_date",
                  "expiration_date",
                  "end_date",
                  "date_fin",
                  "date_expiration",
                  "valid_until",
                ]
              );

            if (!expiry) {
              return false;
            }

            const timestamp =
              new Date(
                String(expiry)
              ).getTime();

            return (
              !Number.isNaN(timestamp) &&
              timestamp >= now
            );
          }
        );


      const subscription =
        futureSubscription ||
        subscriptionRows[0];


      /*
      --------------------------------------------------------
      DATE D'EXPIRATION
      --------------------------------------------------------
      */

      const expiryValue =
        getFirstValue(
          subscription,
          [
            "expires_at",
            "expiry_date",
            "expiration_date",
            "end_date",
            "date_fin",
            "date_expiration",
            "valid_until",
          ]
        );


      /*
      --------------------------------------------------------
      MONTANT
      --------------------------------------------------------
      */

      const amountValue =
        getFirstValue(
          subscription,
          [
            "amount",
            "amount_usd",
            "price",
            "price_usd",
            "montant",
            "montant_usd",
            "prix",
            "prix_usd",
          ]
        );


      return {
        expiryDate:
          expiryValue
            ? String(expiryValue)
            : undefined,

        amount:
          formatAmount(
            amountValue
          ),
      };

    } catch (error) {

      console.log(
        "ERREUR INFORMATIONS ABONNEMENT :",
        error
      );

      return {};
    }
  }


  /*
  ==========================================================
  IDENTIFIER UN RAPPEL D'EXPIRATION
  ==========================================================
  */

  function getSubscriptionReminderDay(
    notification: Notification
  ): 5 | 3 | 1 | null {

    const text =
      `${notification.type} ${notification.title} ${notification.message}`
        .toLowerCase();

    const isSubscriptionType =
      text.includes("subscription") ||
      text.includes("abonnement") ||
      text.includes("expiration") ||
      text.includes("expire") ||
      text.includes("renouvel");

    if (!isSubscriptionType) {
      return null;
    }


    /*
    --------------------------------------------------------
    J-5
    --------------------------------------------------------
    */

    if (
      /j\s*-\s*5/.test(text) ||
      /5\s*jours/.test(text)
    ) {
      return 5;
    }


    /*
    --------------------------------------------------------
    J-3
    --------------------------------------------------------
    */

    if (
      /j\s*-\s*3/.test(text) ||
      /3\s*jours/.test(text)
    ) {
      return 3;
    }


    /*
    --------------------------------------------------------
    J-1
    --------------------------------------------------------
    */

    if (
      /j\s*-\s*1/.test(text) ||
      /1\s*jour/.test(text) ||
      text.includes("demain") ||
      text.includes("dernier rappel")
    ) {
      return 1;
    }

    return null;
  }


  /*
  ==========================================================
  VÉRIFIER SI C'EST UN RAPPEL D'EXPIRATION
  ==========================================================
  */

  function isSubscriptionReminder(
    notification: Notification
  ): boolean {

    return (
      getSubscriptionReminderDay(
        notification
      ) !== null
    );
  }


  /*
  ==========================================================
  CONSTRUIRE LE MESSAGE PROFESSIONNEL
  ==========================================================
  */

  function getSubscriptionReminderMessage(
    notification: Notification
  ): string {

    const day =
      getSubscriptionReminderDay(
        notification
      );

    if (!day) {
      return notification.message;
    }


    /*
    --------------------------------------------------------
    DATE D'EXPIRATION
    --------------------------------------------------------
    */

    let expiryDate =
      subscriptionInfo.expiryDate;


    /*
    Si la date n'est pas disponible dans Supabase,
    on l'estime à partir de la date de création
    du rappel + nombre de jours restant.
    --------------------------------------------------------
    */

    if (!expiryDate) {

      const calculated =
        addDays(
          notification.created_at,
          day
        );

      expiryDate =
        calculated.toISOString();
    }


    const formattedExpiry =
      formatDate(
        expiryDate
      );


    /*
    --------------------------------------------------------
    MONTANT
    --------------------------------------------------------
    */

    let amount =
      subscriptionInfo.amount;


    if (!amount) {

      amount =
        extractAmountFromText(
          `${notification.title} ${notification.message}`
        );
    }


    /*
    Le montant actuel par défaut du système
    --------------------------------------------------------
    */

    if (!amount) {
      amount = "5 USD";
    }


    /*
    --------------------------------------------------------
    J-5
    --------------------------------------------------------
    */

    if (day === 5) {

      return (
        `Votre abonnement expire dans 5 jours, ` +
        `le ${formattedExpiry}. ` +
        `Vous pouvez payer par Airtel Money, ` +
        `Orange Money ou M-Pesa. ` +
        `Nous vous recommandons de renouveler votre abonnement ` +
        `avant cette date afin d'éviter toute interruption ` +
        `de service et de conserver votre boutique et vos produits visibles.`
      );
    }


    /*
    --------------------------------------------------------
    J-3
    --------------------------------------------------------
    */

    if (day === 3) {

      return (
        `Votre abonnement expire dans 3 jours, ` +
        `le ${formattedExpiry}. ` +
        `Le paiement est disponible par Airtel Money, ` +
        `Orange Money ou M-Pesa. ` +
        `Pensez à renouveler votre abonnement avant la date ` +
        `d'expiration pour maintenir votre boutique active. ` +
        `Après expiration, votre boutique pourra être suspendue.`
      );
    }


    /*
    --------------------------------------------------------
    J-1
    --------------------------------------------------------
    */

    return (
      `Dernier rappel : votre abonnement expire demain, ` +
      `le ${formattedExpiry}. ` +
      `Vous pouvez payer par Airtel Money, ` +
      `Orange Money ou M-Pesa. ` +
      `Après expiration, votre boutique et vos produits ` +
      `ne seront plus visibles et certaines actions ` +
      `de votre espace commerçant seront bloquées ` +
      `jusqu'à la validation du renouvellement.`
    );
  }


  /*
  ==========================================================
  CHARGER LES NOTIFICATIONS
  ==========================================================
  */

  async function loadNotifications() {

    try {

      /*
      --------------------------------------------------------
      SESSION
      --------------------------------------------------------
      */

      const {
        data: {
          session,
        },
      } = await supabase.auth.getSession();

      console.log(
        "SESSION NOTIFICATIONS :",
        session?.user?.id || "VISITEUR"
      );


      /*
      ======================================================
      VISITEUR
      ======================================================
      */

      if (!session) {

        setNotifications([]);

        return;
      }


      const userId =
        session.user.id;


      /*
      ------------------------------------------------------
      SUPER ADMIN
      ------------------------------------------------------
      */

      const isSuperAdmin =
        await checkIsSuperAdmin(
          userId
        );


      /*
      ======================================================
      DATE DE DÉBUT
      ======================================================
      */

      let notificationStartDate: string;

      if (isSuperAdmin) {

        notificationStartDate =
          "1970-01-01T00:00:00.000Z";

      } else {

        notificationStartDate =
          await getNotificationStartDate(
            userId,
            session.user.created_at
          );
      }


      /*
      ======================================================
      ABONNEMENT
      ======================================================
      */

      const currentSubscriptionInfo =
        await loadSubscriptionInfo(
          userId
        );

      setSubscriptionInfo(
        currentSubscriptionInfo
      );


      /*
      ======================================================
      DERNIÈRE VISITE
      ======================================================
      */

      const lastVisit =
        await getLastNotificationVisit();


      /*
      ======================================================
      RÉCUPÉRER LES NOTIFICATIONS
      ======================================================
      */

      const {
        data,
        error,
      } = await supabase
        .from("notifications")
        .select("*")
        .or(
          `user_id.eq.${userId},user_id.is.null`
        )
        .gte(
          "created_at",
          notificationStartDate
        )
        .order(
          "created_at",
          {
            ascending: false,
          }
        );


      if (error) {

        console.log(
          "ERREUR NOTIFICATIONS :",
          error
        );

        Alert.alert(
          "Erreur",
          "Impossible de charger les notifications."
        );

        return;
      }


      /*
      ======================================================
      NOTIFICATIONS GLOBALES
      ======================================================
      */

      const globalNotifications =
        (data || []).filter(
          (
            notification: DatabaseNotification
          ) =>
            notification.user_id === null
        );


      const globalIds =
        globalNotifications.map(
          (
            notification: DatabaseNotification
          ) =>
            notification.id
        );


      let readGlobalIds: string[] = [];


      /*
      ======================================================
      LECTURES GLOBALES
      ======================================================
      */

      if (globalIds.length > 0) {

        const {
          data: reads,
          error: readsError,
        } = await supabase
          .from("notification_reads")
          .select(
            "notification_id"
          )
          .eq(
            "user_id",
            userId
          )
          .in(
            "notification_id",
            globalIds
          );


        if (readsError) {

          console.log(
            "ERREUR LECTURES GLOBALES :",
            readsError
          );

        } else {

          readGlobalIds =
            (reads || []).map(
              (
                read: {
                  notification_id: string;
                }
              ) =>
                read.notification_id
            );
        }
      }


      /*
      ======================================================
      CONSTRUIRE LA LISTE
      ======================================================
      */

      const formattedNotifications =
        (data || []).map(
          (
            notification: DatabaseNotification
          ) => {

            let actualIsRead =
              notification.is_read;


            if (
              notification.user_id === null
            ) {

              actualIsRead =
                readGlobalIds.includes(
                  notification.id
                );
            }


            const createdAt =
              new Date(
                notification.created_at
              ).getTime();


            const isNew =
              createdAt > lastVisit;


            return {
              ...notification,

              is_read:
                actualIsRead,

              is_new:
                isNew,
            };
          }
        );


      /*
      ======================================================
      LIMITER À 15
      ======================================================
      */

      const limitedNotifications =
        limitNotifications(
          formattedNotifications
        );


      setNotifications(
        limitedNotifications
      );


      /*
      ------------------------------------------------------
      CALCUL DE is_new AVANT SAUVEGARDE
      ------------------------------------------------------
      */

      await saveCurrentNotificationVisit();

    } catch (error) {

      console.log(
        "ERREUR CHARGEMENT NOTIFICATIONS :",
        error
      );

      Alert.alert(
        "Erreur",
        "Une erreur est survenue."
      );

    } finally {

      setLoading(false);
      setRefreshing(false);
    }
  }


  /*
  ==========================================================
  ACTUALISER
  ==========================================================
  */

  async function refreshNotifications() {

    setRefreshing(true);

    await loadNotifications();
  }


  /*
  ==========================================================
  MON ABONNEMENT
  ==========================================================
  */

  function openMySubscription() {

    console.log(
      "OUVERTURE ÉCRAN MON ABONNEMENT"
    );

    router.push(
      "/merchant/subscription"
    );
  }


  /*
  ==========================================================
  MARQUER COMME LU
  ==========================================================
  */

  async function markAsRead(
    notification: Notification
  ) {

    if (
      notification.is_read
    ) {
      return;
    }


    try {

      const {
        data: {
          session,
        },
      } = await supabase.auth.getSession();


      /*
      --------------------------------------------------------
      VISITEUR
      --------------------------------------------------------
      */

      if (!session) {

        setNotifications(
          current =>
            current.map(
              item =>
                item.id === notification.id
                  ? {
                      ...item,
                      is_read: true,
                    }
                  : item
            )
        );

        return;
      }


      /*
      --------------------------------------------------------
      GLOBAL
      --------------------------------------------------------
      */

      if (
        notification.user_id === null
      ) {

        const {
          error,
        } = await supabase
          .from("notification_reads")
          .upsert(
            {
              notification_id:
                notification.id,

              user_id:
                session.user.id,
            },
            {
              onConflict:
                "notification_id,user_id",
            }
          );


        if (error) {

          console.log(
            "ERREUR LECTURE NOTIFICATION GLOBALE :",
            error
          );

          Alert.alert(
            "Erreur",
            "Impossible de marquer la notification comme lue."
          );

          return;
        }


        setNotifications(
          current =>
            current.map(
              item =>
                item.id === notification.id
                  ? {
                      ...item,
                      is_read: true,
                    }
                  : item
            )
        );

        return;
      }


      /*
      --------------------------------------------------------
      PERSONNELLE
      --------------------------------------------------------
      */

      const {
        error,
      } = await supabase
        .from("notifications")
        .update({
          is_read: true,
        })
        .eq(
          "id",
          notification.id
        )
        .eq(
          "user_id",
          session.user.id
        );


      if (error) {

        console.log(
          "ERREUR LECTURE NOTIFICATION PERSONNELLE :",
          error
        );

        Alert.alert(
          "Erreur",
          "Impossible de modifier la notification."
        );

        return;
      }


      setNotifications(
        current =>
          current.map(
            item =>
              item.id === notification.id
                ? {
                    ...item,
                    is_read: true,
                  }
                : item
          )
      );

    } catch (error) {

      console.log(
        "ERREUR MARQUAGE NOTIFICATION :",
        error
      );
    }
  }


  /*
  ==========================================================
  TOUT MARQUER COMME LU
  ==========================================================
  */

  async function markAllAsRead() {

    try {

      const {
        data: {
          session,
        },
      } = await supabase.auth.getSession();


      if (!session) {

        setNotifications(
          current =>
            current.map(
              notification => ({
                ...notification,
                is_read: true,
              })
            )
        );

        return;
      }


      const userId =
        session.user.id;


      const isSuperAdmin =
        await checkIsSuperAdmin(
          userId
        );


      /*
      ======================================================
      1. PERSONNELLES
      ======================================================
      */

      const {
        error: personalError,
      } = await supabase
        .from("notifications")
        .update({
          is_read: true,
        })
        .eq(
          "user_id",
          userId
        )
        .eq(
          "is_read",
          false
        );


      if (personalError) {

        console.log(
          "ERREUR NOTIFICATIONS PERSONNELLES :",
          personalError
        );

        Alert.alert(
          "Erreur",
          "Impossible de marquer les notifications comme lues."
        );

        return;
      }


      /*
      ======================================================
      2. DATE DE DÉBUT
      ======================================================
      */

      let notificationStartDate: string;

      if (isSuperAdmin) {

        notificationStartDate =
          "1970-01-01T00:00:00.000Z";

      } else {

        notificationStartDate =
          await getNotificationStartDate(
            userId,
            session.user.created_at
          );
      }


      /*
      ======================================================
      3. GLOBALES
      ======================================================
      */

      const {
        data: globalNotifications,
        error: globalError,
      } = await supabase
        .from("notifications")
        .select("id")
        .is(
          "user_id",
          null
        )
        .gte(
          "created_at",
          notificationStartDate
        );


      if (globalError) {

        console.log(
          "ERREUR NOTIFICATIONS GLOBALES :",
          globalError
        );

        Alert.alert(
          "Erreur",
          "Impossible de récupérer les notifications globales."
        );

        return;
      }


      /*
      ======================================================
      4. ENREGISTRER LES LECTURES
      ======================================================
      */

      if (
        globalNotifications &&
        globalNotifications.length > 0
      ) {

        const readRows =
          globalNotifications.map(
            (
              notification: {
                id: string;
              }
            ) => ({
              notification_id:
                notification.id,

              user_id:
                userId,
            })
          );


        const {
          error: readsError,
        } = await supabase
          .from("notification_reads")
          .upsert(
            readRows,
            {
              onConflict:
                "notification_id,user_id",
            }
          );


        if (readsError) {

          console.log(
            "ERREUR ENREGISTREMENT LECTURES GLOBALES :",
            readsError
          );

          Alert.alert(
            "Erreur",
            "Impossible de marquer les notifications globales comme lues."
          );

          return;
        }
      }


      /*
      ======================================================
      5. UI
      ======================================================
      */

      setNotifications(
        current =>
          current.map(
            notification => ({
              ...notification,
              is_read: true,
            })
          )
      );

    } catch (error) {

      console.log(
        "ERREUR TOUT MARQUER :",
        error
      );
    }
  }


  /*
  ==========================================================
  SUPPRIMER
  ==========================================================
  */

  function deleteNotification(
    notification: Notification
  ) {

    Alert.alert(
      "Supprimer",
      "Voulez-vous supprimer cette notification ?",
      [
        {
          text: "Annuler",
          style: "cancel",
        },

        {
          text: "Supprimer",
          style: "destructive",

          onPress: async () => {

            try {

              const {
                data: {
                  session,
                },
              } =
                await supabase.auth.getSession();


              if (!session) {
                return;
              }


              /*
              ------------------------------------------------
              GLOBAL
              ------------------------------------------------
              */

              if (
                notification.user_id === null
              ) {

                Alert.alert(
                  "Notification globale",
                  "Cette notification a été envoyée à tous les utilisateurs."
                );

                return;
              }


              /*
              ------------------------------------------------
              PERSONNELLE
              ------------------------------------------------
              */

              const {
                error,
              } = await supabase
                .from("notifications")
                .delete()
                .eq(
                  "id",
                  notification.id
                )
                .eq(
                  "user_id",
                  session.user.id
                );


              if (error) {

                console.log(
                  "ERREUR SUPPRESSION :",
                  error
                );

                Alert.alert(
                  "Erreur",
                  "Impossible de supprimer la notification."
                );

                return;
              }


              setNotifications(
                current =>
                  current.filter(
                    item =>
                      item.id !== notification.id
                  )
              );

            } catch (error) {

              console.log(
                "ERREUR SUPPRESSION NOTIFICATION :",
                error
              );
            }
          },
        },
      ]
    );
  }


  /*
  ==========================================================
  ICÔNE
  ==========================================================
  */

  function getIcon(
    type: string
  ) {

    if (
      type === "new_payment" ||
      type === "payment"
    ) {

      return (
        <CreditCard
          size={23}
          color="#208AEF"
        />
      );
    }


    if (
      type === "new_store"
    ) {

      return (
        <Store
          size={23}
          color="#22C55E"
        />
      );
    }


    if (
      type === "subscription" ||
      type === "subscription_expiring" ||
      type === "subscription_expiration" ||
      type === "subscription_warning"
    ) {

      return (
        <Bell
          size={23}
          color="#22C55E"
        />
      );
    }


    if (
      type === "warning"
    ) {

      return (
        <AlertCircle
          size={23}
          color="#F59E0B"
        />
      );
    }


    return (
      <Info
        size={23}
        color="#64748B"
      />
    );
  }


  /*
  ==========================================================
  CARTE NOTIFICATION
  ==========================================================
  */

  function renderNotification({
    item,
  }: {
    item: Notification;
  }) {

    const isGlobal =
      item.user_id === null;

    const reminder =
      isSubscriptionReminder(
        item
      );

    const reminderDay =
      getSubscriptionReminderDay(
        item
      );

    const displayMessage =
      reminder
        ? getSubscriptionReminderMessage(
            item
          )
        : item.message;


    return (
      <View
        style={[
          styles.notificationCard,

          item.is_new &&
            styles.newNotificationCard,

          reminder &&
            styles.subscriptionNotificationCard,
        ]}
      >

        {/* ZONE CLIQUABLE PRINCIPALE */}

        <TouchableOpacity
          style={
            styles.mainNotificationPress
          }
          onPress={() =>
            markAsRead(item)
          }
          activeOpacity={0.8}
        >

          {/* ICÔNE */}

          <View
            style={[
              styles.iconContainer,

              item.is_new &&
                styles.newIconContainer,

              reminder &&
                styles.subscriptionIconContainer,
            ]}
          >
            {reminder ? (
              <CalendarDays
                size={23}
                color="#22C55E"
              />
            ) : (
              getIcon(
                item.type
              )
            )}
          </View>


          {/* CONTENU */}

          <View
            style={styles.content}
          >

            <View
              style={styles.titleRow}
            >

              <Text
                style={[
                  styles.notificationTitle,

                  item.is_new &&
                    styles.newTitle,

                  reminder &&
                    styles.subscriptionTitle,
                ]}
              >
                {reminder && reminderDay === 1
                  ? "Dernier rappel : expiration de votre abonnement"
                  : reminder && reminderDay === 3
                  ? "Votre abonnement expire dans 3 jours"
                  : reminder && reminderDay === 5
                  ? "Votre abonnement expire dans 5 jours"
                  : item.title}
              </Text>


              {item.is_new && (
                <View
                  style={
                    styles.newDot
                  }
                />
              )}

            </View>


            {/* BADGE NOUVEAU */}

            {item.is_new && (

              <View
                style={
                  styles.newBadge
                }
              >

                <View
                  style={
                    styles.newBadgeDot
                  }
                />

                <Text
                  style={
                    styles.newBadgeText
                  }
                >
                  Nouveau
                </Text>

              </View>
            )}


            {/* BADGE GLOBAL */}

            {isGlobal && (

              <View
                style={
                  styles.globalBadge
                }
              >

                <Bell
                  size={12}
                  color="#208AEF"
                />

                <Text
                  style={
                    styles.globalBadgeText
                  }
                >
                  Pour tous les utilisateurs
                </Text>

              </View>
            )}


            {/* RAPPEL D'EXPIRATION */}

            {reminder && (

              <View
                style={
                  styles.expirationBadge
                }
              >

                <CalendarDays
                  size={13}
                  color="#16A34A"
                />

                <Text
                  style={
                    styles.expirationBadgeText
                  }
                >
                  {reminderDay === 5
                    ? "J-5"
                    : reminderDay === 3
                    ? "J-3"
                    : "J-1"}
                </Text>

              </View>
            )}


            {/* MESSAGE */}

            <Text
              style={[
                styles.message,

                reminder &&
                  styles.subscriptionMessage,
              ]}
            >
              {displayMessage}
            </Text>


            {/* DATE DE CRÉATION */}

            <Text
              style={
                styles.date
              }
            >
              Notification reçue le{" "}
              {formatDate(
                item.created_at
              )}
            </Text>

          </View>

        </TouchableOpacity>


        {/* ACTIONS */}

        <View
          style={
            styles.actionsContainer
          }
        >

          {/* BOUTON MON ABONNEMENT */}

          {reminder && (

            <TouchableOpacity
              style={
                styles.subscriptionButton
              }
              onPress={
                openMySubscription
              }
              activeOpacity={0.8}
            >

              <CreditCard
                size={18}
                color="#FFFFFF"
              />

              <Text
                style={
                  styles.subscriptionButtonText
                }
              >
                Mon abonnement
              </Text>

              <ChevronRight
                size={19}
                color="#FFFFFF"
              />

            </TouchableOpacity>
          )}


          {/* SUPPRESSION */}

          {!isGlobal && (

            <TouchableOpacity
              style={
                styles.deleteButton
              }
              onPress={() =>
                deleteNotification(
                  item
                )
              }
              activeOpacity={0.7}
            >

              <Trash2
                size={19}
                color="#94A3B8"
              />

            </TouchableOpacity>
          )}

        </View>

      </View>
    );
  }


  /*
  ==========================================================
  COMPTEURS
  ==========================================================
  */

  const unreadCount =
    notifications.filter(
      item =>
        !item.is_read
    ).length;


  const newCount =
    notifications.filter(
      item =>
        item.is_new
    ).length;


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
          Chargement des notifications...
        </Text>

      </View>
    );
  }


  /*
  ==========================================================
  ÉCRAN
  ==========================================================
  */

  return (
    <View
      style={
        styles.container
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
        >

          <Text
            style={
              styles.backText
            }
          >
            ‹
          </Text>

        </TouchableOpacity>


        <View
          style={
            styles.headerTitleContainer
          }
        >

          <Text
            style={
              styles.title
            }
          >
            Notifications
          </Text>


          <Text
            style={
              styles.subtitle
            }
          >

            {unreadCount > 0
              ? `${unreadCount} notification${
                  unreadCount > 1
                    ? "s"
                    : ""
                } non lue${
                  unreadCount > 1
                    ? "s"
                    : ""
                }`
              : newCount > 0
              ? `${newCount} nouvelle${
                  newCount > 1
                    ? "s"
                    : ""
                } notification${
                  newCount > 1
                    ? "s"
                    : ""
                }`
              : "Toutes vos notifications"}

          </Text>

        </View>


        <View
          style={
            styles.headerIcon
          }
        >

          <Bell
            size={24}
            color="#22C55E"
          />


          {unreadCount > 0 && (

            <View
              style={
                styles.headerBadge
              }
            >

              <Text
                style={
                  styles.headerBadgeText
                }
              >
                {unreadCount > 99
                  ? "99+"
                  : unreadCount}
              </Text>

            </View>

          )}

        </View>

      </View>


      {/* ACTION */}

      {unreadCount > 0 && (

        <TouchableOpacity
          style={
            styles.markAllButton
          }
          onPress={
            markAllAsRead
          }
        >

          <CheckCheck
            size={18}
            color="#22C55E"
          />

          <Text
            style={
              styles.markAllText
            }
          >
            Tout marquer comme lu
          </Text>

        </TouchableOpacity>
      )}


      {/* LISTE */}

      <FlatList
        data={
          notifications
        }

        keyExtractor={
          item => item.id
        }

        renderItem={
          renderNotification
        }

        showsVerticalScrollIndicator={
          false
        }

        refreshControl={

          <RefreshControl
            refreshing={
              refreshing
            }
            onRefresh={
              refreshNotifications
            }
            colors={[
              "#22C55E",
            ]}
            tintColor="#22C55E"
          />
        }

        contentContainerStyle={
          notifications.length === 0
            ? styles.emptyContainer
            : styles.list
        }

        ListEmptyComponent={

          <View
            style={
              styles.empty
            }
          >

            <View
              style={
                styles.emptyIcon
              }
            >

              <Bell
                size={45}
                color="#CBD5E1"
              />

            </View>


            <Text
              style={
                styles.emptyTitle
              }
            >
              Aucune notification
            </Text>


            <Text
              style={
                styles.emptyText
              }
            >
              Vous n'avez pas encore reçu
              de notification.
            </Text>

          </View>
        }
      />

    </View>
  );
}


/*
============================================================
STYLES
============================================================
*/

const styles =
  StyleSheet.create({

    container: {
      flex: 1,
      backgroundColor:
        "#F8FAFC",
      paddingTop: 50,
      paddingHorizontal: 15,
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
      color: "#64748B",
      fontSize: 14,
    },

    header: {
      flexDirection:
        "row",
      alignItems:
        "center",
      marginBottom: 15,
    },

    backButton: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor:
        "#FFFFFF",
      justifyContent:
        "center",
      alignItems:
        "center",
      marginRight: 12,
    },

    backText: {
      fontSize: 34,
      color: "#0F172A",
      lineHeight: 36,
    },

    headerTitleContainer: {
      flex: 1,
    },

    title: {
      fontSize: 24,
      fontWeight: "800",
      color: "#0F172A",
    },

    subtitle: {
      marginTop: 3,
      fontSize: 13,
      color: "#64748B",
    },

    headerIcon: {
      width: 45,
      height: 45,
      borderRadius: 23,
      backgroundColor:
        "#DCFCE7",
      justifyContent:
        "center",
      alignItems:
        "center",
      position: "relative",
    },

    headerBadge: {
      position:
        "absolute",
      top: -5,
      right: -5,
      minWidth: 20,
      height: 20,
      paddingHorizontal: 5,
      borderRadius: 10,
      backgroundColor:
        "#EF4444",
      justifyContent:
        "center",
      alignItems:
        "center",
      borderWidth: 2,
      borderColor:
        "#F8FAFC",
    },

    headerBadgeText: {
      color: "#FFFFFF",
      fontSize: 10,
      fontWeight: "800",
    },

    markAllButton: {
      height: 48,
      backgroundColor:
        "#FFFFFF",
      borderRadius: 15,
      flexDirection:
        "row",
      alignItems:
        "center",
      justifyContent:
        "center",
      marginBottom: 12,
      borderWidth: 1,
      borderColor:
        "#DCFCE7",
    },

    markAllText: {
      marginLeft: 8,
      color: "#22C55E",
      fontWeight: "700",
      fontSize: 14,
    },

    list: {
      paddingBottom: 30,
    },

    notificationCard: {
      backgroundColor:
        "#FFFFFF",
      borderRadius: 18,
      padding: 15,
      marginBottom: 12,
      borderWidth: 1,
      borderColor:
        "#E2E8F0",
    },

    newNotificationCard: {
      backgroundColor:
        "#F0FDF4",
      borderColor:
        "#86EFAC",
    },

    subscriptionNotificationCard: {
      borderColor:
        "#BBF7D0",
    },

    mainNotificationPress: {
      flexDirection:
        "row",
      alignItems:
        "flex-start",
    },

    iconContainer: {
      width: 46,
      height: 46,
      borderRadius: 23,
      backgroundColor:
        "#F1F5F9",
      justifyContent:
        "center",
      alignItems:
        "center",
    },

    newIconContainer: {
      backgroundColor:
        "#DCFCE7",
    },

    subscriptionIconContainer: {
      backgroundColor:
        "#DCFCE7",
    },

    content: {
      flex: 1,
      marginLeft: 12,
      paddingRight: 5,
    },

    titleRow: {
      flexDirection:
        "row",
      alignItems:
        "center",
    },

    notificationTitle: {
      flex: 1,
      fontSize: 16,
      fontWeight: "700",
      color: "#334155",
      lineHeight: 22,
    },

    newTitle: {
      color: "#0F172A",
      fontWeight: "800",
    },

    subscriptionTitle: {
      color: "#166534",
      fontWeight: "800",
    },

    newDot: {
      width: 9,
      height: 9,
      borderRadius: 5,
      backgroundColor:
        "#22C55E",
      marginLeft: 7,
    },

    newBadge: {
      alignSelf:
        "flex-start",
      flexDirection:
        "row",
      alignItems:
        "center",
      backgroundColor:
        "#DCFCE7",
      borderRadius: 8,
      paddingHorizontal: 8,
      paddingVertical: 4,
      marginTop: 7,
    },

    newBadgeDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor:
        "#22C55E",
    },

    newBadgeText: {
      marginLeft: 5,
      color: "#16A34A",
      fontSize: 11,
      fontWeight: "800",
    },

    globalBadge: {
      alignSelf:
        "flex-start",
      flexDirection:
        "row",
      alignItems:
        "center",
      backgroundColor:
        "#EFF6FF",
      borderRadius: 8,
      paddingHorizontal: 8,
      paddingVertical: 4,
      marginTop: 7,
    },

    globalBadgeText: {
      marginLeft: 4,
      color: "#208AEF",
      fontSize: 11,
      fontWeight: "700",
    },

    expirationBadge: {
      alignSelf:
        "flex-start",
      flexDirection:
        "row",
      alignItems:
        "center",
      backgroundColor:
        "#DCFCE7",
      borderRadius: 8,
      paddingHorizontal: 9,
      paddingVertical: 5,
      marginTop: 8,
    },

    expirationBadgeText: {
      marginLeft: 5,
      color: "#16A34A",
      fontSize: 11,
      fontWeight: "800",
    },

    message: {
      marginTop: 8,
      fontSize: 14,
      lineHeight: 21,
      color: "#64748B",
    },

    subscriptionMessage: {
      color: "#475569",
      lineHeight: 22,
    },

    date: {
      marginTop: 8,
      fontSize: 12,
      color: "#94A3B8",
    },

    actionsContainer: {
      marginTop: 13,
      flexDirection:
        "row",
      alignItems:
        "center",
      justifyContent:
        "flex-end",
    },

    subscriptionButton: {
      minHeight: 45,
      flex: 1,
      backgroundColor:
        "#22C55E",
      borderRadius: 13,
      flexDirection:
        "row",
      alignItems:
        "center",
      justifyContent:
        "center",
      paddingHorizontal: 12,
    },

    subscriptionButtonText: {
      color: "#FFFFFF",
      fontSize: 14,
      fontWeight: "800",
      marginLeft: 7,
      marginRight: 5,
    },

    deleteButton: {
      width: 42,
      height: 42,
      justifyContent:
        "center",
      alignItems:
        "center",
      marginLeft: 6,
    },

    emptyContainer: {
      flexGrow: 1,
      justifyContent:
        "center",
    },

    empty: {
      alignItems:
        "center",
      paddingHorizontal: 30,
    },

    emptyIcon: {
      width: 90,
      height: 90,
      borderRadius: 45,
      backgroundColor:
        "#F1F5F9",
      justifyContent:
        "center",
      alignItems:
        "center",
      marginBottom: 18,
    },

    emptyTitle: {
      fontSize: 20,
      fontWeight: "800",
      color: "#334155",
    },

    emptyText: {
      marginTop: 8,
      textAlign:
        "center",
      fontSize: 14,
      color: "#94A3B8",
      lineHeight: 20,
    },

  });