import React, {
  useEffect,
  useState,
} from "react";

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from "react-native";

import {
  router,
} from "expo-router";

import {
  Users,
  Store,
  CreditCard,
  Settings,
  Package,
  BarChart3,
  Clock,
  CheckCircle,
  AlertTriangle,
  DollarSign,
  UserPlus,
  Bell,
  Shield,
  Tags,
} from "lucide-react-native";

import {
  supabase,
} from "../../services/supabase";


type AdminRole =
  | "admin"
  | "super_admin"
  | null;


type DashboardStats = {

  total_users: number;
  new_users_today: number;

  total_stores: number;
  active_stores: number;
  suspended_stores: number;

  active_subscriptions: number;
  expired_subscriptions: number;

  total_products: number;
  active_products: number;

  pending_payments: number;
  approved_payments: number;
  rejected_payments: number;

  total_revenue_usd: number;
  total_revenue_cdf: number;

  last_payment_at:
    string | null;

};


const emptyStats: DashboardStats = {

  total_users: 0,
  new_users_today: 0,

  total_stores: 0,
  active_stores: 0,
  suspended_stores: 0,

  active_subscriptions: 0,
  expired_subscriptions: 0,

  total_products: 0,
  active_products: 0,

  pending_payments: 0,
  approved_payments: 0,
  rejected_payments: 0,

  total_revenue_usd: 0,
  total_revenue_cdf: 0,

  last_payment_at: null,

};


export default function AdminDashboard() {

  const [
    loading,
    setLoading,
  ] = useState(true);


  const [
    refreshing,
    setRefreshing,
  ] = useState(false);


  const [
    role,
    setRole,
  ] = useState<AdminRole>(null);


  const [
    stats,
    setStats,
  ] = useState<DashboardStats>(
    emptyStats
  );


  /*
  ==========================================================
  VÉRIFIER LE RÔLE
  ==========================================================
  */

  async function checkRole() {

    try {

      const {
        data: {
          session,
        },
      } =
        await supabase.auth.getSession();


      if (!session?.user?.id) {

        setRole(null);

        return null;

      }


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


      if (error) {

        console.log(
          "ERREUR VÉRIFICATION RÔLE ADMIN :",
          error
        );

        setRole(null);

        return null;

      }


      const currentRole =
        data?.role === "super_admin"
          ? "super_admin"
          : data?.role === "admin"
          ? "admin"
          : null;


      setRole(
        currentRole
      );


      return currentRole;

    } catch (error) {

      console.log(
        "ERREUR CHECK ROLE :",
        error
      );

      setRole(null);

      return null;

    }

  }


  /*
  ==========================================================
  CHARGER LES STATISTIQUES
  ==========================================================
  */

  async function loadStats() {

    try {

      /*
      ========================================================
      SEUL LE SUPER ADMIN CHARGE LES STATISTIQUES
      ========================================================
      */

      if (
        role !== "super_admin"
      ) {

        return;

      }


      const {
        data,
        error,
      } =
        await supabase
          .from(
            "super_admin_dashboard_stats"
          )
          .select("*")
          .single();


      if (error) {

        console.log(
          "ERREUR DASHBOARD :",
          error
        );

        Alert.alert(
          "Erreur",
          "Impossible de charger les statistiques."
        );

        return;

      }


      if (data) {

        setStats({

          total_users:
            Number(
              data.total_users || 0
            ),

          new_users_today:
            Number(
              data.new_users_today || 0
            ),

          total_stores:
            Number(
              data.total_stores || 0
            ),

          active_stores:
            Number(
              data.active_stores || 0
            ),

          suspended_stores:
            Number(
              data.suspended_stores || 0
            ),

          active_subscriptions:
            Number(
              data.active_subscriptions || 0
            ),

          expired_subscriptions:
            Number(
              data.expired_subscriptions || 0
            ),

          total_products:
            Number(
              data.total_products || 0
            ),

          active_products:
            Number(
              data.active_products || 0
            ),

          pending_payments:
            Number(
              data.pending_payments || 0
            ),

          approved_payments:
            Number(
              data.approved_payments || 0
            ),

          rejected_payments:
            Number(
              data.rejected_payments || 0
            ),

          total_revenue_usd:
            Number(
              data.total_revenue_usd || 0
            ),

          total_revenue_cdf:
            Number(
              data.total_revenue_cdf || 0
            ),

          last_payment_at:
            data.last_payment_at ||
            null,

        });

      }

    } catch (error) {

      console.log(
        "ERREUR DASHBOARD ADMIN :",
        error
      );

    }

  }


  /*
  ==========================================================
  INITIALISATION
  ==========================================================
  */

  async function initialize() {

    try {

      setLoading(true);


      const currentRole =
        await checkRole();


      /*
      ========================================================
      UTILISATEUR NON AUTORISÉ
      ========================================================
      */

      if (
        currentRole !== "admin" &&
        currentRole !== "super_admin"
      ) {

        Alert.alert(
          "Accès refusé",
          "Vous n'avez pas accès à l'administration.",
          [
            {
              text: "OK",
              onPress: () =>
                router.replace(
                  "/(tabs)/home"
                ),
            },
          ]
        );

        return;

      }


      /*
      ========================================================
      STATISTIQUES UNIQUEMENT SUPER ADMIN
      ========================================================
      */

      if (
        currentRole === "super_admin"
      ) {

        await loadStats();

      }

    } catch (error) {

      console.log(
        "ERREUR INITIALISATION ADMIN :",
        error
      );

    } finally {

      setLoading(false);
      setRefreshing(false);

    }

  }


  useEffect(() => {

    initialize();

  }, []);


  /*
  ==========================================================
  ACTUALISER
  ==========================================================
  */

  async function refreshDashboard() {

    setRefreshing(true);

    await initialize();

  }


  /*
  ==========================================================
  FORMATAGE
  ==========================================================
  */

  function formatNumber(
    value: number
  ) {

    return new Intl.NumberFormat(
      "fr-FR"
    ).format(value);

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
  UTILISATEUR NON AUTORISÉ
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

        <Shield
          size={50}
          color="#EF4444"
        />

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
          nécessaires.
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

      style={
        styles.container
      }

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
            refreshDashboard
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
        style={
          styles.header
        }
      >

        <View>

          <Text
            style={
              styles.title
            }
          >
            MarketSev
          </Text>

          <Text
            style={
              styles.subtitle
            }
          >
            {role === "super_admin"
              ? "Dashboard Super Admin"
              : "Espace Administrateur"}
          </Text>

        </View>


        <View
          style={
            styles.adminIcon
          }
        >

          <Shield
            size={24}
            color="#22C55E"
          />

        </View>

      </View>


      {/* ==================================================
          DASHBOARD SUPER ADMIN UNIQUEMENT
      ================================================== */}

      {role === "super_admin" && (

        <>

          {/* UTILISATEURS */}

          <Text
            style={
              styles.sectionTitle
            }
          >
            Utilisateurs
          </Text>


          <View
            style={
              styles.grid
            }
          >

            <StatCard

              icon={
                <Users
                  size={25}
                  color="#22C55E"
                />
              }

              value={
                formatNumber(
                  stats.total_users
                )
              }

              title="Utilisateurs"

            />


            <StatCard

              icon={
                <UserPlus
                  size={25}
                  color="#208AEF"
                />
              }

              value={
                formatNumber(
                  stats.new_users_today
                )
              }

              title="Nouveaux aujourd'hui"

            />

          </View>


          {/* BOUTIQUES */}

          <Text
            style={
              styles.sectionTitle
            }
          >
            Boutiques
          </Text>


          <View
            style={
              styles.grid
            }
          >

            <StatCard

              icon={
                <Store
                  size={25}
                  color="#208AEF"
                />
              }

              value={
                formatNumber(
                  stats.total_stores
                )
              }

              title="Total boutiques"

            />


            <StatCard

              icon={
                <CheckCircle
                  size={25}
                  color="#22C55E"
                />
              }

              value={
                formatNumber(
                  stats.active_stores
                )
              }

              title="Boutiques actives"

            />


            <StatCard

              icon={
                <AlertTriangle
                  size={25}
                  color="#F59E0B"
                />
              }

              value={
                formatNumber(
                  stats.suspended_stores
                )
              }

              title="Boutiques suspendues"

            />

          </View>


          {/* ABONNEMENTS */}

          <Text
            style={
              styles.sectionTitle
            }
          >
            Abonnements
          </Text>


          <View
            style={
              styles.grid
            }
          >

            <StatCard

              icon={
                <CheckCircle
                  size={25}
                  color="#22C55E"
                />
              }

              value={
                formatNumber(
                  stats.active_subscriptions
                )
              }

              title="Actifs"

            />


            <StatCard

              icon={
                <Clock
                  size={25}
                  color="#F59E0B"
                />
              }

              value={
                formatNumber(
                  stats.expired_subscriptions
                )
              }

              title="Expirés"

            />

          </View>


          {/* PAIEMENTS */}

          <Text
            style={
              styles.sectionTitle
            }
          >
            Paiements
          </Text>


          <View
            style={
              styles.grid
            }
          >

            <StatCard

              icon={
                <Clock
                  size={25}
                  color="#F59E0B"
                />
              }

              value={
                formatNumber(
                  stats.pending_payments
                )
              }

              title="En attente"

            />


            <StatCard

              icon={
                <CheckCircle
                  size={25}
                  color="#22C55E"
                />
              }

              value={
                formatNumber(
                  stats.approved_payments
                )
              }

              title="Approuvés"

            />


            <StatCard

              icon={
                <AlertTriangle
                  size={25}
                  color="#EF4444"
                />
              }

              value={
                formatNumber(
                  stats.rejected_payments
                )
              }

              title="Refusés"

            />

          </View>


          {/* PRODUITS */}

          <Text
            style={
              styles.sectionTitle
            }
          >
            Produits
          </Text>


          <View
            style={
              styles.grid
            }
          >

            <StatCard

              icon={
                <Package
                  size={25}
                  color="#208AEF"
                />
              }

              value={
                formatNumber(
                  stats.total_products
                )
              }

              title="Produits"

            />


            <StatCard

              icon={
                <Package
                  size={25}
                  color="#22C55E"
                />
              }

              value={
                formatNumber(
                  stats.active_products
                )
              }

              title="Produits actifs"

            />

          </View>


          {/* REVENUS */}

          <Text
            style={
              styles.sectionTitle
            }
          >
            Revenus
          </Text>


          <View
            style={
              styles.revenueCard
            }
          >

            <View
              style={
                styles.revenueRow
              }
            >

              <DollarSign
                size={24}
                color="#22C55E"
              />

              <View>

                <Text
                  style={
                    styles.revenueLabel
                  }
                >
                  Revenus USD
                </Text>

                <Text
                  style={
                    styles.revenueValue
                  }
                >
                  {formatNumber(
                    stats.total_revenue_usd
                  )}{" "}
                  USD
                </Text>

              </View>

            </View>


            <View
              style={
                styles.separator
              }
            />


            <View
              style={
                styles.revenueRow
              }
            >

              <DollarSign
                size={24}
                color="#208AEF"
              />

              <View>

                <Text
                  style={
                    styles.revenueLabel
                  }
                >
                  Revenus CDF
                </Text>

                <Text
                  style={
                    styles.revenueValue
                  }
                >
                  {formatNumber(
                    stats.total_revenue_cdf
                  )}{" "}
                  CDF
                </Text>

              </View>

            </View>

          </View>

        </>

      )}


      {/* ==================================================
          MENU ADMINISTRATION
      ================================================== */}

      <Text
        style={
          styles.sectionTitle
        }
      >
        Administration
      </Text>


      {/* ==================================================
          1 — UTILISATEURS
      ================================================== */}

      <MenuButton

        icon={
          <Users
            size={24}
            color="#22C55E"
          />
        }

        text="Gestion utilisateurs"

        onPress={() =>
          router.push(
            "/admin/users"
          )
        }

      />


      {/* ==================================================
          2 — BOUTIQUES
      ================================================== */}

      <MenuButton

        icon={
          <Store
            size={24}
            color="#208AEF"
          />
        }

        text="Gestion des boutiques"

        onPress={() =>
          router.push(
            "/admin/merchants"
          )
        }

      />


      {/* ==================================================
          3 — PRODUITS
      ================================================== */}

      <MenuButton

        icon={
          <Package
            size={24}
            color="#F59E0B"
          />
        }

        text="Gestion des produits"

        onPress={() =>
          router.push(
            "/admin/products"
          )
        }

      />


      {/* ==================================================
          4 — CATÉGORIES
      ================================================== */}

      <MenuButton

        icon={
          <Tags
            size={24}
            color="#22C55E"
          />
        }

        text="Gestion des catégories"

        onPress={() =>
          router.push(
            "/admin/categories"
          )
        }

      />


      {/* ==================================================
          5 — NOTIFICATIONS
      ================================================== */}

      <MenuButton

        icon={
          <Bell
            size={24}
            color="#22C55E"
          />
        }

        text="Notifications"

        onPress={() =>
          router.push(
            "/admin/notifications"
          )
        }

      />


      {/* ==================================================
          MENU SUPER ADMIN UNIQUEMENT
      ================================================== */}

      {role === "super_admin" && (

        <>

          {/* PAIEMENTS */}

          <MenuButton

            icon={
              <CreditCard
                size={24}
                color="#EF4444"
              />
            }

            text="Gestion des paiements"

            onPress={() =>
              router.push(
                "/admin/payments"
              )
            }

          />


          {/* STATISTIQUES */}

          <MenuButton

            icon={
              <BarChart3
                size={24}
                color="#22C55E"
              />
            }

            text="Statistiques avancées"

            onPress={() =>
              router.push(
                "/admin/dashboard"
              )
            }

          />


          {/* PARAMÈTRES */}

          <MenuButton

            icon={
              <Settings
                size={24}
                color="#64748B"
              />
            }

            text="Paramètres plateforme"

            onPress={() =>
              router.push(
                "/admin/settings"
              )
            }

          />

        </>

      )}


      {/* ==================================================
          FOOTER
      ================================================== */}

      <Text
        style={
          styles.footer
        }
      >
        MarketSev • Administration
      </Text>

    </ScrollView>

  );

}


/*
============================================================
STAT CARD
============================================================
*/

function StatCard({
  icon,
  title,
  value,
}: any) {

  return (

    <View
      style={
        styles.card
      }
    >

      <View
        style={
          styles.cardIcon
        }
      >

        {icon}

      </View>


      <Text
        style={
          styles.number
        }
      >
        {value}
      </Text>


      <Text
        style={
          styles.cardTitle
        }
      >
        {title}
      </Text>

    </View>

  );

}


/*
============================================================
MENU BUTTON
============================================================
*/

function MenuButton({
  icon,
  text,
  onPress,
}: any) {

  return (

    <TouchableOpacity

      style={
        styles.menu
      }

      onPress={
        onPress
      }

      activeOpacity={
        0.75
      }

    >

      <View
        style={
          styles.menuIcon
        }
      >

        {icon}

      </View>


      <Text
        style={
          styles.menuText
        }
      >
        {text}
      </Text>


      <Text
        style={
          styles.arrow
        }
      >
        ›
      </Text>

    </TouchableOpacity>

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
      backgroundColor: "#F8FAFC",
    },


    content: {
      padding: 20,
      paddingBottom: 40,
    },


    center: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      backgroundColor: "#F8FAFC",
    },


    loadingText: {
      marginTop: 12,
      fontSize: 15,
      color: "#64748B",
    },


    deniedTitle: {
      marginTop: 15,
      fontSize: 22,
      fontWeight: "800",
      color: "#0F172A",
    },


    deniedText: {
      marginTop: 8,
      fontSize: 14,
      color: "#64748B",
    },


    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 28,
    },


    title: {
      fontSize: 30,
      fontWeight: "900",
      color: "#0F172A",
    },


    subtitle: {
      marginTop: 6,
      fontSize: 15,
      color: "#64748B",
    },


    adminIcon: {
      width: 50,
      height: 50,
      borderRadius: 17,
      backgroundColor: "#DCFCE7",
      justifyContent: "center",
      alignItems: "center",
    },


    sectionTitle: {
      fontSize: 19,
      fontWeight: "800",
      color: "#0F172A",
      marginBottom: 12,
      marginTop: 8,
    },


    grid: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: "space-between",
      marginBottom: 15,
    },


    card: {
      width: "48%",
      minHeight: 140,
      backgroundColor: "#FFFFFF",
      borderRadius: 20,
      padding: 18,
      marginBottom: 12,
      justifyContent: "center",
      alignItems: "center",
      shadowColor: "#000",
      shadowOffset: {
        width: 0,
        height: 2,
      },
      shadowOpacity: 0.05,
      shadowRadius: 8,
      elevation: 2,
    },


    cardIcon: {
      width: 48,
      height: 48,
      borderRadius: 15,
      backgroundColor: "#F1F5F9",
      justifyContent: "center",
      alignItems: "center",
    },


    number: {
      fontSize: 28,
      fontWeight: "900",
      color: "#0F172A",
      marginTop: 10,
    },


    cardTitle: {
      marginTop: 5,
      fontSize: 13,
      fontWeight: "700",
      color: "#64748B",
      textAlign: "center",
    },


    revenueCard: {
      backgroundColor: "#FFFFFF",
      borderRadius: 20,
      padding: 20,
      marginBottom: 20,
      shadowColor: "#000",
      shadowOffset: {
        width: 0,
        height: 2,
      },
      shadowOpacity: 0.05,
      shadowRadius: 8,
      elevation: 2,
    },


    revenueRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
    },


    revenueLabel: {
      fontSize: 13,
      color: "#64748B",
      fontWeight: "600",
    },


    revenueValue: {
      marginTop: 4,
      fontSize: 22,
      fontWeight: "900",
      color: "#0F172A",
    },


    separator: {
      height: 1,
      backgroundColor: "#E2E8F0",
      marginVertical: 18,
    },


    menu: {
      minHeight: 65,
      backgroundColor: "#FFFFFF",
      borderRadius: 18,
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 16,
      marginBottom: 12,
      shadowColor: "#000",
      shadowOffset: {
        width: 0,
        height: 1,
      },
      shadowOpacity: 0.04,
      shadowRadius: 5,
      elevation: 1,
    },


    menuIcon: {
      width: 44,
      height: 44,
      borderRadius: 14,
      backgroundColor: "#F1F5F9",
      justifyContent: "center",
      alignItems: "center",
    },


    menuText: {
      marginLeft: 14,
      flex: 1,
      fontSize: 16,
      fontWeight: "700",
      color: "#0F172A",
    },


    arrow: {
      fontSize: 30,
      color: "#CBD5E1",
    },


    footer: {
      textAlign: "center",
      marginTop: 15,
      color: "#94A3B8",
      fontSize: 12,
    },

  });