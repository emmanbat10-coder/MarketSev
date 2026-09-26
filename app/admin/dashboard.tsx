
import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  RefreshControl,
  Pressable,
  Alert,
  Animated,
} from "react-native";

import {
  Users,
  Store,
  CreditCard,
  Clock3,
  DollarSign,
  Package,
  AlertTriangle,
  CheckCircle2,
  Settings,
  ShoppingBag,
  Bell,
  FolderTree,
  FileText,
  ChevronRight,
  ShieldCheck,
  Shield,
  TrendingUp,
  WalletCards,
  CircleAlert,
  ArrowUpRight,
  BarChart3,
  Activity,
  Eye,
} from "lucide-react-native";

import { router } from "expo-router";

import { supabase } from "../../services/supabase";


// ============================================================
// TYPES
// ============================================================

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

  last_payment_at: string | null;
};


// ============================================================
// COLORS
// ============================================================

const COLORS = {
  primary: "#16A34A",
  primaryDark: "#15803D",
  primaryDeep: "#14532D",
  primarySoft: "#F0FDF4",
  primaryLight: "#DCFCE7",

  blue: "#2563EB",
  blueSoft: "#EFF6FF",
  blueLight: "#DBEAFE",

  purple: "#7C3AED",
  purpleSoft: "#F5F3FF",

  orange: "#D97706",
  orangeSoft: "#FFF7ED",
  orangeLight: "#FEF3C7",

  red: "#DC2626",
  redSoft: "#FFF5F5",
  redLight: "#FEE2E2",

  background: "#F3F7F4",
  white: "#FFFFFF",

  text: "#102A1B",
  textDark: "#0F172A",
  secondary: "#64748B",
  muted: "#94A3B8",

  border: "#E2E8F0",
  borderSoft: "#EEF2F3",
};


// ============================================================
// MAIN
// ============================================================

export default function AdminDashboard() {

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [stats, setStats] =
    useState<DashboardStats>({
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
    });


  // ==========================================================
  // ANIMATIONS
  // ==========================================================

  const heroOpacity =
    useRef(new Animated.Value(0)).current;

  const heroTranslate =
    useRef(new Animated.Value(-20)).current;


  const contentOpacity =
    useRef(new Animated.Value(0)).current;


  useEffect(() => {

    loadStats();

    Animated.parallel([

      Animated.timing(
        heroOpacity,
        {
          toValue: 1,
          duration: 550,
          useNativeDriver: true,
        }
      ),

      Animated.timing(
        heroTranslate,
        {
          toValue: 0,
          duration: 550,
          useNativeDriver: true,
        }
      ),

      Animated.timing(
        contentOpacity,
        {
          toValue: 1,
          duration: 700,
          delay: 180,
          useNativeDriver: true,
        }
      ),

    ]).start();

  }, []);


  // ==========================================================
  // LOAD
  // ==========================================================

  async function loadStats() {

    try {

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
          "Impossible de charger les statistiques du dashboard."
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

    }

    catch (error) {

      console.log(
        "ERREUR DASHBOARD :",
        error
      );

      Alert.alert(
        "Erreur",
        "Une erreur est survenue lors du chargement."
      );

    }

    finally {

      setLoading(false);
      setRefreshing(false);

    }

  }


  // ==========================================================
  // REFRESH
  // ==========================================================

  function handleRefresh() {

    setRefreshing(true);

    loadStats();

  }


  // ==========================================================
  // FORMAT
  // ==========================================================

  function formatNumber(
    value: number
  ) {

    return new Intl.NumberFormat(
      "fr-FR"
    ).format(value);

  }


  function formatCompact(
    value: number
  ) {

    if (value >= 1000000) {

      return (
        (value / 1000000)
          .toFixed(1)
          .replace(".", ",")
        + " M"
      );

    }

    if (value >= 1000) {

      return (
        (value / 1000)
          .toFixed(1)
          .replace(".", ",")
        + " K"
      );

    }

    return formatNumber(value);

  }


  // ==========================================================
  // NAVIGATION
  // ==========================================================

  function openPage(
    page:
      | "users"
      | "admins"
      | "merchants"
      | "products"
      | "categories"
      | "notifications"
      | "payments"
      | "settings"
  ) {

    router.push(
      `/admin/${page}` as any
    );

  }


  // ==========================================================
  // ALERT COUNT
  // ==========================================================

  const attentionCount =
    useMemo(() => {

      return (
        stats.pending_payments +
        stats.suspended_stores +
        stats.expired_subscriptions
      );

    }, [
      stats.pending_payments,
      stats.suspended_stores,
      stats.expired_subscriptions,
    ]);


  // ==========================================================
  // LOADING
  // ==========================================================

  if (loading) {

    return (

      <View
        style={
          styles.loadingScreen
        }
      >

        <View
          style={
            styles.loadingLogo
          }
        >

          <ShieldCheck
            size={32}
            color={
              COLORS.primary
            }
          />

        </View>

        <ActivityIndicator
          size="small"
          color={
            COLORS.primary
          }
        />

        <Text
          style={
            styles.loadingText
          }
        >
          Préparation du dashboard...
        </Text>

      </View>

    );

  }


  // ==========================================================
  // RENDER
  // ==========================================================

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
            handleRefresh
          }

          colors={[
            COLORS.primary
          ]}

          tintColor={
            COLORS.primary
          }

        />

      }

    >

      {/* =====================================================
          HERO
      ===================================================== */}

      <Animated.View

        style={[

          styles.hero,

          {
            opacity:
              heroOpacity,

            transform: [
              {
                translateY:
                  heroTranslate,
              },
            ],
          },

        ]}

      >

        <View
          style={
            styles.heroGlowOne
          }
        />

        <View
          style={
            styles.heroGlowTwo
          }
        />


        <View
          style={
            styles.heroContent
          }
        >

          <View
            style={
              styles.heroTop
            }
          >

            <View>

              <View
                style={
                  styles.superAdminBadge
                }
              >

                <ShieldCheck
                  size={13}
                  color={
                    COLORS.white
                  }
                />

                <Text
                  style={
                    styles.superAdminText
                  }
                >
                  SUPER ADMIN
                </Text>

              </View>


              <Text
                style={
                  styles.heroTitle
                }
              >
                Dashboard
              </Text>


              <Text
                style={
                  styles.heroSubtitle
                }
              >
                Vue globale de MarketSev
              </Text>

            </View>


            <View
              style={
                styles.heroIcon
              }
            >

              <Shield
                size={28}
                color={
                  COLORS.white
                }
              />

            </View>

          </View>


          <View
            style={
              styles.heroBottom
            }
          >

            <View>

              <Text
                style={
                  styles.heroMetricLabel
                }
              >
                Activité de la plateforme
              </Text>

              <View
                style={
                  styles.heroMetricRow
                }
              >

                <Activity
                  size={17}
                  color={
                    "#BBF7D0"
                  }
                />

                <Text
                  style={
                    styles.heroMetric
                  }
                >
                  {formatNumber(
                    stats.active_stores
                  )}{" "}
                  boutiques actives
                </Text>

              </View>

            </View>


            <View
              style={
                styles.heroMiniStat
              }
            >

              <Text
                style={
                  styles.heroMiniNumber
                }
              >
                {formatCompact(
                  stats.total_products
                )}
              </Text>

              <Text
                style={
                  styles.heroMiniLabel
                }
              >
                produits
              </Text>

            </View>

          </View>

        </View>

      </Animated.View>


      {/* =====================================================
          ATTENTION
      ===================================================== */}

      <Animated.View
        style={{
          opacity:
            contentOpacity,
        }}
      >

        <Pressable
          onPress={() =>
            openPage("payments")
          }

          style={({ pressed }) => [

            styles.attentionCard,

            pressed &&
              styles.pressed,

          ]}
        >

          <View
            style={
              styles.attentionIcon
            }
          >

            <CircleAlert
              size={22}
              color={
                COLORS.orange
              }
            />

          </View>


          <View
            style={
              styles.attentionContent
            }
          >

            <Text
              style={
                styles.attentionTitle
              }
            >
              {attentionCount > 0
                ? "Éléments nécessitant votre attention"
                : "Tout est sous contrôle"}
            </Text>


            <Text
              style={
                styles.attentionText
              }
            >
              {attentionCount > 0

                ? `${formatNumber(
                    attentionCount
                  )} élément${
                    attentionCount !== 1
                      ? "s"
                      : ""
                  } à vérifier`

                : "Aucune anomalie importante détectée"}

            </Text>

          </View>


          <View
            style={
              styles.attentionArrow
            }
          >

            <ChevronRight
              size={18}
              color={
                COLORS.orange
              }
            />

          </View>

        </Pressable>


        {/* ===================================================
            KPI PRINCIPAUX
        =================================================== */}

        <SectionTitle
          icon={
            <BarChart3
              size={19}
              color={
                COLORS.primary
              }
            />
          }
          title="Vue d'ensemble"
          subtitle="Les indicateurs clés de MarketSev"
        />


        <View
          style={
            styles.kpiGrid
          }
        >

          <KpiCard
            icon={
              <Users
                size={21}
                color={
                  COLORS.blue
                }
              />
            }
            value={
              formatCompact(
                stats.total_users
              )
            }
            label="Utilisateurs"
            subtext={
              `+${formatNumber(
                stats.new_users_today
              )} aujourd'hui`
            }
            background={
              COLORS.blueSoft
            }
            iconBackground={
              COLORS.blueLight
            }
            color={
              COLORS.blue
            }
          />


          <KpiCard
            icon={
              <Store
                size={21}
                color={
                  COLORS.primary
                }
              />
            }
            value={
              formatCompact(
                stats.total_stores
              )
            }
            label="Boutiques"
            subtext={
              `${formatNumber(
                stats.active_stores
              )} actives`
            }
            background={
              COLORS.primarySoft
            }
            iconBackground={
              COLORS.primaryLight
            }
            color={
              COLORS.primary
            }
          />


          <KpiCard
            icon={
              <Package
                size={21}
                color={
                  COLORS.purple
                }
              />
            }
            value={
              formatCompact(
                stats.total_products
              )
            }
            label="Produits"
            subtext={
              `${formatNumber(
                stats.active_products
              )} actifs`
            }
            background={
              COLORS.purpleSoft
            }
            iconBackground={
              "#EDE9FE"
            }
            color={
              COLORS.purple
            }
          />


          <KpiCard
            icon={
              <CreditCard
                size={21}
                color={
                  COLORS.orange
                }
              />
            }
            value={
              formatCompact(
                stats.active_subscriptions
              )
            }
            label="Abonnements"
            subtext={
              `${formatNumber(
                stats.expired_subscriptions
              )} expirés`
            }
            background={
              COLORS.orangeSoft
            }
            iconBackground={
              COLORS.orangeLight
            }
            color={
              COLORS.orange
            }
          />

        </View>


        {/* ===================================================
            ACCÈS RAPIDES
        =================================================== */}

        <SectionTitle
          icon={
            <Settings
              size={19}
              color={
                COLORS.primary
              }
            />
          }
          title="Administration"
          subtitle="Accès rapide aux modules de gestion"
        />


        <View
          style={
            styles.managementGrid
          }
        >

          <ManagementCard
            icon={
              <Users
                size={22}
                color={
                  COLORS.blue
                }
              />
            }
            title="Utilisateurs"
            description="Comptes et activité"
            color={
              COLORS.blue
            }
            background={
              COLORS.blueSoft
            }
            onPress={() =>
              openPage("users")
            }
          />


          <ManagementCard
            icon={
              <Shield
                size={22}
                color={
                  COLORS.purple
                }
              />
            }
            title="Administrateurs"
            description="Gestion des accès"
            color={
              COLORS.purple
            }
            background={
              COLORS.purpleSoft
            }
            onPress={() =>
              openPage("admins")
            }
          />


          <ManagementCard
            icon={
              <Store
                size={22}
                color={
                  COLORS.primary
                }
              />
            }
            title="Boutiques"
            description="Commerçants et boutiques"
            color={
              COLORS.primary
            }
            background={
              COLORS.primarySoft
            }
            onPress={() =>
              openPage("merchants")
            }
          />


          <ManagementCard
            icon={
              <Package
                size={22}
                color={
                  COLORS.blue
                }
              />
            }
            title="Produits"
            description="Catalogue MarketSev"
            color={
              COLORS.blue
            }
            background={
              COLORS.blueSoft
            }
            onPress={() =>
              openPage("products")
            }
          />


          <ManagementCard
            icon={
              <FolderTree
                size={22}
                color={
                  COLORS.purple
                }
              />
            }
            title="Catégories"
            description="Organisation du catalogue"
            color={
              COLORS.purple
            }
            background={
              COLORS.purpleSoft
            }
            onPress={() =>
              openPage("categories")
            }
          />


          <ManagementCard
            icon={
              <CreditCard
                size={22}
                color={
                  COLORS.orange
                }
              />
            }
            title="Paiements"
            description="Validation des paiements"
            color={
              COLORS.orange
            }
            background={
              COLORS.orangeSoft
            }
            badge={
              stats.pending_payments
            }
            onPress={() =>
              openPage("payments")
            }
          />


          <ManagementCard
            icon={
              <Bell
                size={22}
                color={
                  COLORS.red
                }
              />
            }
            title="Notifications"
            description="Messages plateforme"
            color={
              COLORS.red
            }
            background={
              COLORS.redSoft
            }
            onPress={() =>
              openPage("notifications")
            }
          />


          <ManagementCard
            icon={
              <Settings
                size={22}
                color={
                  COLORS.secondary
                }
              />
            }
            title="Paramètres"
            description="Configuration plateforme"
            color={
              COLORS.secondary
            }
            background={
              "#F8FAFC"
            }
            onPress={() =>
              openPage("settings")
            }
          />

        </View>


        {/* ===================================================
            BOUTIQUES & ABONNEMENTS
        =================================================== */}

        <SectionTitle
          icon={
            <Store
              size={19}
              color={
                COLORS.primary
              }
            />
          }
          title="État commercial"
          subtitle="Santé des boutiques et abonnements"
        />


        <View
          style={
            styles.largeCard
          }
        >

          <DashboardRow
            icon={
              <Store
                size={19}
                color={
                  COLORS.primary
                }
              />
            }
            iconBackground={
              COLORS.primaryLight
            }
            title="Boutiques actives"
            value={
              formatNumber(
                stats.active_stores
              )
            }
            detail={
              `${formatNumber(
                stats.total_stores
              )} au total`
            }
          />


          <Divider />


          <DashboardRow
            icon={
              <AlertTriangle
                size={19}
                color={
                  COLORS.orange
                }
              />
            }
            iconBackground={
              COLORS.orangeLight
            }
            title="Boutiques suspendues"
            value={
              formatNumber(
                stats.suspended_stores
              )
            }
            detail={
              "À surveiller"
            }
            danger={
              stats.suspended_stores > 0
            }
          />


          <Divider />


          <DashboardRow
            icon={
              <CheckCircle2
                size={19}
                color={
                  COLORS.primary
                }
              />
            }
            iconBackground={
              COLORS.primaryLight
            }
            title="Abonnements actifs"
            value={
              formatNumber(
                stats.active_subscriptions
              )
            }
            detail={
              "Statut actif"
            }
          />


          <Divider />


          <DashboardRow
            icon={
              <Clock3
                size={19}
                color={
                  COLORS.orange
                }
              />
            }
            iconBackground={
              COLORS.orangeLight
            }
            title="Abonnements expirés"
            value={
              formatNumber(
                stats.expired_subscriptions
              )
            }
            detail={
              "Renouvellement requis"
            }
            danger={
              stats.expired_subscriptions > 0
            }
          />

        </View>


        {/* ===================================================
            PAIEMENTS
        =================================================== */}

        <SectionTitle
          icon={
            <WalletCards
              size={19}
              color={
                COLORS.blue
              }
            />
          }
          title="Paiements"
          subtitle="Suivi des transactions et validations"
        />


        <View
          style={
            styles.paymentGrid
          }
        >

          <PaymentCard
            icon={
              <Clock3
                size={20}
                color={
                  COLORS.orange
                }
              />
            }
            value={
              stats.pending_payments
            }
            label="En attente"
            color={
              COLORS.orange
            }
            background={
              COLORS.orangeSoft
            }
          />


          <PaymentCard
            icon={
              <CheckCircle2
                size={20}
                color={
                  COLORS.primary
                }
              />
            }
            value={
              stats.approved_payments
            }
            label="Approuvés"
            color={
              COLORS.primary
            }
            background={
              COLORS.primarySoft
            }
          />


          <PaymentCard
            icon={
              <AlertTriangle
                size={20}
                color={
                  COLORS.red
                }
              />
            }
            value={
              stats.rejected_payments
            }
            label="Refusés"
            color={
              COLORS.red
            }
            background={
              COLORS.redSoft
            }
          />

        </View>


        {/* ===================================================
            REVENUS
        =================================================== */}

        <SectionTitle
          icon={
            <TrendingUp
              size={19}
              color={
                COLORS.primary
              }
            />
          }
          title="Revenus"
          subtitle="Vue financière de la plateforme"
        />


        <View
          style={
            styles.revenueCard
          }
        >

          <View
            style={
              styles.revenueHeader
            }
          >

            <View>

              <Text
                style={
                  styles.revenueHeaderLabel
                }
              >
                Revenus cumulés
              </Text>

              <Text
                style={
                  styles.revenueHeaderSub
                }
              >
                Toutes les transactions enregistrées
              </Text>

            </View>


            <View
              style={
                styles.revenueHeaderIcon
              }
            >

              <TrendingUp
                size={20}
                color={
                  COLORS.primary
                }
              />

            </View>

          </View>


          <View
            style={
              styles.revenueMain
            }
          >

            <RevenueBlock
              icon={
                <DollarSign
                  size={21}
                  color={
                    COLORS.primary
                  }
                />
              }
              label="Revenus USD"
              value={
                formatNumber(
                  stats.total_revenue_usd
                )
              }
              currency="USD"
              background={
                COLORS.primarySoft
              }
            />


            <View
              style={
                styles.revenueSeparator
              }
            />


            <RevenueBlock
              icon={
                <DollarSign
                  size={21}
                  color={
                    COLORS.blue
                  }
                />
              }
              label="Revenus CDF"
              value={
                formatNumber(
                  stats.total_revenue_cdf
                )
              }
              currency="CDF"
              background={
                COLORS.blueSoft
              }
            />

          </View>

        </View>


        {/* ===================================================
            PRODUITS
        =================================================== */}

        <SectionTitle
          icon={
            <Package
              size={19}
              color={
                COLORS.purple
              }
            />
          }
          title="Catalogue"
          subtitle="État du catalogue produits"
        />


        <View
          style={
            styles.catalogueCard
          }
        >

          <View
            style={
              styles.catalogueTop
            }
          >

            <View
              style={
                styles.catalogueIcon
              }
            >

              <ShoppingBag
                size={23}
                color={
                  COLORS.purple
                }
              />

            </View>


            <View
              style={
                styles.catalogueInfo
              }
            >

              <Text
                style={
                  styles.catalogueValue
                }
              >
                {formatNumber(
                  stats.total_products
                )}
              </Text>

              <Text
                style={
                  styles.catalogueLabel
                }
              >
                produits enregistrés
              </Text>

            </View>


            <View
              style={
                styles.catalogueActive
              }
            >

              <CheckCircle2
                size={15}
                color={
                  COLORS.primary
                }
              />

              <Text
                style={
                  styles.catalogueActiveText
                }
              >
                {formatNumber(
                  stats.active_products
                )} actifs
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
                styles.progressFill,
                {
                  width:
                    stats.total_products > 0
                      ? `${Math.min(
                          100,
                          (
                            stats.active_products /
                            stats.total_products
                          ) * 100
                        )}%`
                      : "0%",
                },
              ]}
            />

          </View>


          <Text
            style={
              styles.progressText
            }
          >
            {stats.total_products > 0

              ? `${Math.round(
                  (
                    stats.active_products /
                    stats.total_products
                  ) * 100
                )}% des produits sont actifs`

              : "Aucun produit enregistré"}

          </Text>

        </View>


        {/* ===================================================
            UTILISATEURS
        =================================================== */}

        <SectionTitle
          icon={
            <Users
              size={19}
              color={
                COLORS.blue
              }
            />
          }
          title="Utilisateurs"
          subtitle="Évolution de la communauté"
        />


        <View
          style={
            styles.usersCard
          }
        >

          <View
            style={
              styles.usersMain
            }
          >

            <View
              style={
                styles.usersIcon
              }
            >

              <Users
                size={22}
                color={
                  COLORS.blue
                }
              />

            </View>


            <View
              style={
                styles.usersInfo
              }
            >

              <Text
                style={
                  styles.usersValue
                }
              >
                {formatNumber(
                  stats.total_users
                )}
              </Text>

              <Text
                style={
                  styles.usersLabel
                }
              >
                utilisateurs enregistrés
              </Text>

            </View>

          </View>


          <View
            style={
              styles.newUsersBadge
            }
          >

            <ArrowUpRight
              size={14}
              color={
                COLORS.primary
              }
            />

            <Text
              style={
                styles.newUsersNumber
              }
            >
              +{formatNumber(
                stats.new_users_today
              )}
            </Text>

            <Text
              style={
                styles.newUsersLabel
              }
            >
              aujourd'hui
            </Text>

          </View>

        </View>


        {/* ===================================================
            DERNIER PAIEMENT
        =================================================== */}

        {stats.last_payment_at && (

          <View
            style={
              styles.lastPayment
            }
          >

            <View
              style={
                styles.lastPaymentIcon
              }
            >

              <FileText
                size={19}
                color={
                  COLORS.blue
                }
              />

            </View>


            <View
              style={
                styles.lastPaymentInfo
              }
            >

              <Text
                style={
                  styles.lastPaymentLabel
                }
              >
                Dernière activité financière
              </Text>

              <Text
                style={
                  styles.lastPaymentDate
                }
              >
                Paiement enregistré le{" "}
                {new Date(
                  stats.last_payment_at
                ).toLocaleDateString(
                  "fr-FR",
                  {
                    day: "2-digit",
                    month: "long",
                    year: "numeric",
                  }
                )}
              </Text>

            </View>


            <Eye
              size={17}
              color={
                COLORS.muted
              }
            />

          </View>

        )}


        {/* ===================================================
            REFRESH
        =================================================== */}

        <Pressable

          style={({ pressed }) => [

            styles.refreshButton,

            pressed &&
              styles.refreshPressed,

          ]}

          onPress={
            handleRefresh
          }

        >

          <Activity
            size={18}
            color={
              COLORS.white
            }
          />

          <Text
            style={
              styles.refreshButtonText
            }
          >
            Actualiser le dashboard
          </Text>

        </Pressable>


        <Text
          style={
            styles.footer
          }
        >
          MarketSev • Centre de contrôle Super Admin
        </Text>

      </Animated.View>

    </ScrollView>

  );

}


// ============================================================
// SECTION TITLE
// ============================================================

function SectionTitle({
  icon,
  title,
  subtitle,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
}) {

  return (

    <View
      style={
        styles.sectionHeader
      }
    >

      <View
        style={
          styles.sectionIcon
        }
      >

        {icon}

      </View>


      <View
        style={
          styles.sectionTitleContent
        }
      >

        <Text
          style={
            styles.sectionTitle
          }
        >
          {title}
        </Text>

        <Text
          style={
            styles.sectionSubtitle
          }
        >
          {subtitle}
        </Text>

      </View>

    </View>

  );

}


// ============================================================
// KPI CARD
// ============================================================

function KpiCard({
  icon,
  value,
  label,
  subtext,
  background,
  iconBackground,
  color,
}: {
  icon: React.ReactNode;
  value: string;
  label: string;
  subtext: string;
  background: string;
  iconBackground: string;
  color: string;
}) {

  return (

    <View
      style={[
        styles.kpiCard,
        {
          backgroundColor:
            background,
        },
      ]}
    >

      <View
        style={[
          styles.kpiIcon,
          {
            backgroundColor:
              iconBackground,
          },
        ]}
      >

        {icon}

      </View>


      <Text
        style={[
          styles.kpiValue,
          {
            color:
              COLORS.textDark,
          },
        ]}
      >
        {value}
      </Text>


      <Text
        style={
          styles.kpiLabel
        }
      >
        {label}
      </Text>


      <Text
        style={[
          styles.kpiSubtext,
          {
            color,
          },
        ]}
      >
        {subtext}
      </Text>

    </View>

  );

}


// ============================================================
// MANAGEMENT CARD
// ============================================================

function ManagementCard({
  icon,
  title,
  description,
  color,
  background,
  badge,
  onPress,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  color: string;
  background: string;
  badge?: number;
  onPress: () => void;
}) {

  return (

    <Pressable

      onPress={
        onPress
      }

      style={({ pressed }) => [

        styles.managementCard,

        pressed &&
          styles.managementPressed,

      ]}

    >

      <View
        style={[
          styles.managementIcon,
          {
            backgroundColor:
              background,
          },
        ]}
      >

        {icon}

      </View>


      <View
        style={
          styles.managementInfo
        }
      >

        <View
          style={
            styles.managementTitleRow
          }
        >

          <Text
            style={
              styles.managementCardTitle
            }
          >
            {title}
          </Text>


          {badge !== undefined &&
            badge > 0 && (

            <View
              style={
                styles.managementBadge
              }
            >

              <Text
                style={
                  styles.managementBadgeText
                }
              >
                {badge}
              </Text>

            </View>

          )}

        </View>


        <Text
          style={
            styles.managementDescription
          }
        >
          {description}
        </Text>

      </View>


      <View
        style={
          styles.managementArrow
        }
      >

        <ChevronRight
          size={17}
          color={
            COLORS.muted
          }
        />

      </View>

    </Pressable>

  );

}


// ============================================================
// DASHBOARD ROW
// ============================================================

function DashboardRow({
  icon,
  iconBackground,
  title,
  value,
  detail,
  danger,
}: {
  icon: React.ReactNode;
  iconBackground: string;
  title: string;
  value: string;
  detail: string;
  danger?: boolean;
}) {

  return (

    <View
      style={
        styles.dashboardRow
      }
    >

      <View
        style={[
          styles.dashboardRowIcon,
          {
            backgroundColor:
              iconBackground,
          },
        ]}
      >

        {icon}

      </View>


      <View
        style={
          styles.dashboardRowInfo
        }
      >

        <Text
          style={
            styles.dashboardRowTitle
          }
        >
          {title}
        </Text>

        <Text
          style={
            styles.dashboardRowDetail
          }
        >
          {detail}
        </Text>

      </View>


      <Text
        style={[
          styles.dashboardRowValue,
          danger &&
            styles.dashboardRowDanger,
        ]}
      >
        {value}
      </Text>

    </View>

  );

}


// ============================================================
// PAYMENT CARD
// ============================================================

function PaymentCard({
  icon,
  value,
  label,
  color,
  background,
}: {
  icon: React.ReactNode;
  value: number;
  label: string;
  color: string;
  background: string;
}) {

  return (

    <View
      style={
        styles.paymentCard
      }
    >

      <View
        style={[
          styles.paymentIcon,
          {
            backgroundColor:
              background,
          },
        ]}
      >

        {icon}

      </View>


      <Text
        style={
          styles.paymentValue
        }
      >
        {formatLocalNumber(
          value
        )}
      </Text>


      <Text
        style={[
          styles.paymentLabel,
          {
            color,
          },
        ]}
      >
        {label}
      </Text>

    </View>

  );

}


// ============================================================
// REVENUE BLOCK
// ============================================================

function RevenueBlock({
  icon,
  label,
  value,
  currency,
  background,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  currency: string;
  background: string;
}) {

  return (

    <View
      style={
        styles.revenueBlock
      }
    >

      <View
        style={[
          styles.revenueIcon,
          {
            backgroundColor:
              background,
          },
        ]}
      >

        {icon}

      </View>


      <Text
        style={
          styles.revenueLabel
        }
      >
        {label}
      </Text>


      <Text
        style={
          styles.revenueValue
        }
      >
        {value}
      </Text>


      <Text
        style={
          styles.revenueCurrency
        }
      >
        {currency}
      </Text>

    </View>

  );

}


// ============================================================
// DIVIDER
// ============================================================

function Divider() {

  return (

    <View
      style={
        styles.divider
      }
    />

  );

}


// ============================================================
// NUMBER HELPER
// ============================================================

function formatLocalNumber(
  value: number
) {

  return new Intl.NumberFormat(
    "fr-FR"
  ).format(value);

}


// ============================================================
// STYLES
// ============================================================

const styles =
  StyleSheet.create({

    container: {
      flex: 1,
      backgroundColor:
        COLORS.background,
    },


    content: {
      paddingHorizontal: 16,
      paddingTop: 10,
      paddingBottom: 45,
    },


    // ========================================================
    // LOADING
    // ========================================================

    loadingScreen: {
      flex: 1,
      justifyContent:
        "center",
      alignItems:
        "center",
      backgroundColor:
        COLORS.background,
    },


    loadingLogo: {
      width: 70,
      height: 70,
      borderRadius: 24,
      backgroundColor:
        COLORS.primaryLight,
      justifyContent:
        "center",
      alignItems:
        "center",
      marginBottom: 18,
    },


    loadingText: {
      marginTop: 12,
      fontSize: 14,
      color:
        COLORS.secondary,
    },


    // ========================================================
    // HERO
    // ========================================================

    hero: {
      minHeight: 245,
      borderRadius: 29,
      overflow: "hidden",
      backgroundColor:
        COLORS.primaryDeep,
      marginBottom: 15,
    },


    heroGlowOne: {
      position: "absolute",
      width: 230,
      height: 230,
      borderRadius: 115,
      right: -95,
      top: -100,
      backgroundColor:
        "rgba(255,255,255,0.07)",
    },


    heroGlowTwo: {
      position: "absolute",
      width: 160,
      height: 160,
      borderRadius: 80,
      left: -80,
      bottom: -100,
      backgroundColor:
        "rgba(255,255,255,0.045)",
    },


    heroContent: {
      flex: 1,
      padding: 22,
      justifyContent:
        "space-between",
    },


    heroTop: {
      flexDirection:
        "row",
      justifyContent:
        "space-between",
      alignItems:
        "flex-start",
    },


    superAdminBadge: {
      alignSelf:
        "flex-start",
      flexDirection:
        "row",
      alignItems:
        "center",
      paddingHorizontal: 9,
      paddingVertical: 5,
      borderRadius: 20,
      backgroundColor:
        "rgba(255,255,255,0.12)",
      borderWidth: 1,
      borderColor:
        "rgba(255,255,255,0.10)",
      marginBottom: 9,
    },


    superAdminText: {
      marginLeft: 5,
      fontSize: 9,
      fontWeight: "900",
      letterSpacing: 1.2,
      color:
        "#BBF7D0",
    },


    heroTitle: {
      fontSize: 32,
      fontWeight: "900",
      color:
        COLORS.white,
      letterSpacing: -0.5,
    },


    heroSubtitle: {
      marginTop: 4,
      fontSize: 13,
      color:
        "#DCFCE7",
    },


    heroIcon: {
      width: 52,
      height: 52,
      borderRadius: 18,
      backgroundColor:
        "rgba(255,255,255,0.12)",
      justifyContent:
        "center",
      alignItems:
        "center",
      borderWidth: 1,
      borderColor:
        "rgba(255,255,255,0.10)",
    },


    heroBottom: {
      flexDirection:
        "row",
      justifyContent:
        "space-between",
      alignItems:
        "flex-end",
      marginTop: 25,
    },


    heroMetricLabel: {
      fontSize: 10,
      color:
        "#BBF7D0",
      marginBottom: 5,
      fontWeight: "700",
    },


    heroMetricRow: {
      flexDirection:
        "row",
      alignItems:
        "center",
    },


    heroMetric: {
      marginLeft: 6,
      fontSize: 13,
      fontWeight: "800",
      color:
        COLORS.white,
    },


    heroMiniStat: {
      alignItems:
        "flex-end",
    },


    heroMiniNumber: {
      fontSize: 22,
      fontWeight: "900",
      color:
        COLORS.white,
    },


    heroMiniLabel: {
      marginTop: 2,
      fontSize: 10,
      color:
        "#BBF7D0",
    },


    // ========================================================
    // ATTENTION
    // ========================================================

    attentionCard: {
      minHeight: 75,
      borderRadius: 19,
      backgroundColor:
        "#FFFDF7",
      borderWidth: 1,
      borderColor:
        "#FDE68A",
      padding: 12,
      flexDirection:
        "row",
      alignItems:
        "center",
      marginBottom: 21,
    },


    attentionIcon: {
      width: 43,
      height: 43,
      borderRadius: 14,
      backgroundColor:
        COLORS.orangeLight,
      justifyContent:
        "center",
      alignItems:
        "center",
    },


    attentionContent: {
      flex: 1,
      marginLeft: 11,
    },


    attentionTitle: {
      fontSize: 13,
      fontWeight: "900",
      color:
        COLORS.textDark,
    },


    attentionText: {
      marginTop: 3,
      fontSize: 11,
      color:
        COLORS.secondary,
    },


    attentionArrow: {
      width: 32,
      height: 32,
      borderRadius: 10,
      backgroundColor:
        COLORS.orangeLight,
      justifyContent:
        "center",
      alignItems:
        "center",
    },


    // ========================================================
    // SECTION
    // ========================================================

    sectionHeader: {
      flexDirection:
        "row",
      alignItems:
        "center",
      marginTop: 3,
      marginBottom: 12,
    },


    sectionIcon: {
      width: 38,
      height: 38,
      borderRadius: 12,
      backgroundColor:
        COLORS.white,
      justifyContent:
        "center",
      alignItems:
        "center",
      borderWidth: 1,
      borderColor:
        COLORS.borderSoft,
    },


    sectionTitleContent: {
      flex: 1,
      marginLeft: 10,
    },


    sectionTitle: {
      fontSize: 18,
      fontWeight: "900",
      color:
        COLORS.textDark,
    },


    sectionSubtitle: {
      marginTop: 2,
      fontSize: 11,
      color:
        COLORS.muted,
    },


    // ========================================================
    // KPI
    // ========================================================

    kpiGrid: {
      flexDirection:
        "row",
      flexWrap:
        "wrap",
      justifyContent:
        "space-between",
      marginBottom: 18,
    },


    kpiCard: {
      width: "48.5%",
      minHeight: 155,
      borderRadius: 21,
      padding: 15,
      marginBottom: 10,
      borderWidth: 1,
      borderColor:
        "rgba(226,232,240,0.65)",
    },


    kpiIcon: {
      width: 40,
      height: 40,
      borderRadius: 13,
      justifyContent:
        "center",
      alignItems:
        "center",
      marginBottom: 12,
    },


    kpiValue: {
      fontSize: 27,
      fontWeight: "900",
    },


    kpiLabel: {
      marginTop: 3,
      fontSize: 12,
      fontWeight: "800",
      color:
        COLORS.secondary,
    },


    kpiSubtext: {
      marginTop: 7,
      fontSize: 10,
      fontWeight: "800",
    },


    // ========================================================
    // MANAGEMENT
    // ========================================================

    managementGrid: {
      marginBottom: 18,
    },


    managementCard: {
      minHeight: 71,
      borderRadius: 18,
      backgroundColor:
        COLORS.white,
      padding: 12,
      flexDirection:
        "row",
      alignItems:
        "center",
      marginBottom: 9,
      borderWidth: 1,
      borderColor:
        COLORS.borderSoft,

      shadowColor:
        "#0F172A",

      shadowOffset: {
        width: 0,
        height: 2,
      },

      shadowOpacity:
        0.035,

      shadowRadius:
        7,

      elevation: 1,
    },


    managementPressed: {
      opacity: 0.75,
      transform: [
        {
          scale: 0.985,
        },
      ],
    },


    managementIcon: {
      width: 46,
      height: 46,
      borderRadius: 15,
      justifyContent:
        "center",
      alignItems:
        "center",
    },


    managementInfo: {
      flex: 1,
      marginLeft: 12,
    },


    managementTitleRow: {
      flexDirection:
        "row",
      alignItems:
        "center",
    },


    managementCardTitle: {
      fontSize: 14,
      fontWeight: "900",
      color:
        COLORS.textDark,
    },


    managementDescription: {
      marginTop: 3,
      fontSize: 11,
      color:
        COLORS.secondary,
    },


    managementBadge: {
      minWidth: 20,
      height: 20,
      borderRadius: 10,
      paddingHorizontal: 5,
      backgroundColor:
        COLORS.redLight,
      justifyContent:
        "center",
      alignItems:
        "center",
      marginLeft: 7,
    },


    managementBadgeText: {
      fontSize: 9,
      fontWeight: "900",
      color:
        COLORS.red,
    },


    managementArrow: {
      width: 30,
      height: 30,
      borderRadius: 9,
      backgroundColor:
        "#F8FAFC",
      justifyContent:
        "center",
      alignItems:
        "center",
    },


    // ========================================================
    // LARGE CARD
    // ========================================================

    largeCard: {
      backgroundColor:
        COLORS.white,
      borderRadius: 21,
      padding: 16,
      marginBottom: 19,
      borderWidth: 1,
      borderColor:
        COLORS.borderSoft,

      shadowColor:
        "#0F172A",

      shadowOffset: {
        width: 0,
        height: 3,
      },

      shadowOpacity:
        0.04,

      shadowRadius:
        9,

      elevation: 2,
    },


    dashboardRow: {
      minHeight: 55,
      flexDirection:
        "row",
      alignItems:
        "center",
    },


    dashboardRowIcon: {
      width: 40,
      height: 40,
      borderRadius: 13,
      justifyContent:
        "center",
      alignItems:
        "center",
    },


    dashboardRowInfo: {
      flex: 1,
      marginLeft: 11,
    },


    dashboardRowTitle: {
      fontSize: 13,
      fontWeight: "800",
      color:
        COLORS.textDark,
    },


    dashboardRowDetail: {
      marginTop: 3,
      fontSize: 10,
      color:
        COLORS.muted,
    },


    dashboardRowValue: {
      fontSize: 17,
      fontWeight: "900",
      color:
        COLORS.textDark,
    },


    dashboardRowDanger: {
      color:
        COLORS.red,
    },


    divider: {
      height: 1,
      backgroundColor:
        COLORS.borderSoft,
      marginVertical: 5,
    },


    // ========================================================
    // PAYMENTS
    // ========================================================

    paymentGrid: {
      flexDirection:
        "row",
      justifyContent:
        "space-between",
      marginBottom: 19,
    },


    paymentCard: {
      width: "31.5%",
      minHeight: 122,
      borderRadius: 18,
      backgroundColor:
        COLORS.white,
      borderWidth: 1,
      borderColor:
        COLORS.borderSoft,
      padding: 12,
      alignItems:
        "center",
      justifyContent:
        "center",
    },


    paymentIcon: {
      width: 38,
      height: 38,
      borderRadius: 12,
      justifyContent:
        "center",
      alignItems:
        "center",
      marginBottom: 8,
    },


    paymentValue: {
      fontSize: 21,
      fontWeight: "900",
      color:
        COLORS.textDark,
    },


    paymentLabel: {
      marginTop: 3,
      fontSize: 9,
      fontWeight: "900",
    },


    // ========================================================
    // REVENUE
    // ========================================================

    revenueCard: {
      backgroundColor:
        COLORS.white,
      borderRadius: 22,
      padding: 17,
      marginBottom: 19,
      borderWidth: 1,
      borderColor:
        COLORS.borderSoft,

      shadowColor:
        "#0F172A",

      shadowOffset: {
        width: 0,
        height: 3,
      },

      shadowOpacity:
        0.04,

      shadowRadius:
        9,

      elevation: 2,
    },


    revenueHeader: {
      flexDirection:
        "row",
      justifyContent:
        "space-between",
      alignItems:
        "center",
      marginBottom: 17,
    },


    revenueHeaderLabel: {
      fontSize: 14,
      fontWeight: "900",
      color:
        COLORS.textDark,
    },


    revenueHeaderSub: {
      marginTop: 3,
      fontSize: 10,
      color:
        COLORS.muted,
    },


    revenueHeaderIcon: {
      width: 40,
      height: 40,
      borderRadius: 13,
      backgroundColor:
        COLORS.primaryLight,
      justifyContent:
        "center",
      alignItems:
        "center",
    },


    revenueMain: {
      flexDirection:
        "row",
      alignItems:
        "stretch",
    },


    revenueBlock: {
      flex: 1,
      alignItems:
        "center",
    },


    revenueIcon: {
      width: 41,
      height: 41,
      borderRadius: 13,
      justifyContent:
        "center",
      alignItems:
        "center",
      marginBottom: 9,
    },


    revenueLabel: {
      fontSize: 10,
      color:
        COLORS.secondary,
      fontWeight:
        "700",
    },


    revenueValue: {
      marginTop: 4,
      fontSize: 22,
      fontWeight: "900",
      color:
        COLORS.textDark,
      textAlign:
        "center",
    },


    revenueCurrency: {
      marginTop: 2,
      fontSize: 9,
      fontWeight: "900",
      color:
        COLORS.muted,
    },


    revenueSeparator: {
      width: 1,
      backgroundColor:
        COLORS.border,
      marginHorizontal: 15,
    },


    // ========================================================
    // CATALOGUE
    // ========================================================

    catalogueCard: {
      backgroundColor:
        COLORS.white,
      borderRadius: 21,
      padding: 17,
      marginBottom: 19,
      borderWidth: 1,
      borderColor:
        COLORS.borderSoft,
    },


    catalogueTop: {
      flexDirection:
        "row",
      alignItems:
        "center",
    },


    catalogueIcon: {
      width: 47,
      height: 47,
      borderRadius: 15,
      backgroundColor:
        "#EDE9FE",
      justifyContent:
        "center",
      alignItems:
        "center",
    },


    catalogueInfo: {
      flex: 1,
      marginLeft: 12,
    },


    catalogueValue: {
      fontSize: 25,
      fontWeight: "900",
      color:
        COLORS.textDark,
    },


    catalogueLabel: {
      marginTop: 1,
      fontSize: 11,
      color:
        COLORS.secondary,
    },


    catalogueActive: {
      flexDirection:
        "row",
      alignItems:
        "center",
      paddingHorizontal: 9,
      paddingVertical: 6,
      borderRadius: 20,
      backgroundColor:
        COLORS.primaryLight,
    },


    catalogueActiveText: {
      marginLeft: 4,
      fontSize: 9,
      fontWeight: "900",
      color:
        COLORS.primaryDark,
    },


    progressTrack: {
      height: 8,
      borderRadius: 10,
      backgroundColor:
        "#E2E8F0",
      overflow:
        "hidden",
      marginTop: 17,
    },


    progressFill: {
      height: "100%",
      borderRadius: 10,
      backgroundColor:
        COLORS.primary,
    },


    progressText: {
      marginTop: 7,
      fontSize: 10,
      color:
        COLORS.secondary,
      fontWeight:
        "600",
    },


    // ========================================================
    // USERS
    // ========================================================

    usersCard: {
      minHeight: 90,
      borderRadius: 21,
      backgroundColor:
        COLORS.white,
      padding: 15,
      marginBottom: 19,
      flexDirection:
        "row",
      alignItems:
        "center",
      justifyContent:
        "space-between",
      borderWidth: 1,
      borderColor:
        COLORS.borderSoft,
    },


    usersMain: {
      flexDirection:
        "row",
      alignItems:
        "center",
      flex: 1,
    },


    usersIcon: {
      width: 47,
      height: 47,
      borderRadius: 15,
      backgroundColor:
        COLORS.blueLight,
      justifyContent:
        "center",
      alignItems:
        "center",
    },


    usersInfo: {
      marginLeft: 12,
    },


    usersValue: {
      fontSize: 24,
      fontWeight: "900",
      color:
        COLORS.textDark,
    },


    usersLabel: {
      marginTop: 2,
      fontSize: 10,
      color:
        COLORS.secondary,
    },


    newUsersBadge: {
      alignItems:
        "flex-end",
      paddingLeft: 10,
    },


    newUsersNumber: {
      fontSize: 15,
      fontWeight: "900",
      color:
        COLORS.primary,
    },


    newUsersLabel: {
      marginTop: 2,
      fontSize: 9,
      color:
        COLORS.muted,
    },


    // ========================================================
    // LAST PAYMENT
    // ========================================================

    lastPayment: {
      minHeight: 70,
      borderRadius: 18,
      backgroundColor:
        COLORS.white,
      borderWidth: 1,
      borderColor:
        COLORS.borderSoft,
      padding: 12,
      flexDirection:
        "row",
      alignItems:
        "center",
      marginBottom: 17,
    },


    lastPaymentIcon: {
      width: 41,
      height: 41,
      borderRadius: 13,
      backgroundColor:
        COLORS.blueSoft,
      justifyContent:
        "center",
      alignItems:
        "center",
    },


    lastPaymentInfo: {
      flex: 1,
      marginLeft: 10,
    },


    lastPaymentLabel: {
      fontSize: 11,
      fontWeight: "900",
      color:
        COLORS.textDark,
    },


    lastPaymentDate: {
      marginTop: 3,
      fontSize: 10,
      color:
        COLORS.secondary,
    },


    // ========================================================
    // REFRESH
    // ========================================================

    refreshButton: {
      height: 49,
      borderRadius: 15,
      backgroundColor:
        COLORS.primary,
      flexDirection:
        "row",
      justifyContent:
        "center",
      alignItems:
        "center",
      marginTop: 2,
    },


    refreshPressed: {
      opacity: 0.78,
      transform: [
        {
          scale: 0.985,
        },
      ],
    },


    refreshButtonText: {
      marginLeft: 8,
      color:
        COLORS.white,
      fontSize: 13,
      fontWeight: "900",
    },


    // ========================================================
    // FOOTER
    // ========================================================

    footer: {
      textAlign:
        "center",
      marginTop: 18,
      fontSize: 10,
      color:
        COLORS.muted,
    },


    // ========================================================
    // COMMON
    // ========================================================

    pressed: {
      opacity: 0.78,
      transform: [
        {
          scale: 0.985,
        },
      ],
    },

  });

