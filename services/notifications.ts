import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";
import { Platform } from "react-native";

import { supabase } from "./supabase";

// =======================================================
// AFFICHAGE DES NOTIFICATIONS
// =======================================================

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// =======================================================
// ENREGISTREMENT DU TOKEN PUSH
// =======================================================

export async function registerForPushNotificationsAsync() {
  try {
    console.log("========================================");
    console.log("🔔 MARKETSEV - INITIALISATION NOTIFICATIONS");
    console.log("========================================");

    // =====================================================
    // 1. VRAI TÉLÉPHONE
    // =====================================================

    if (!Device.isDevice) {
      console.log(
        "❌ Notifications push : un vrai téléphone est nécessaire."
      );

      return null;
    }

    // =====================================================
    // 2. CANAL ANDROID
    // =====================================================

    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync(
        "default",
        {
          name: "MarketSev",

          importance:
            Notifications.AndroidImportance.MAX,

          vibrationPattern: [
            0,
            250,
            250,
            250,
          ],

          lightColor: "#22C55E",

          sound: "default",

          enableVibrate: true,

          showBadge: true,
        }
      );
    }

    // =====================================================
    // 3. VÉRIFIER LA PERMISSION
    // =====================================================

    const {
      status: existingStatus,
    } =
      await Notifications.getPermissionsAsync();

    let finalStatus = existingStatus;

    // =====================================================
    // 4. DEMANDER LA PERMISSION
    // =====================================================

    if (existingStatus !== "granted") {
      const {
        status,
      } =
        await Notifications.requestPermissionsAsync();

      finalStatus = status;
    }

    // =====================================================
    // 5. PERMISSION REFUSÉE
    // =====================================================

    if (finalStatus !== "granted") {
      console.log(
        "❌ Notifications push : permission refusée."
      );

      return null;
    }

    console.log(
      "✅ Permission notifications accordée."
    );

    // =====================================================
    // 6. RÉCUPÉRER LE PROJECT ID EAS
    // =====================================================

    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId;

    if (!projectId) {
      console.log(
        "❌ Project ID EAS introuvable."
      );

      return null;
    }

    console.log(
      "EAS Project ID :",
      projectId
    );

    // =====================================================
    // 7. RÉCUPÉRER LE TOKEN EXPO
    // =====================================================

    const tokenResponse =
      await Notifications.getExpoPushTokenAsync({
        projectId,
      });

    const expoPushToken =
      tokenResponse.data;

    if (!expoPushToken) {
      console.log(
        "❌ Token Expo introuvable."
      );

      return null;
    }

    console.log(
      "========================================"
    );

    console.log(
      "📱 EXPO PUSH TOKEN"
    );

    console.log(
      expoPushToken
    );

    console.log(
      "========================================"
    );

    // =====================================================
    // 8. RÉCUPÉRER LA SESSION
    // =====================================================

    const {
      data: sessionData,
      error: sessionError,
    } =
      await supabase.auth.getSession();

    if (sessionError) {
      console.log(
        "❌ Erreur récupération session :",
        sessionError
      );

      return expoPushToken;
    }

    const user =
      sessionData.session?.user;

    // =====================================================
    // 9. AUCUN UTILISATEUR CONNECTÉ
    // =====================================================

    if (!user) {
      console.log(
        "⚠️ Aucun utilisateur connecté."
      );

      console.log(
        "Token obtenu mais non enregistré."
      );

      console.log(
        "Il sera enregistré lorsque l'utilisateur sera connecté."
      );

      return expoPushToken;
    }

    console.log(
      "👤 Utilisateur :",
      user.id
    );

    // =====================================================
    // 10. ENREGISTRER LE TOKEN VIA LA FONCTION SQL
    // =====================================================

    console.log(
      "🔐 Enregistrement sécurisé du token..."
    );

    const {
      data: registerData,
      error: registerError,
    } =
      await supabase.rpc(
        "register_push_token",
        {
          p_expo_push_token:
            expoPushToken,

          p_platform:
            Platform.OS,
        }
      );

    // =====================================================
    // 11. ERREUR
    // =====================================================

    if (registerError) {
      console.log(
        "========================================"
      );

      console.log(
        "❌ ERREUR ENREGISTREMENT TOKEN"
      );

      console.log(
        registerError
      );

      console.log(
        "========================================"
      );

      return expoPushToken;
    }

    // =====================================================
    // 12. SUCCÈS
    // =====================================================

    console.log(
      "========================================"
    );

    console.log(
      "✅ TOKEN ENREGISTRÉ DANS SUPABASE"
    );

    console.log(
      "Utilisateur :",
      user.id
    );

    console.log(
      "Plateforme :",
      Platform.OS
    );

    console.log(
      "Token :",
      expoPushToken
    );

    console.log(
      "Résultat SQL :",
      registerData
    );

    console.log(
      "========================================"
    );

    return expoPushToken;

  } catch (error) {

    console.log(
      "========================================"
    );

    console.log(
      "❌ ERREUR NOTIFICATIONS PUSH"
    );

    console.log(
      error
    );

    console.log(
      "========================================"
    );

    return null;
  }
}