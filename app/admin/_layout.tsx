import React, {
  useEffect,
  useState,
} from "react";

import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
} from "react-native";

import {
  Stack,
  router,
  usePathname,
} from "expo-router";

import {
  supabase,
} from "../../services/supabase";


type UserRole =
  | "admin"
  | "super_admin"
  | null;


export default function AdminLayout() {

  const [loading, setLoading] =
    useState(true);

  const [role, setRole] =
    useState<UserRole>(null);

  const pathname =
    usePathname();


  /*
  ==========================================================
  VÉRIFICATION DE L'ACCÈS
  ==========================================================
  */

  useEffect(() => {

    checkAccess();

  }, [pathname]);


  async function checkAccess() {

    try {

      /*
      ======================================================
      SESSION
      ======================================================
      */

      const {
        data: {
          session,
        },
      } =
        await supabase.auth.getSession();


      /*
      ======================================================
      PAS CONNECTÉ
      ======================================================
      */

      if (!session?.user?.id) {

        setRole(null);

        router.replace(
          "/auth/login"
        );

        return;

      }


      console.log(
        "UTILISATEUR ADMIN :",
        session.user.id
      );


      /*
      ======================================================
      RÉCUPÉRER LE RÔLE
      ======================================================
      */

      const {
        data,
        error,
      } =
        await supabase

          .from("roles")

          .select("role")

          .eq(
            "user_id",
            session.user.id
          )

          .maybeSingle();


      /*
      ======================================================
      ERREUR
      ======================================================
      */

      if (error) {

        console.log(
          "ERREUR RÉCUPÉRATION RÔLE :",
          error
        );

        setRole(null);

        router.replace("/");

        return;

      }


      const userRole =
        data?.role;


      console.log(
        "RÔLE UTILISATEUR :",
        userRole
      );


      /*
      ======================================================
      RÔLE NON AUTORISÉ
      ======================================================
      */

      if (
        userRole !== "admin" &&
        userRole !== "super_admin"
      ) {

        console.log(
          "ACCÈS ADMIN REFUSÉ"
        );

        setRole(null);

        router.replace("/");

        return;

      }


      /*
      ======================================================
      RÔLE AUTORISÉ
      ======================================================
      */

      setRole(
        userRole as UserRole
      );


      /*
      ======================================================
      ADMIN NORMAL
      ======================================================
      */

      if (
        userRole === "admin"
      ) {

        /*
        ----------------------------------------------------
        L'ADMIN NE DOIT PAS ACCÉDER AU DASHBOARD
        SUPER ADMIN
        ----------------------------------------------------
        */

        if (
          pathname === "/admin" ||
          pathname === "/admin/" ||
          pathname === "/admin/dashboard"
        ) {

          console.log(
            "REDIRECTION VERS DASHBOARD ADMIN"
          );

          router.replace(
            "/admin/admin-dashboard"
          );

          return;

        }


        /*
        ----------------------------------------------------
        PAGES INTERDITES À L'ADMIN
        ----------------------------------------------------
        */

        const forbiddenRoutes = [

          "/admin/dashboard",

          "/admin/admins",

          "/admin/payments",

          "/admin/settings",

        ];


        if (
          forbiddenRoutes.includes(
            pathname
          )
        ) {

          console.log(
            "ROUTE ADMIN INTERDITE :",
            pathname
          );

          router.replace(
            "/admin/admin-dashboard"
          );

          return;

        }

      }


      /*
      ======================================================
      SUPER ADMIN
      ======================================================
      */

      if (
        userRole === "super_admin"
      ) {

        /*
        ----------------------------------------------------
        ENTRÉE /admin
        ----------------------------------------------------
        */

        if (
          pathname === "/admin" ||
          pathname === "/admin/"
        ) {

          console.log(
            "REDIRECTION VERS DASHBOARD SUPER ADMIN"
          );

          router.replace(
            "/admin/dashboard"
          );

          return;

        }

      }


    } catch (error) {

      console.log(
        "ERREUR ADMIN LAYOUT :",
        error
      );

      setRole(null);

      router.replace("/");

    } finally {

      setLoading(false);

    }

  }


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
          Vérification des accès...
        </Text>

      </View>

    );

  }


  /*
  ==========================================================
  ACCÈS REFUSÉ
  ==========================================================
  */

  if (
    role !== "admin" &&
    role !== "super_admin"
  ) {

    return (

      <View
        style={
          styles.center
        }
      >

        <Text
          style={
            styles.deniedTitle
          }
        >
          Accès refusé
        </Text>


        <Text
          style={
            styles.deniedText
          }
        >
          Vous n'avez pas les droits
          nécessaires pour accéder
          à cette section.
        </Text>

      </View>

    );

  }


  /*
  ==========================================================
  ESPACE ADMIN NORMAL
  ==========================================================
  */

  if (
    role === "admin"
  ) {

    return (

      <Stack
        screenOptions={{
          headerShown: false,
        }}
      >

        {/* ================================================
            DASHBOARD ADMIN
        ================================================ */}

        <Stack.Screen
          name="admin-dashboard"
        />


        {/* ================================================
            GESTION UTILISATEURS
        ================================================ */}

        <Stack.Screen
          name="users"
        />


        {/* ================================================
            GESTION BOUTIQUES
        ================================================ */}

        <Stack.Screen
          name="merchants"
        />


        {/* ================================================
            GESTION PRODUITS
        ================================================ */}

        <Stack.Screen
          name="products"
        />


        {/* ================================================
            GESTION CATÉGORIES
        ================================================ */}

        <Stack.Screen
          name="categories"
        />


        {/* ================================================
            NOTIFICATIONS
        ================================================ */}

        <Stack.Screen
          name="notifications"
        />

      </Stack>

    );

  }


  /*
  ==========================================================
  ESPACE SUPER ADMIN
  ==========================================================
  */

  return (

    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >

      {/* ================================================
          DASHBOARD SUPER ADMIN
      ================================================ */}

      <Stack.Screen
        name="dashboard"
      />


      {/* ================================================
          GESTION DES ADMINISTRATEURS
      ================================================ */}

      <Stack.Screen
        name="admins"
      />


      {/* ================================================
          GESTION UTILISATEURS
      ================================================ */}

      <Stack.Screen
        name="users"
      />


      {/* ================================================
          GESTION BOUTIQUES
      ================================================ */}

      <Stack.Screen
        name="merchants"
      />


      {/* ================================================
          GESTION PRODUITS
      ================================================ */}

      <Stack.Screen
        name="products"
      />


      {/* ================================================
          GESTION CATÉGORIES
      ================================================ */}

      <Stack.Screen
        name="categories"
      />


      {/* ================================================
          NOTIFICATIONS
      ================================================ */}

      <Stack.Screen
        name="notifications"
      />


      {/* ================================================
          PAIEMENTS
      ================================================ */}

      <Stack.Screen
        name="payments"
      />


      {/* ================================================
          PARAMÈTRES
      ================================================ */}

      <Stack.Screen
        name="settings"
      />

    </Stack>

  );

}


/*
============================================================
STYLES
============================================================
*/

const styles =
  StyleSheet.create({

    center: {

      flex: 1,

      justifyContent:
        "center",

      alignItems:
        "center",

      paddingHorizontal: 30,

      backgroundColor:
        "#F8FAFC",

    },


    loadingText: {

      marginTop: 12,

      fontSize: 15,

      color:
        "#64748B",

      textAlign:
        "center",

    },


    deniedTitle: {

      fontSize: 24,

      fontWeight: "900",

      color:
        "#EF4444",

      marginBottom: 10,

    },


    deniedText: {

      fontSize: 14,

      color:
        "#64748B",

      textAlign:
        "center",

      lineHeight: 21,

    },

  });