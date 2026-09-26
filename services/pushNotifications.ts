import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";
import { Platform } from "react-native";

import { supabase } from "./supabase";

const DEVICE_ID_KEY = "marketsev_device_id";

/*
============================================================
NOTIFICATIONS AU PREMIER PLAN
============================================================
*/

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

/*
============================================================
ID UNIQUE DE L'APPAREIL
============================================================
*/

async function getDeviceId(): Promise<string> {
  try {
    let deviceId =
      await AsyncStorage.getItem(
        DEVICE_ID_KEY
      );

    if (!deviceId) {
      deviceId =
        `marketsev-${crypto.randomUUID()}`;

      await AsyncStorage.setItem(
        DEVICE_ID_KEY,
        deviceId
      );
    }

    return deviceId;
  } catch (error) {
    console.log(
      "ERREUR ID APPAREIL :",
      error
    );

    throw error;
  }
}

/*
============================================================
CHANNEL ANDROID
============================================================
*/

async function configureAndroidNotifications() {
  if (Platform.OS !== "android") {
    return;
  }

  await Notifications.setNotificationChannelAsync(
    "marketsev",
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
      sound: "default",
    }
  );
}

/*
============================================================
RÉCUPÉRER LE PROJECT ID EAS
============================================================
*/

function getProjectId(): string | null {
  const projectId =
    Constants?.expoConfig?.extra?.eas
      ?.projectId ??
    Constants?.easConfig?.projectId ??
    null;

  return projectId;
}

/*
============================================================
OBTENIR LE TOKEN PUSH
============================================================
*/

export async function getMarketSevPushToken(): Promise<
  string | null
> {
  try {
    if (!Device.isDevice) {
      console.log(
        "Notifications push : appareil physique requis."
      );

      return null;
    }

    await configureAndroidNotifications();

    const {
      status: existingStatus,
    } =
      await Notifications.getPermissionsAsync();

    let finalStatus =
      existingStatus;

    if (
      existingStatus !==
      Notifications.PermissionStatus.GRANTED
    ) {
      const {
        status,
      } =
        await Notifications.requestPermissionsAsync();

      finalStatus = status;
    }

    if (
      finalStatus !==
      Notifications.PermissionStatus.GRANTED
    ) {
      console.log(
        "Permission notifications refusée."
      );

      return null;
    }

    const projectId =
      getProjectId();

    if (!projectId) {
      console.log(
        "ERREUR : projectId EAS introuvable."
      );

      return null;
    }

    const token =
      await Notifications.getExpoPushTokenAsync(
        {
          projectId,
        }
      );

    console.log(
      "MARKETSEV PUSH TOKEN :",
      token.data
    );

    return token.data;
  } catch (error) {
    console.log(
      "ERREUR TOKEN PUSH :",
      error
    );

    return null;
  }
}

/*
============================================================
SUIVRE UNE BOUTIQUE
============================================================
*/

export async function followStore(
  storeId: number | string
): Promise<boolean> {
  try {
    const pushToken =
      await getMarketSevPushToken();

    if (!pushToken) {
      return false;
    }

    const deviceId =
      await getDeviceId();

    const {
      data,
      error,
    } =
      await supabase.functions.invoke(
        "manage-store-follow",
        {
          body: {
            action: "subscribe",
            storeId: Number(storeId),
            deviceId,
            expoPushToken:
              pushToken,
          },
        }
      );

    if (error) {
      console.log(
        "ERREUR ABONNEMENT BOUTIQUE :",
        error
      );

      return false;
    }

    if (!data?.success) {
      console.log(
        "ABONNEMENT REFUSÉ :",
        data
      );

      return false;
    }

    console.log(
      "? BOUTIQUE SUIVIE POUR NOTIFICATIONS :",
      storeId
    );

    return true;
  } catch (error) {
    console.log(
      "ERREUR FOLLOW STORE :",
      error
    );

    return false;
  }
}

/*
============================================================
NE PLUS SUIVRE UNE BOUTIQUE
============================================================
*/

export async function unfollowStore(
  storeId: number | string
): Promise<boolean> {
  try {
    const deviceId =
      await getDeviceId();

    const {
      data,
      error,
    } =
      await supabase.functions.invoke(
        "manage-store-follow",
        {
          body: {
            action: "unsubscribe",
            storeId: Number(storeId),
            deviceId,
          },
        }
      );

    if (error) {
      console.log(
        "ERREUR DÉSABONNEMENT BOUTIQUE :",
        error
      );

      return false;
    }

    if (!data?.success) {
      return false;
    }

    console.log(
      "? BOUTIQUE NON SUIVIE :",
      storeId
    );

    return true;
  } catch (error) {
    console.log(
      "ERREUR UNFOLLOW STORE :",
      error
    );

    return false;
  }
}

/*
============================================================
ÉCOUTER LES CHANGEMENTS DE TOKEN
============================================================
*/

export function subscribeToPushTokenChanges() {
  const subscription =
    Notifications.addPushTokenListener(
      async () => {
        try {
          console.log(
            "?? TOKEN PUSH MODIFIÉ"
          );
        } catch (error) {
          console.log(
            "ERREUR TOKEN MODIFIÉ :",
            error
          );
        }
      }
    );

  return subscription;
}