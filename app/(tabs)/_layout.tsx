import React from "react";

import { Tabs } from "expo-router";

import {
  House,
  Search,
  Compass,
  Store,
  User,
} from "lucide-react-native";

import {
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import {
  useTheme,
} from "../../lib/settings/ThemeContext";


export default function TabsLayout() {

  const { darkMode } = useTheme();

  const insets = useSafeAreaInsets();

  const bottomInset = Math.max(
    insets.bottom,
    8
  );

  const tabBarHeight = 62 + bottomInset;


  return (
    <Tabs

      screenOptions={{

        headerShown: false,

        tabBarActiveTintColor:
          "#22C55E",

        tabBarInactiveTintColor:
          darkMode
            ? "#94A3B8"
            : "#64748B",

        tabBarStyle: {

          backgroundColor:
            darkMode
              ? "#000000"
              : "#FFFFFF",

          height:
            tabBarHeight,

          borderRadius: 22,

          paddingTop: 5,

          paddingBottom:
            bottomInset,

          borderWidth: 1,

          borderColor:
            darkMode
              ? "#222222"
              : "#E5E7EB",

          shadowColor: "#000000",

          shadowOffset: {
            width: 0,
            height: -2,
          },

          shadowOpacity:
            darkMode
              ? 0.25
              : 0.08,

          shadowRadius: 8,

          elevation: 6,

          marginHorizontal: 6,

        },


        tabBarLabelStyle: {

          fontSize: 10,

          fontWeight: "600",

          marginTop: 1,

        },


        tabBarIconStyle: {

          marginTop: 0,

        },

      }}

    >

      {/* ================================================= */}
      {/* ACCUEIL */}
      {/* ================================================= */}

      <Tabs.Screen
        name="home"
        options={{

          title: "Accueil",

          tabBarIcon: ({
            color,
            size,
          }) => (

            <House
              color={color}
              size={size}
              strokeWidth={2.2}
            />

          ),

        }}
      />


      {/* ================================================= */}
      {/* RECHERCHE */}
      {/* ================================================= */}

      <Tabs.Screen
        name="search"
        options={{

          title: "Recherche",

          tabBarIcon: ({
            color,
            size,
          }) => (

            <Search
              color={color}
              size={size}
              strokeWidth={2.2}
            />

          ),

        }}
      />


      {/* ================================================= */}
      {/* RADAR */}
      {/* ================================================= */}

      <Tabs.Screen
        name="radar"
        options={{

          title: "Radar",

          tabBarIcon: ({
            color,
            size,
          }) => (

            <Compass
              color={color}
              size={size}
              strokeWidth={2.2}
            />

          ),

        }}
      />


      {/* ================================================= */}
      {/* BOUTIQUES */}
      {/* ================================================= */}

      <Tabs.Screen
        name="stores"
        options={{

          title: "Boutiques",

          tabBarIcon: ({
            color,
            size,
          }) => (

            <Store
              color={color}
              size={size}
              strokeWidth={2.2}
            />

          ),

        }}
      />


      {/* ================================================= */}
      {/* PROFIL */}
      {/* ================================================= */}

      <Tabs.Screen
        name="profile"
        options={{

          title: "Profil",

          tabBarIcon: ({
            color,
            size,
          }) => (

            <User
              color={color}
              size={size}
              strokeWidth={2.2}
            />

          ),

        }}
      />

    </Tabs>

  );
}