
import React, {
  useCallback,
  useState,
} from "react";

import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Alert,
} from "react-native";

import {
  ShieldCheck,
  ShieldAlert,
  UserCheck,
  UserX,
  RefreshCw,
  Mail,
  Calendar,
  LogOut,
  ChevronRight,
} from "lucide-react-native";

import {
  router,
  useFocusEffect,
} from "expo-router";

import { supabase } from "../../services/supabase";


type AdminStatus =
  | "active"
  | "suspended";


type AdminUser = {
  id: string;
  user_id: string;
  role: string;
  status: AdminStatus;
  created_at: string;

  profile?: {
    nom: string | null;
    email: string | null;
  } | null;
};


export default function AdminsScreen() {

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [admins, setAdmins] =
    useState<AdminUser[]>([]);

  const [loggingOut, setLoggingOut] =
    useState(false);


  /*
  ==========================================================
  CHARGEMENT À CHAQUE RETOUR SUR L'ÉCRAN
  ==========================================================
  */

  useFocusEffect(
    useCallback(() => {

      checkSuperAdmin();

    }, [])
  );


  /*
  ==========================================================
  VÉRIFIER SUPER ADMIN
  ==========================================================
  */

  async function checkSuperAdmin() {

    try {

      setLoading(true);

      const {
        data: {
          session,
        },
      } =
        await supabase.auth.getSession();


      /*
      ------------------------------------------------------
      PAS CONNECTÉ
      ------------------------------------------------------
      */

      if (!session?.user?.id) {

        router.replace(
          "/(tabs)/profile"
        );

        return;

      }


      /*
      ------------------------------------------------------
      RÉCUPÉRER LE RÔLE
      ------------------------------------------------------
      */

      const {
        data,
        error,
      } =
        await supabase

          .from("roles")

          .select(
            "role, status"
          )

          .eq(
            "user_id",
            session.user.id
          )

          .maybeSingle();


      if (error) {

        console.log(
          "ERREUR RÔLE :",
          error
        );

        router.replace(
          "/admin"
        );

        return;

      }


      /*
      ------------------------------------------------------
      SEUL SUPER ADMIN
      ------------------------------------------------------
      */

      if (
        data?.role !==
        "super_admin"
      ) {

        Alert.alert(
          "Accès refusé",
          "Seul le Super Admin peut gérer les administrateurs."
        );

        router.replace(
          "/admin"
        );

        return;

      }


      /*
      ------------------------------------------------------
      CHARGER LES ADMINS
      ------------------------------------------------------
      */

      await loadAdmins();

    } catch (error) {

      console.log(
        "ERREUR VÉRIFICATION SUPER ADMIN :",
        error
      );

      router.replace(
        "/admin"
      );

    }

  }


  /*
  ==========================================================
  CHARGER LES ADMINISTRATEURS
  ==========================================================
  */

  async function loadAdmins() {

    try {

      setLoading(true);


      /*
      ------------------------------------------------------
      RÉCUPÉRER LES ADMINS
      ------------------------------------------------------
      */

      const {
        data: rolesData,
        error: rolesError,
      } =
        await supabase

          .from("roles")

          .select(
            "id, user_id, role, status, created_at"
          )

          .eq(
            "role",
            "admin"
          )

          .order(
            "created_at",
            {
              ascending: false,
            }
          );


      if (rolesError) {

        console.log(
          "ERREUR CHARGEMENT ADMINS :",
          rolesError
        );

        Alert.alert(
          "Erreur",
          "Impossible de charger les administrateurs."
        );

        return;

      }


      /*
      ------------------------------------------------------
      AUCUN ADMIN
      ------------------------------------------------------
      */

      if (
        !rolesData ||
        rolesData.length === 0
      ) {

        setAdmins([]);

        return;

      }


      /*
      ------------------------------------------------------
      RÉCUPÉRER LES PROFILS
      ------------------------------------------------------
      */

      const userIds =
        rolesData.map(
          (item) =>
            item.user_id
        );


      const {
        data: profilesData,
        error: profilesError,
      } =
        await supabase

          .from("profiles")

          .select(
            "id, nom, email"
          )

          .in(
            "id",
            userIds
          );


      if (profilesError) {

        console.log(
          "ERREUR PROFILS ADMINS :",
          profilesError
        );

      }


      /*
      ------------------------------------------------------
      ASSOCIATION ROLE + PROFIL
      ------------------------------------------------------
      */

      const formattedAdmins:
        AdminUser[] =
        rolesData.map(
          (roleItem) => {

            const profile =
              profilesData?.find(
                (profile) =>
                  profile.id ===
                  roleItem.user_id
              );


            return {

              id:
                roleItem.id,

              user_id:
                roleItem.user_id,

              role:
                roleItem.role,

              status:
                roleItem.status ===
                "suspended"
                  ? "suspended"
                  : "active",

              created_at:
                roleItem.created_at,

              profile:
                profile
                  ? {
                      nom:
                        profile.nom,

                      email:
                        profile.email,
                    }
                  : null,

            };

          }
        );


      setAdmins(
        formattedAdmins
      );

    } catch (error) {

      console.log(
        "ERREUR LOAD ADMINS :",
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
  RAFRAÎCHIR
  ==========================================================
  */

  async function handleRefresh() {

    setRefreshing(true);

    await loadAdmins();

  }


  /*
  ==========================================================
  SUSPENDRE
  ==========================================================
  */

  function confirmSuspend(
    admin: AdminUser
  ) {

    const adminName =
      admin.profile?.nom ||
      admin.profile?.email ||
      "cet administrateur";


    Alert.alert(
      "Suspendre l'administrateur",
      `Voulez-vous vraiment suspendre ${adminName} ?\n\nCet administrateur ne pourra plus accéder à son espace d'administration.`,
      [
        {
          text: "Annuler",
          style: "cancel",
        },

        {
          text: "Suspendre",
          style: "destructive",

          onPress:
            () =>
              updateAdminStatus(
                admin,
                "suspended"
              ),
        },
      ]
    );

  }


  /*
  ==========================================================
  RÉACTIVER
  ==========================================================
  */

  function confirmReactivate(
    admin: AdminUser
  ) {

    const adminName =
      admin.profile?.nom ||
      admin.profile?.email ||
      "cet administrateur";


    Alert.alert(
      "Réactiver l'administrateur",
      `Voulez-vous réactiver ${adminName} ?`,
      [
        {
          text: "Annuler",
          style: "cancel",
        },

        {
          text: "Réactiver",

          onPress:
            () =>
              updateAdminStatus(
                admin,
                "active"
              ),
        },
      ]
    );

  }


  /*
  ==========================================================
  MODIFIER LE STATUT
  ==========================================================
  */

  async function updateAdminStatus(
    admin: AdminUser,
    newStatus: AdminStatus
  ) {

    try {

      /*
      ------------------------------------------------------
      SÉCURITÉ SUPPLÉMENTAIRE
      ------------------------------------------------------
      */

      const {
        data: {
          session,
        },
      } =
        await supabase.auth.getSession();


      if (!session?.user?.id) {

        Alert.alert(
          "Erreur",
          "Vous devez être connecté."
        );

        return;

      }


      const {
        data: currentRole,
        error:
          roleError,
      } =
        await supabase

          .from("roles")

          .select(
            "role"
          )

          .eq(
            "user_id",
            session.user.id
          )

          .maybeSingle();


      if (
        roleError ||
        currentRole?.role !==
          "super_admin"
      ) {

        Alert.alert(
          "Accès refusé",
          "Seul le Super Admin peut modifier le statut d'un administrateur."
        );

        return;

      }


      /*
      ------------------------------------------------------
      MODIFICATION
      ------------------------------------------------------
      */

      const {
        error,
      } =
        await supabase

          .from("roles")

          .update({
            status:
              newStatus,
          })

          .eq(
            "user_id",
            admin.user_id
          )

          .eq(
            "role",
            "admin"
          );


      if (error) {

        console.log(
          "ERREUR MODIFICATION STATUT :",
          error
        );

        Alert.alert(
          "Erreur",
          "Impossible de modifier le statut de cet administrateur."
        );

        return;

      }


      /*
      ------------------------------------------------------
      SUCCÈS
      ------------------------------------------------------
      */

      Alert.alert(
        "Succès",
        newStatus ===
          "suspended"
          ? "Administrateur suspendu."
          : "Administrateur réactivé."
      );


      /*
      ------------------------------------------------------
      RECHARGER
      ------------------------------------------------------
      */

      await loadAdmins();

    } catch (error) {

      console.log(
        "ERREUR UPDATE ADMIN :",
        error
      );

      Alert.alert(
        "Erreur",
        "Une erreur est survenue."
      );

    }

  }


  /*
  ==========================================================
  CONFIRMATION DÉCONNEXION SUPER ADMIN
  ==========================================================
  */

  function confirmLogout() {

    if (loggingOut) {

      return;

    }


    Alert.alert(

      "Se déconnecter",

      "Voulez-vous vraiment vous déconnecter de votre compte administrateur ?",

      [

        {
          text:
            "Annuler",

          style:
            "cancel",

        },

        {
          text:
            "Se déconnecter",

          style:
            "destructive",

          onPress:
            logout,

        },

      ],

      {
        cancelable:
          true,
      }

    );

  }


  /*
  ==========================================================
  DÉCONNEXION SUPER ADMIN
  ==========================================================
  */

  async function logout() {

    if (loggingOut) {

      return;

    }


    try {

      /*
      ------------------------------------------------------
      BLOQUER LE BOUTON
      ------------------------------------------------------
      */

      setLoggingOut(true);


      console.log(
        "DÉCONNEXION SUPER ADMIN..."
      );


      /*
      ------------------------------------------------------
      DÉCONNEXION SUPABASE
      ------------------------------------------------------
      */

      const {
        error,
      } =
        await supabase.auth.signOut();


      /*
      ------------------------------------------------------
      ERREUR
      ------------------------------------------------------
      */

      if (error) {

        console.log(
          "ERREUR DÉCONNEXION ADMIN :",
          error
        );

        setLoggingOut(false);

        Alert.alert(
          "Erreur",
          "Impossible de se déconnecter. Veuillez réessayer."
        );

        return;

      }


      /*
      ------------------------------------------------------
      SUCCÈS
      ------------------------------------------------------
      */

      console.log(
        "DÉCONNEXION SUPER ADMIN RÉUSSIE"
      );


      /*
      ------------------------------------------------------
      RÉINITIALISER L'ÉTAT LOCAL
      ------------------------------------------------------
      */

      setAdmins([]);

      setRefreshing(false);

      setLoading(false);


      /*
      ------------------------------------------------------
      RETOUR DIRECT AU PROFIL
      ------------------------------------------------------
      */

      router.replace(
        "/(tabs)/profile"
      );


    } catch (error) {

      console.log(
        "ERREUR DÉCONNEXION ADMIN :",
        error
      );


      setLoggingOut(false);


      Alert.alert(
        "Erreur",
        "Une erreur est survenue pendant la déconnexion."
      );

    }

  }


  /*
  ==========================================================
  FORMAT DATE
  ==========================================================
  */

  function formatDate(
    date: string
  ) {

    try {

      return new Intl.DateTimeFormat(
        "fr-FR",
        {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        }
      ).format(
        new Date(date)
      );

    } catch {

      return "";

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
        style={styles.center}
      >

        <ActivityIndicator
          size="large"
          color="#22C55E"
        />

        <Text
          style={styles.loadingText}
        >
          Chargement des administrateurs...
        </Text>

      </View>

    );

  }


  /*
  ==========================================================
  INTERFACE
  ==========================================================
  */

  return (

    <ScrollView
      style={styles.container}
      contentContainerStyle={
        styles.content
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
            handleRefresh
          }
          colors={[
            "#22C55E",
          ]}
        />
      }
    >

      {/* ==================================================
          HEADER
      ================================================== */}

      <View
        style={styles.header}
      >

        <View>

          <Text
            style={styles.title}
          >
            Administrateurs
          </Text>

          <Text
            style={styles.subtitle}
          >
            Gestion des comptes admin
          </Text>

        </View>

        <TouchableOpacity
          style={
            styles.refreshIconButton
          }
          onPress={
            handleRefresh
          }
          disabled={
            loggingOut
          }
        >

          <RefreshCw
            size={21}
            color="#22C55E"
          />

        </TouchableOpacity>

      </View>


      {/* ==================================================
          STATISTIQUES
      ================================================== */}

      <View
        style={styles.summary}
      >

        <View
          style={styles.summaryItem}
        >

          <UserCheck
            size={22}
            color="#22C55E"
          />

          <Text
            style={
              styles.summaryNumber
            }
          >
            {
              admins.filter(
                (admin) =>
                  admin.status ===
                  "active"
              ).length
            }
          </Text>

          <Text
            style={
              styles.summaryLabel
            }
          >
            Actifs
          </Text>

        </View>


        <View
          style={styles.summaryDivider}
        />


        <View
          style={styles.summaryItem}
        >

          <UserX
            size={22}
            color="#EF4444"
          />

          <Text
            style={
              styles.summaryNumber
            }
          >
            {
              admins.filter(
                (admin) =>
                  admin.status ===
                  "suspended"
              ).length
            }
          </Text>

          <Text
            style={
              styles.summaryLabel
            }
          >
            Suspendus
          </Text>

        </View>


        <View
          style={styles.summaryDivider}
        />


        <View
          style={styles.summaryItem}
        >

          <ShieldCheck
            size={22}
            color="#208AEF"
          />

          <Text
            style={
              styles.summaryNumber
            }
          >
            {admins.length}
          </Text>

          <Text
            style={
              styles.summaryLabel
            }
          >
            Total
          </Text>

        </View>

      </View>


      {/* ==================================================
          LISTE
      ================================================== */}

      <Text
        style={styles.sectionTitle}
      >
        Liste des administrateurs
      </Text>


      {
        admins.length === 0 ? (

          <View
            style={styles.empty}
          >

            <ShieldAlert
              size={45}
              color="#94A3B8"
            />

            <Text
              style={styles.emptyTitle}
            >
              Aucun administrateur
            </Text>

            <Text
              style={styles.emptyText}
            >
              Aucun compte administrateur
              n'a encore été créé.
            </Text>

          </View>

        ) : (

          admins.map(
            (admin) => (

              <View
                key={admin.id}
                style={styles.adminCard}
              >

                {/* ----------------------------------------
                    ICÔNE
                ---------------------------------------- */}

                <View
                  style={[
                    styles.avatar,
                    admin.status ===
                    "suspended"
                      ? styles.avatarSuspended
                      : styles.avatarActive,
                  ]}
                >

                  {
                    admin.status ===
                    "suspended" ? (

                      <UserX
                        size={25}
                        color="#EF4444"
                      />

                    ) : (

                      <ShieldCheck
                        size={25}
                        color="#22C55E"
                      />

                    )
                  }

                </View>


                {/* ----------------------------------------
                    INFORMATIONS
                ---------------------------------------- */}

                <View
                  style={styles.adminInfo}
                >

                  <Text
                    style={styles.adminName}
                    numberOfLines={1}
                  >
                    {
                      admin.profile?.nom ||
                      "Administrateur"
                    }
                  </Text>


                  {
                    admin.profile?.email ? (

                      <View
                        style={
                          styles.infoRow
                        }
                      >

                        <Mail
                          size={14}
                          color="#64748B"
                        />

                        <Text
                          style={
                            styles.adminEmail
                          }
                          numberOfLines={1}
                        >
                          {
                            admin.profile.email
                          }
                        </Text>

                      </View>

                    ) : null
                  }


                  <View
                    style={
                      styles.infoRow
                    }
                  >

                    <Calendar
                      size={14}
                      color="#64748B"
                    />

                    <Text
                      style={
                        styles.dateText
                      }
                    >
                      Créé le{" "}
                      {
                        formatDate(
                          admin.created_at
                        )
                      }
                    </Text>

                  </View>


                  {/* --------------------------------------
                      STATUT
                  -------------------------------------- */}

                  <View
                    style={[
                      styles.statusBadge,
                      admin.status ===
                      "suspended"
                        ? styles.statusSuspended
                        : styles.statusActive,
                    ]}
                  >

                    {
                      admin.status ===
                      "suspended" ? (

                        <UserX
                          size={13}
                          color="#B91C1C"
                        />

                      ) : (

                        <UserCheck
                          size={13}
                          color="#15803D"
                        />

                      )
                    }

                    <Text
                      style={[
                        styles.statusText,
                        admin.status ===
                        "suspended"
                          ? styles.statusTextSuspended
                          : styles.statusTextActive,
                      ]}
                    >
                      {
                        admin.status ===
                        "suspended"
                          ? "Suspendu"
                          : "Actif"
                      }
                    </Text>

                  </View>

                </View>


                {/* ----------------------------------------
                    ACTION
                ---------------------------------------- */}

                <View
                  style={
                    styles.actionContainer
                  }
                >

                  {
                    admin.status ===
                    "suspended" ? (

                      <TouchableOpacity
                        style={
                          styles.reactivateButton
                        }
                        onPress={() =>
                          confirmReactivate(
                            admin
                          )
                        }
                        disabled={
                          loggingOut
                        }
                      >

                        <UserCheck
                          size={18}
                          color="#FFFFFF"
                        />

                        <Text
                          style={
                            styles.actionText
                          }
                        >
                          Réactiver
                        </Text>

                      </TouchableOpacity>

                    ) : (

                      <TouchableOpacity
                        style={
                          styles.suspendButton
                        }
                        onPress={() =>
                          confirmSuspend(
                            admin
                          )
                        }
                        disabled={
                          loggingOut
                        }
                      >

                        <UserX
                          size={18}
                          color="#FFFFFF"
                        />

                        <Text
                          style={
                            styles.actionText
                          }
                        >
                          Suspendre
                        </Text>

                      </TouchableOpacity>

                    )
                  }

                </View>

              </View>

            )
          )

        )
      }


      {/* ==================================================
          NOTE
      ================================================== */}

      <View
        style={styles.warningBox}
      >

        <ShieldAlert
          size={20}
          color="#F59E0B"
        />

        <Text
          style={styles.warningText}
        >
          La suspension bloque l'accès de
          l'administrateur à l'espace
          d'administration. Elle ne supprime
          pas son compte ni ses données.
        </Text>

      </View>


      {/* ==================================================
          DÉCONNEXION SUPER ADMIN
      ================================================== */}

      <View
        style={
          styles.logoutSection
        }
      >

        <Text
          style={
            styles.logoutSectionTitle
          }
        >
          Compte
        </Text>


        <TouchableOpacity

          activeOpacity={0.75}

          disabled={
            loggingOut
          }

          onPress={
            confirmLogout
          }

          style={[
            styles.logoutButton,

            loggingOut &&
            styles.logoutButtonDisabled,
          ]}

        >

          <View
            style={
              styles.logoutIconContainer
            }
          >

            <LogOut
              size={22}
              color="#B91C1C"
              strokeWidth={2.2}
            />

          </View>


          <View
            style={
              styles.logoutContent
            }
          >

            <Text
              style={
                styles.logoutTitle
              }
            >
              {
                loggingOut
                  ? "Déconnexion..."
                  : "Se déconnecter"
              }
            </Text>


            <Text
              style={
                styles.logoutSubtitle
              }
            >
              Quitter votre espace administrateur
            </Text>

          </View>


          <View
            style={
              styles.logoutArrow
            }
          >

            <ChevronRight
              size={20}
              color="#B91C1C"
              strokeWidth={2}
            />

          </View>

        </TouchableOpacity>

      </View>


      <Text
        style={styles.footer}
      >
        MarketSev • Gestion Super Admin
      </Text>

    </ScrollView>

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

    },


    content: {

      padding: 20,

      paddingBottom: 45,

    },


    center: {

      flex: 1,

      justifyContent:
        "center",

      alignItems:
        "center",

      backgroundColor:
        "#F8FAFC",

      paddingHorizontal: 25,

    },


    loadingText: {

      marginTop: 12,

      fontSize: 15,

      color:
        "#64748B",

      textAlign:
        "center",

    },


    header: {

      flexDirection:
        "row",

      justifyContent:
        "space-between",

      alignItems:
        "center",

      marginBottom: 20,

    },


    title: {

      fontSize: 27,

      fontWeight: "900",

      color:
        "#0F172A",

    },


    subtitle: {

      marginTop: 5,

      fontSize: 14,

      color:
        "#64748B",

    },


    refreshIconButton: {

      width: 46,

      height: 46,

      borderRadius: 15,

      backgroundColor:
        "#DCFCE7",

      justifyContent:
        "center",

      alignItems:
        "center",

    },


    summary: {

      flexDirection:
        "row",

      alignItems:
        "center",

      justifyContent:
        "space-around",

      backgroundColor:
        "#FFFFFF",

      borderRadius: 20,

      paddingVertical: 18,

      marginBottom: 25,

      shadowColor:
        "#000",

      shadowOffset: {

        width: 0,

        height: 2,

      },

      shadowOpacity:
        0.05,

      shadowRadius:
        8,

      elevation: 2,

    },


    summaryItem: {

      alignItems:
        "center",

      flex: 1,

    },


    summaryNumber: {

      marginTop: 6,

      fontSize: 23,

      fontWeight: "900",

      color:
        "#0F172A",

    },


    summaryLabel: {

      marginTop: 2,

      fontSize: 12,

      color:
        "#64748B",

      fontWeight: "700",

    },


    summaryDivider: {

      width: 1,

      height: 45,

      backgroundColor:
        "#E2E8F0",

    },


    sectionTitle: {

      fontSize: 19,

      fontWeight: "900",

      color:
        "#0F172A",

      marginBottom: 13,

    },


    adminCard: {

      backgroundColor:
        "#FFFFFF",

      borderRadius: 20,

      padding: 16,

      marginBottom: 14,

      flexDirection:
        "row",

      alignItems:
        "center",

      shadowColor:
        "#000",

      shadowOffset: {

        width: 0,

        height: 2,

      },

      shadowOpacity:
        0.05,

      shadowRadius:
        8,

      elevation: 2,

    },


    avatar: {

      width: 50,

      height: 50,

      borderRadius: 16,

      justifyContent:
        "center",

      alignItems:
        "center",

    },


    avatarActive: {

      backgroundColor:
        "#DCFCE7",

    },


    avatarSuspended: {

      backgroundColor:
        "#FEE2E2",

    },


    adminInfo: {

      flex: 1,

      marginLeft: 13,

      marginRight: 10,

      minWidth: 0,

    },


    adminName: {

      fontSize: 16,

      fontWeight: "900",

      color:
        "#0F172A",

      marginBottom: 5,

    },


    infoRow: {

      flexDirection:
        "row",

      alignItems:
        "center",

      marginTop: 3,

      minWidth: 0,

    },


    adminEmail: {

      flex: 1,

      marginLeft: 5,

      fontSize: 12,

      color:
        "#64748B",

    },


    dateText: {

      marginLeft: 5,

      fontSize: 12,

      color:
        "#64748B",

    },


    statusBadge: {

      flexDirection:
        "row",

      alignItems:
        "center",

      alignSelf:
        "flex-start",

      paddingHorizontal: 8,

      paddingVertical: 5,

      borderRadius: 8,

      marginTop: 8,

    },


    statusActive: {

      backgroundColor:
        "#DCFCE7",

    },


    statusSuspended: {

      backgroundColor:
        "#FEE2E2",

    },


    statusText: {

      marginLeft: 4,

      fontSize: 11,

      fontWeight: "800",

    },


    statusTextActive: {

      color:
        "#15803D",

    },


    statusTextSuspended: {

      color:
        "#B91C1C",

    },


    actionContainer: {

      width: 105,

    },


    suspendButton: {

      backgroundColor:
        "#EF4444",

      minHeight: 42,

      borderRadius: 12,

      flexDirection:
        "row",

      alignItems:
        "center",

      justifyContent:
        "center",

      paddingHorizontal: 7,

    },


    reactivateButton: {

      backgroundColor:
        "#22C55E",

      minHeight: 42,

      borderRadius: 12,

      flexDirection:
        "row",

      alignItems:
        "center",

      justifyContent:
        "center",

      paddingHorizontal: 7,

    },


    actionText: {

      color:
        "#FFFFFF",

      fontSize: 11,

      fontWeight: "900",

      marginLeft: 4,

    },


    empty: {

      backgroundColor:
        "#FFFFFF",

      borderRadius: 20,

      padding: 35,

      alignItems:
        "center",

      justifyContent:
        "center",

      marginBottom: 20,

    },


    emptyTitle: {

      marginTop: 12,

      fontSize: 18,

      fontWeight: "900",

      color:
        "#0F172A",

    },


    emptyText: {

      marginTop: 7,

      fontSize: 14,

      color:
        "#64748B",

      textAlign:
        "center",

      lineHeight: 20,

    },


    warningBox: {

      flexDirection:
        "row",

      alignItems:
        "flex-start",

      backgroundColor:
        "#FFFBEB",

      borderRadius: 15,

      padding: 15,

      marginTop: 8,

    },


    warningText: {

      flex: 1,

      marginLeft: 10,

      fontSize: 12,

      color:
        "#92400E",

      lineHeight: 18,

    },


    /*
    ========================================================
    DÉCONNEXION
    ========================================================
    */

    logoutSection: {

      marginTop: 26,

      marginBottom: 8,

    },


    logoutSectionTitle: {

      fontSize: 18,

      fontWeight: "800",

      color: "#0F172A",

      marginBottom: 11,

    },


    logoutButton: {

      minHeight: 72,

      width: "100%",

      backgroundColor: "#FFFFFF",

      borderRadius: 18,

      borderWidth: 1,

      borderColor: "#FECACA",

      flexDirection: "row",

      alignItems: "center",

      paddingHorizontal: 14,

      shadowColor: "#000000",

      shadowOffset: {

        width: 0,

        height: 3,

      },

      shadowOpacity: 0.05,

      shadowRadius: 8,

      elevation: 2,

    },


    logoutButtonDisabled: {

      opacity: 0.55,

    },


    logoutIconContainer: {

      width: 46,

      height: 46,

      borderRadius: 14,

      backgroundColor: "#FEF2F2",

      justifyContent: "center",

      alignItems: "center",

    },


    logoutContent: {

      flex: 1,

      marginLeft: 12,

    },


    logoutTitle: {

      fontSize: 15,

      fontWeight: "800",

      color: "#B91C1C",

    },


    logoutSubtitle: {

      fontSize: 11,

      color: "#64748B",

      marginTop: 3,

    },


    logoutArrow: {

      width: 34,

      height: 34,

      borderRadius: 10,

      backgroundColor: "#FEF2F2",

      justifyContent: "center",

      alignItems: "center",

    },


    footer: {

      textAlign:
        "center",

      marginTop: 25,

      fontSize: 12,

      color:
        "#94A3B8",

    },

  });

