
import React, {
  useEffect,
} from "react";

import { Stack } from "expo-router";

import {
  ThemeProvider,
  useTheme,
} from "../lib/settings/ThemeContext";

import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider as NavigationThemeProvider,
} from "@react-navigation/native";

import {
  registerForPushNotificationsAsync,
} from "../services/notifications";

// =======================================================
// LAYOUT DE NAVIGATION
// =======================================================

function NavigationLayout() {
  const { darkMode } = useTheme();

  return (
    <NavigationThemeProvider
      value={
        darkMode
          ? DarkTheme
          : DefaultTheme
      }
    >
      <Stack
        screenOptions={{
          headerShown: false,
        }}
      />
    </NavigationThemeProvider>
  );
}

// =======================================================
// LAYOUT PRINCIPAL
// =======================================================

export default function RootLayout() {
  // =====================================================
  // ENREGISTRER LE TOKEN PUSH AU DÉMARRAGE
  // =====================================================

  useEffect(() => {
    let mounted = true;

    const registerPushToken = async () => {
      try {
        console.log(
          "========================================"
        );

        console.log(
          "🔔 MARKETSEV - INITIALISATION NOTIFICATIONS"
        );

        console.log(
          "========================================"
        );

        if (!mounted) {
          return;
        }

        const token =
          await registerForPushNotificationsAsync();

        if (token) {
          console.log(
            "========================================"
          );

          console.log(
            "📱 MARKETSEV - PUSH TOKEN ACTIF"
          );

          console.log(
            token
          );

          console.log(
            "========================================"
          );
        } else {
          console.log(
            "⚠️ Aucun token push enregistré."
          );
        }

      } catch (error) {
        console.log(
          "========================================"
        );

        console.log(
          "❌ ERREUR INITIALISATION NOTIFICATIONS"
        );

        console.log(
          error
        );

        console.log(
          "========================================"
        );
      }
    };

    registerPushToken();

    return () => {
      mounted = false;
    };
  }, []);

  // =====================================================
  // AFFICHAGE DE L'APPLICATION
  // =====================================================

  return (
    <ThemeProvider>
      <NavigationLayout />
    </ThemeProvider>
  );
}

