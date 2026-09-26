
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import AsyncStorage from "@react-native-async-storage/async-storage";

// =====================================================
// TYPES
// =====================================================

export type ThemeColors = {
  background: string;
  card: string;
  cardSecondary: string;

  text: string;
  textSecondary: string;
  textMuted: string;

  border: string;
  divider: string;

  primary: string;
  secondary: string;

  success: string;
  danger: string;
  warning: string;
  info: string;

  inputBackground: string;
  inputBorder: string;
  placeholder: string;

  iconBackground: string;

  white: string;
  black: string;

  overlay: string;
};

type ThemeContextType = {
  darkMode: boolean;
  colors: ThemeColors;
  toggleTheme: () => Promise<void>;
  setDarkMode: (value: boolean) => Promise<void>;
};

// =====================================================
// COULEURS MODE CLAIR
// =====================================================

const LightColors: ThemeColors = {
  background: "#F8FAFC",
  card: "#FFFFFF",
  cardSecondary: "#F1F5F9",

  text: "#111827",
  textSecondary: "#64748B",
  textMuted: "#94A3B8",

  border: "#E2E8F0",
  divider: "#E5E7EB",

  primary: "#22C55E",
  secondary: "#208AEF",

  success: "#16A34A",
  danger: "#EF4444",
  warning: "#F59E0B",
  info: "#208AEF",

  inputBackground: "#FFFFFF",
  inputBorder: "#CBD5E1",
  placeholder: "#94A3B8",

  iconBackground: "#F1F5F9",

  white: "#FFFFFF",
  black: "#000000",

  overlay: "rgba(0,0,0,0.45)",
};

// =====================================================
// COULEURS MODE SOMBRE
// =====================================================

const DarkColors: ThemeColors = {
  background: "#0F172A",
  card: "#1E293B",
  cardSecondary: "#273449",

  text: "#F8FAFC",
  textSecondary: "#CBD5E1",
  textMuted: "#94A3B8",

  border: "#334155",
  divider: "#334155",

  primary: "#22C55E",
  secondary: "#208AEF",

  success: "#22C55E",
  danger: "#F87171",
  warning: "#FBBF24",
  info: "#60A5FA",

  inputBackground: "#1E293B",
  inputBorder: "#475569",
  placeholder: "#94A3B8",

  iconBackground: "#273449",

  white: "#FFFFFF",
  black: "#000000",

  overlay: "rgba(0,0,0,0.70)",
};

// =====================================================
// CONTEXT
// =====================================================

const ThemeContext = createContext<ThemeContextType>({
  darkMode: false,
  colors: LightColors,

  toggleTheme: async () => {},

  setDarkMode: async () => {},
});

// =====================================================
// PROVIDER
// =====================================================

export function ThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [darkMode, setDarkModeState] = useState(false);

  const [loaded, setLoaded] = useState(false);

  // ===================================================
  // CHARGER LE THÈME SAUVEGARDÉ
  // ===================================================

  useEffect(() => {
    loadTheme();
  }, []);

  async function loadTheme() {
    try {
      const savedTheme =
        await AsyncStorage.getItem("market_rdc_dark_mode");

      if (savedTheme === "true") {
        setDarkModeState(true);
      } else {
        setDarkModeState(false);
      }
    } catch (error) {
      console.log(
        "Erreur chargement thème :",
        error
      );
    } finally {
      setLoaded(true);
    }
  }

  // ===================================================
  // CHANGER LE MODE
  // ===================================================

  async function toggleTheme() {
    try {
      const newValue = !darkMode;

      setDarkModeState(newValue);

      await AsyncStorage.setItem(
        "market_rdc_dark_mode",
        String(newValue)
      );
    } catch (error) {
      console.log(
        "Erreur changement thème :",
        error
      );
    }
  }

  // ===================================================
  // FORCER UN MODE
  // ===================================================

  async function setDarkMode(value: boolean) {
    try {
      setDarkModeState(value);

      await AsyncStorage.setItem(
        "market_rdc_dark_mode",
        String(value)
      );
    } catch (error) {
      console.log(
        "Erreur sauvegarde thème :",
        error
      );
    }
  }

  // ===================================================
  // COULEURS ACTIVES
  // ===================================================

  const colors = darkMode
    ? DarkColors
    : LightColors;

  // ===================================================
  // CONTEXT
  // ===================================================

  return (
    <ThemeContext.Provider
      value={{
        darkMode,
        colors,
        toggleTheme,
        setDarkMode,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

// =====================================================
// HOOK
// =====================================================

export function useTheme() {
  return useContext(ThemeContext);
}

// =====================================================
// EXPORT DES THÈMES
// =====================================================

export {
  LightColors,
  DarkColors,
};

