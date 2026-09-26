
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import {
  ArrowLeft,
  Building2,
  Check,
  ChevronRight,
  Eye,
  EyeOff,
  Mail,
  MapPin,
  Phone,
  Plus,
  Search,
  Shield,
  Store,
  User,
  Users,
  X,
} from "lucide-react-native";

import {
  router,
  useFocusEffect,
} from "expo-router";

import {
  supabase,
} from "../../services/supabase";


/*
============================================================
COULEURS
============================================================
*/

const COLORS = {
  green: "#22C55E",
  greenDark: "#15803D",
  greenDeep: "#166534",
  greenLight: "#DCFCE7",
  greenSoft: "#F0FDF4",

  blue: "#208AEF",
  blueLight: "#DBEAFE",

  purple: "#8B5CF6",
  purpleLight: "#EDE9FE",

  orange: "#F59E0B",
  orangeLight: "#FEF3C7",

  red: "#EF4444",
  redLight: "#FEE2E2",

  dark: "#0F172A",
  darkSoft: "#334155",

  gray: "#64748B",
  grayLight: "#94A3B8",

  border: "#E2E8F0",
  background: "#F4F9F6",
  white: "#FFFFFF",
};


/*
============================================================
TYPES
============================================================
*/

type UserRole =
  | "client"
  | "admin"
  | "super_admin"
  | "merchant"
  | string;

type UserProfile = {
  id: string;
  email?: string | null;
  nom?: string | null;
  role?: UserRole | null;
  created_at?: string | null;
};

type UserRoleRow = {
  user_id: string;
  role: string;
};

type StoreRow = {
  id: string;
  user_id: string;
  nom_boutique?: string | null;
  ville?: string | null;
  commune?: string | null;
  quartier?: string | null;
  avenue?: string | null;
  numero_magasin?: string | null;
  whatsapp?: string | null;
};

type UserWithStore = UserProfile & {
  store?: StoreRow | null;
};


/*
============================================================
COMPONENT
============================================================
*/

export default function UsersAdmin() {

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [users, setUsers] =
    useState<UserWithStore[]>([]);

  const [search, setSearch] =
    useState("");

  const [isSuperAdmin, setIsSuperAdmin] =
    useState(false);

  const [selectedUser, setSelectedUser] =
    useState<UserWithStore | null>(null);

  const [detailsVisible, setDetailsVisible] =
    useState(false);

  const [modalVisible, setModalVisible] =
    useState(false);

  const [creating, setCreating] =
    useState(false);

  const [nom, setNom] =
    useState("");

  const [email, setEmail] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);


  /*
  ==========================================================
  VÉRIFIER SUPER ADMIN
  ==========================================================
  */

  async function checkSuperAdmin() {

    try {

      const {
        data: {
          session,
        },
      } =
        await supabase.auth.getSession();


      if (!session?.user?.id) {

        setIsSuperAdmin(false);

        return;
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
          "ERREUR VÉRIFICATION RÔLE :",
          error
        );

        setIsSuperAdmin(false);

        return;
      }


      setIsSuperAdmin(
        data?.role === "super_admin"
      );

    } catch (error) {

      console.log(
        "ERREUR CHECK SUPER ADMIN :",
        error
      );

      setIsSuperAdmin(false);

    }
  }


  /*
  ==========================================================
  CHARGER UTILISATEURS
  ==========================================================
  */

  async function loadUsers(
    showLoader = true
  ) {

    try {

      if (showLoader) {
        setLoading(true);
      }


      /*
      --------------------------------------------------------
      1. PROFILS
      --------------------------------------------------------
      */

      const {
        data: profiles,
        error: profilesError,
      } =
        await supabase
          .from("profiles")
          .select(
            "id,email,nom,role,created_at"
          )
          .order(
            "created_at",
            {
              ascending: false,
            }
          );


      if (profilesError) {

        console.log(
          "ERREUR PROFILES :",
          profilesError
        );

        Alert.alert(
          "Erreur",
          "Impossible de charger les utilisateurs."
        );

        return;
      }


      /*
      --------------------------------------------------------
      2. RÔLES
      --------------------------------------------------------
      */

      const {
        data: roles,
        error: rolesError,
      } =
        await supabase
          .from("roles")
          .select(
            "user_id,role"
          );


      if (rolesError) {

        console.log(
          "ERREUR ROLES :",
          rolesError
        );

      }


      /*
      --------------------------------------------------------
      3. BOUTIQUES
      --------------------------------------------------------
      */

      const {
        data: stores,
        error: storesError,
      } =
        await supabase
          .from("stores")
          .select(
            `
              id,
              user_id,
              nom_boutique,
              ville,
              commune,
              quartier,
              avenue,
              numero_magasin,
              whatsapp
            `
          );


      if (storesError) {

        console.log(
          "ERREUR STORES :",
          storesError
        );

      }


      /*
      --------------------------------------------------------
      MAP DES RÔLES
      --------------------------------------------------------
      */

      const roleMap =
        new Map<string, string>();


      (
        (roles || []) as UserRoleRow[]
      ).forEach(
        (roleRow) => {

          roleMap.set(
            roleRow.user_id,
            roleRow.role
          );

        }
      );


      /*
      --------------------------------------------------------
      MAP DES BOUTIQUES
      --------------------------------------------------------
      */

      const storeMap =
        new Map<string, StoreRow>();


      (
        (stores || []) as StoreRow[]
      ).forEach(
        (store) => {

          if (store.user_id) {

            storeMap.set(
              store.user_id,
              store
            );

          }

        }
      );


      /*
      --------------------------------------------------------
      COMBINER LES DONNÉES
      --------------------------------------------------------
      */

      const combinedUsers =
        (
          (profiles || []) as UserProfile[]
        )
          .map(
            (profile) => {

              const role =
                roleMap.get(
                  profile.id
                ) ||
                profile.role ||
                "client";


              const store =
                storeMap.get(
                  profile.id
                ) ||
                null;


              return {

                ...profile,

                role,

                store,

              };

            }
          )
          /*
          ----------------------------------------------------
          IMPORTANT :
          LE SUPER ADMIN NE DOIT JAMAIS APPARAÎTRE
          ----------------------------------------------------
          */

          .filter(
            (user) =>
              user.role !==
              "super_admin"
          );


      /*
      --------------------------------------------------------
      TRI
      --------------------------------------------------------
      */

      combinedUsers.sort(
        (a, b) => {

          const aHasStore =
            a.store ? 1 : 0;

          const bHasStore =
            b.store ? 1 : 0;


          if (
            aHasStore !==
            bHasStore
          ) {

            return (
              bHasStore -
              aHasStore
            );

          }


          return (
            new Date(
              b.created_at || 0
            ).getTime() -
            new Date(
              a.created_at || 0
            ).getTime()
          );

        }
      );


      setUsers(
        combinedUsers
      );

    } catch (error) {

      console.log(
        "ERREUR CHARGEMENT USERS :",
        error
      );

      Alert.alert(
        "Erreur",
        "Une erreur est survenue pendant le chargement."
      );

    } finally {

      setLoading(false);
      setRefreshing(false);

    }
  }


  /*
  ==========================================================
  INITIALISATION
  ==========================================================
  */

  useEffect(() => {

    checkSuperAdmin();
    loadUsers();

  }, []);


  /*
  ==========================================================
  RECHARGEMENT
  ==========================================================
  */

  useFocusEffect(
    useCallback(() => {

      checkSuperAdmin();
      loadUsers(false);

    }, [])
  );


  /*
  ==========================================================
  ACTUALISER
  ==========================================================
  */

  async function onRefresh() {

    setRefreshing(true);

    await checkSuperAdmin();

    await loadUsers(false);

  }


  /*
  ==========================================================
  RECHERCHE
  ==========================================================
  */

  const filteredUsers =
    useMemo(() => {

      const query =
        search
          .trim()
          .toLowerCase();


      if (!query) {

        return users;

      }


      return users.filter(
        (item) => {

          const name =
            (
              item.nom ||
              ""
            ).toLowerCase();


          const email =
            (
              item.email ||
              ""
            ).toLowerCase();


          const storeName =
            (
              item.store?.nom_boutique ||
              ""
            ).toLowerCase();


          const city =
            (
              item.store?.ville ||
              ""
            ).toLowerCase();


          return (
            name.includes(query) ||
            email.includes(query) ||
            storeName.includes(query) ||
            city.includes(query)
          );

        }
      );

    }, [
      users,
      search,
    ]);


  /*
  ==========================================================
  OUVRIR DÉTAILS
  ==========================================================
  */

  function openUserDetails(
    user: UserWithStore
  ) {

    /*
    Sécurité supplémentaire :
    même si un super_admin arrivait
    accidentellement ici, on ne l'affiche pas.
    */

    if (
      user.role ===
      "super_admin"
    ) {

      return;

    }


    setSelectedUser(
      user
    );

    setDetailsVisible(
      true
    );

  }


  /*
  ==========================================================
  FERMER DÉTAILS
  ==========================================================
  */

  function closeUserDetails() {

    setDetailsVisible(
      false
    );

    setTimeout(() => {

      setSelectedUser(
        null
      );

    }, 250);

  }


  /*
  ==========================================================
  CRÉER ADMIN
  ==========================================================
  */

  function openCreateAdmin() {

    if (!isSuperAdmin) {

      Alert.alert(
        "Accès refusé",
        "Seul le Super Admin peut créer un administrateur."
      );

      return;
    }


    setNom("");
    setEmail("");
    setPassword("");
    setShowPassword(false);

    setModalVisible(true);

  }


  /*
  ==========================================================
  FERMER MODAL
  ==========================================================
  */

  function closeModal() {

    if (creating) {

      return;

    }


    setModalVisible(false);

    setNom("");
    setEmail("");
    setPassword("");
    setShowPassword(false);

  }


  /*
  ==========================================================
  CRÉER ADMIN
  ==========================================================
  */

  async function createAdmin() {

    if (creating) {

      return;

    }


    const cleanNom =
      nom.trim();

    const cleanEmail =
      email.trim().toLowerCase();

    const cleanPassword =
      password;


    if (!cleanNom) {

      Alert.alert(
        "Nom requis",
        "Veuillez entrer le nom complet de l'administrateur."
      );

      return;
    }


    if (!cleanEmail) {

      Alert.alert(
        "Email requis",
        "Veuillez entrer l'adresse email de l'administrateur."
      );

      return;
    }


    if (
      !cleanEmail.includes("@") ||
      !cleanEmail.includes(".")
    ) {

      Alert.alert(
        "Email invalide",
        "Veuillez entrer une adresse email valide."
      );

      return;
    }


    if (
      cleanPassword.length < 6
    ) {

      Alert.alert(
        "Mot de passe trop court",
        "Le mot de passe doit contenir au moins 6 caractères."
      );

      return;
    }


    try {

      setCreating(true);


      const {
        data,
        error,
      } =
        await supabase.functions.invoke(
          "create-admin",
          {
            body: {
              nom:
                cleanNom,

              email:
                cleanEmail,

              password:
                cleanPassword,
            },
          }
        );


      if (error) {

        console.log(
          "ERREUR CREATE ADMIN :",
          error
        );

        Alert.alert(
          "Erreur",
          error.message ||
            "Impossible de créer l'administrateur."
        );

        return;
      }


      if (
        !data?.success
      ) {

        Alert.alert(
          "Erreur",
          data?.message ||
            "Impossible de créer l'administrateur."
        );

        return;
      }


      setModalVisible(false);

      setNom("");
      setEmail("");
      setPassword("");
      setShowPassword(false);


      await loadUsers(false);


      Alert.alert(
        "Administrateur créé",
        `Le compte de ${cleanNom} a été créé avec succès.\n\nEmail : ${cleanEmail}\nMot de passe : ${cleanPassword}\n\nCommuniquez ces identifiants à l'administrateur.`,
        [
          {
            text: "OK",
          },
        ]
      );


    } catch (error) {

      console.log(
        "ERREUR CREATE ADMIN :",
        error
      );

      Alert.alert(
        "Erreur",
        "Une erreur est survenue pendant la création du compte."
      );

    } finally {

      setCreating(false);

    }

  }


  /*
  ==========================================================
  LABEL RÔLE
  ==========================================================
  */

  function getRoleLabel(
    role?: string | null
  ) {

    if (
      role ===
      "super_admin"
    ) {

      return "Super Admin";

    }


    if (
      role ===
      "admin"
    ) {

      return "Administrateur";

    }


    if (
      role ===
      "merchant"
    ) {

      return "Commerçant";

    }


    if (
      role ===
      "client"
    ) {

      return "Client";

    }


    return role ||
      "Utilisateur";

  }


  /*
  ==========================================================
  STYLE RÔLE
  ==========================================================
  */

  function getRoleStyle(
    role?: string | null
  ) {

    if (
      role ===
      "admin"
    ) {

      return {
        badge:
          styles.adminBadge,

        text:
          styles.adminText,
      };

    }


    if (
      role ===
      "merchant"
    ) {

      return {
        badge:
          styles.merchantBadge,

        text:
          styles.merchantText,
      };

    }


    return {
      badge:
        styles.clientBadge,

      text:
        styles.clientText,
    };

  }


  /*
  ==========================================================
  RENDRE UTILISATEUR
  ==========================================================
  */

  function renderUser({
    item,
  }: {
    item: UserWithStore;
  }) {

    /*
    Protection supplémentaire.
    */

    if (
      item.role ===
      "super_admin"
    ) {

      return null;

    }


    const role =
      item.role ||
      "client";


    const roleStyle =
      getRoleStyle(
        role
      );


    const hasStore =
      !!item.store;


    return (

      <TouchableOpacity
        style={
          styles.card
        }
        activeOpacity={
          0.88
        }
        onPress={() =>
          openUserDetails(
            item
          )
        }
      >

        {/* =================================================
            BANDE VERTE
        ================================================= */}

        <View
          style={
            styles.cardGreenLine
          }
        />


        {/* =================================================
            HEADER UTILISATEUR
        ================================================= */}

        <View
          style={
            styles.userHeader
          }
        >

          <View
            style={[
              styles.avatar,
              hasStore
                ? styles.avatarBlue
                : styles.avatarGreen,
            ]}
          >

            {role ===
            "admin" ? (

              <Shield
                size={23}
                color={
                  COLORS.greenDark
                }
              />

            ) : role ===
              "merchant" ||
              hasStore ? (

              <Store
                size={23}
                color={
                  COLORS.blue
                }
              />

            ) : (

              <User
                size={23}
                color={
                  COLORS.greenDark
                }
              />

            )}

          </View>


          <View
            style={
              styles.userInfo
            }
          >

            <Text
              style={
                styles.name
              }
              numberOfLines={1}
            >
              {item.nom ||
                "Utilisateur"}
            </Text>


            <View
              style={
                styles.emailRow
              }
            >

              <Mail
                size={12}
                color={
                  COLORS.grayLight
                }
              />

              <Text
                style={
                  styles.emailText
                }
                numberOfLines={1}
              >
                {item.email ||
                  "Email non renseigné"}
              </Text>

            </View>

          </View>


          <View
            style={
              styles.chevronBox
            }
          >

            <ChevronRight
              size={18}
              color={
                COLORS.greenDark
              }
            />

          </View>

        </View>


        {/* =================================================
            SÉPARATEUR
        ================================================= */}

        <View
          style={
            styles.separator
          }
        />


        {/* =================================================
            RÔLE
        ================================================= */}

        <View
          style={
            styles.infoRow
          }
        >

          <View
            style={
              styles.infoLabelRow
            }
          >

            <Shield
              size={14}
              color={
                COLORS.grayLight
              }
            />

            <Text
              style={
                styles.label
              }
            >
              Rôle
            </Text>

          </View>


          <View
            style={[
              styles.roleBadge,
              roleStyle.badge,
            ]}
          >

            <Text
              style={[
                styles.roleText,
                roleStyle.text,
              ]}
            >
              {getRoleLabel(
                role
              )}
            </Text>

          </View>

        </View>


        {/* =================================================
            BOUTIQUE
        ================================================= */}

        {hasStore ? (

          <View
            style={
              styles.storePreview
            }
          >

            <View
              style={
                styles.storePreviewIcon
              }
            >

              <Store
                size={18}
                color={
                  COLORS.blue
                }
              />

            </View>


            <View
              style={
                styles.storePreviewInfo
              }
            >

              <Text
                style={
                  styles.storePreviewTitle
                }
                numberOfLines={1}
              >
                {item.store?.nom_boutique ||
                  "Boutique sans nom"}
              </Text>


              <View
                style={
                  styles.locationRow
                }
              >

                <MapPin
                  size={11}
                  color={
                    COLORS.grayLight
                  }
                />

                <Text
                  style={
                    styles.storePreviewAddress
                  }
                  numberOfLines={1}
                >
                  {item.store?.ville ||
                    "Ville non renseignée"}
                </Text>

              </View>

            </View>


            <View
              style={
                styles.viewButton
              }
            >

              <Text
                style={
                  styles.viewText
                }
              >
                Voir
              </Text>

              <ChevronRight
                size={14}
                color={
                  COLORS.blue
                }
              />

            </View>

          </View>

        ) : (

          <View
            style={
              styles.noStoreBox
            }
          >

            <View
              style={
                styles.noStoreIcon
              }
            >

              <Building2
                size={15}
                color={
                  COLORS.grayLight
                }
              />

            </View>


            <Text
              style={
                styles.noStoreText
              }
            >
              Aucune boutique enregistrée
            </Text>

          </View>

        )}

      </TouchableOpacity>
    );

  }


  /*
  ==========================================================
  LOADING
  ==========================================================
  */

  if (
    loading &&
    users.length === 0
  ) {

    return (

      <View
        style={
          styles.center
        }
      >

        <View
          style={
            styles.loadingCircle
          }
        >

          <ActivityIndicator
            size="large"
            color={
              COLORS.green
            }
          />

        </View>


        <Text
          style={
            styles.loadingTitle
          }
        >
          MarketSev
        </Text>


        <Text
          style={
            styles.loadingText
          }
        >
          Chargement des utilisateurs...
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

    <View
      style={
        styles.container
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

        <View
          style={
            styles.headerTop
          }
        >

          <TouchableOpacity
            style={
              styles.backButton
            }
            onPress={() =>
              router.back()
            }
            activeOpacity={
              0.75
            }
          >

            <ArrowLeft
              size={21}
              color={
                COLORS.dark
              }
            />

          </TouchableOpacity>


          <View
            style={
              styles.headerText
            }
          >

            <Text
              style={
                styles.title
              }
            >
              Utilisateurs
            </Text>


            <Text
              style={
                styles.subtitle
              }
            >
              Gérez les comptes MarketSev
            </Text>

          </View>


          {isSuperAdmin && (

            <TouchableOpacity
              style={
                styles.addButton
              }
              onPress={
                openCreateAdmin
              }
              activeOpacity={
                0.8
              }
            >

              <Plus
                size={21}
                color={
                  COLORS.white
                }
              />

            </TouchableOpacity>

          )}

        </View>


        {/* =================================================
            ACCENT VERT
        ================================================= */}

        <View
          style={
            styles.headerAccent
          }
        >

          <View
            style={
              styles.headerAccentMain
            }
          />

          <View
            style={
              styles.headerAccentSmall
            }
          />

        </View>

      </View>


      {/* ==================================================
          LISTE
      ================================================== */}

      <FlatList

        data={
          filteredUsers
        }

        keyExtractor={(
          item
        ) =>
          String(
            item.id
          )
        }

        renderItem={
          renderUser
        }

        showsVerticalScrollIndicator={
          false
        }

        contentContainerStyle={
          styles.list
        }

        refreshControl={

          <RefreshControl
            refreshing={
              refreshing
            }
            onRefresh={
              onRefresh
            }
            colors={[
              COLORS.green,
            ]}
            tintColor={
              COLORS.green
            }
          />

        }

        ListHeaderComponent={

          <View>

            {/* =================================================
                BLOC INTRODUCTION
            ================================================= */}

            <View
              style={
                styles.heroBox
              }
            >

              <View
                style={
                  styles.heroIcon
                }
              >

                <Users
                  size={24}
                  color={
                    COLORS.greenDark
                  }
                />

              </View>


              <View
                style={
                  styles.heroText
                }
              >

                <Text
                  style={
                    styles.heroTitle
                  }
                >
                  Gestion des utilisateurs
                </Text>


                <Text
                  style={
                    styles.heroSubtitle
                  }
                >
                  Consultez les comptes, rôles et boutiques enregistrés.
                </Text>

              </View>

            </View>


            {/* =================================================
                STATISTIQUES
            ================================================= */}

            <View
              style={
                styles.statsContainer
              }
            >

              {/* UTILISATEURS */}

              <View
                style={
                  styles.statCard
                }
              >

                <View
                  style={[
                    styles.statIcon,
                    styles.statIconGreen,
                  ]}
                >

                  <Users
                    size={19}
                    color={
                      COLORS.greenDark
                    }
                  />

                </View>


                <Text
                  style={
                    styles.statNumber
                  }
                >
                  {users.length}
                </Text>


                <Text
                  style={
                    styles.statLabel
                  }
                >
                  Utilisateurs
                </Text>

              </View>


              {/* BOUTIQUES */}

              <View
                style={
                  styles.statCard
                }
              >

                <View
                  style={[
                    styles.statIcon,
                    styles.statIconBlue,
                  ]}
                >

                  <Store
                    size={19}
                    color={
                      COLORS.blue
                    }
                  />

                </View>


                <Text
                  style={
                    styles.statNumber
                  }
                >
                  {
                    users.filter(
                      user =>
                        !!user.store
                    ).length
                  }
                </Text>


                <Text
                  style={
                    styles.statLabel
                  }
                >
                  Boutiques
                </Text>

              </View>


              {/* ADMINS */}

              <View
                style={
                  styles.statCard
                }
              >

                <View
                  style={[
                    styles.statIcon,
                    styles.statIconPurple,
                  ]}
                >

                  <Shield
                    size={19}
                    color={
                      COLORS.purple
                    }
                  />

                </View>


                <Text
                  style={
                    styles.statNumber
                  }
                >
                  {
                    users.filter(
                      user =>
                        user.role ===
                        "admin"
                    ).length
                  }
                </Text>


                <Text
                  style={
                    styles.statLabel
                  }
                >
                  Admins
                </Text>

              </View>

            </View>


            {/* =================================================
                RECHERCHE
            ================================================= */}

            <View
              style={
                styles.searchContainer
              }
            >

              <View
                style={
                  styles.searchIconBox
                }
              >

                <Search
                  size={19}
                  color={
                    COLORS.greenDark
                  }
                />

              </View>


              <TextInput
                style={
                  styles.searchInput
                }
                placeholder="Rechercher un nom, email, boutique..."
                placeholderTextColor={
                  COLORS.grayLight
                }
                value={
                  search
                }
                onChangeText={
                  setSearch
                }
                autoCapitalize="none"
                autoCorrect={
                  false
              }
              />


              {search.length >
                0 && (

                <TouchableOpacity
                  onPress={() =>
                    setSearch("")
                  }
                  style={
                    styles.clearSearch
                  }
                  activeOpacity={
                    0.7
                  }
                >

                  <X
                    size={17}
                    color={
                      COLORS.gray
                    }
                  />

                </TouchableOpacity>

              )}

            </View>


            {/* =================================================
                TITRE RÉSULTATS
            ================================================= */}

            <View
              style={
                styles.resultsHeader
              }
            >

              <View>

                <Text
                  style={
                    styles.resultsTitle
                  }
                >
                  {search
                    ? "Résultats"
                    : "Tous les utilisateurs"}
                </Text>


                <Text
                  style={
                    styles.resultsSubtitle
                  }
                >
                  {filteredUsers.length}{" "}
                  utilisateur
                  {filteredUsers.length >
                  1
                    ? "s"
                    : ""}
                </Text>

              </View>


              {search.length >
                0 && (

                <View
                  style={
                    styles.searchBadge
                  }
                >

                  <View
                    style={
                      styles.activeDot
                    }
                  />

                  <Text
                    style={
                      styles.searchBadgeText
                    }
                  >
                    Recherche active
                  </Text>

                </View>

              )}

            </View>

          </View>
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

              <Search
                size={34}
                color={
                  COLORS.green
                }
              />

            </View>


            <Text
              style={
                styles.emptyTitle
              }
            >
              Aucun résultat
            </Text>


            <Text
              style={
                styles.emptyText
              }
            >
              Aucun utilisateur ou commerçant ne correspond à votre recherche.
            </Text>


            {search.length >
              0 && (

              <TouchableOpacity
                style={
                  styles.resetButton
                }
                onPress={() =>
                  setSearch("")
                }
                activeOpacity={
                  0.8
                }
              >

                <X
                  size={16}
                  color={
                    COLORS.white
                  }
                />

                <Text
                  style={
                    styles.resetButtonText
                  }
                >
                  Effacer la recherche
                </Text>

              </TouchableOpacity>

            )}

          </View>

        }

      />


      {/* ==================================================
          MODAL DÉTAILS
      ================================================== */}

      <Modal
        visible={
          detailsVisible
        }
        transparent
        animationType="slide"
        onRequestClose={
          closeUserDetails
        }
      >

        <View
          style={
            styles.detailsOverlay
          }
        >

          <View
            style={
              styles.detailsModal
            }
          >

            {/* =================================================
                HEADER DÉTAIL
            ================================================= */}

            <View
              style={
                styles.detailsHeader
              }
            >

              <View
                style={
                  styles.detailsHeaderInfo
                }
              >

                <View
                  style={
                    styles.detailsAvatar
                  }
                >

                  {selectedUser?.role ===
                    "admin" ? (

                    <Shield
                      size={24}
                      color={
                        COLORS.greenDark
                      }
                    />

                  ) : selectedUser?.store ? (

                    <Store
                      size={24}
                      color={
                        COLORS.blue
                      }
                    />

                  ) : (

                    <User
                      size={24}
                      color={
                        COLORS.greenDark
                      }
                    />

                  )}

                </View>


                <View
                  style={
                    styles.detailsHeaderText
                  }
                >

                  <Text
                    style={
                      styles.detailsTitle
                    }
                    numberOfLines={1}
                  >
                    {selectedUser?.nom ||
                      "Utilisateur"}
                  </Text>


                  <View
                    style={
                      styles.detailsRoleRow
                    }
                  >

                    <View
                      style={
                        styles.onlineDot
                      }
                    />

                    <Text
                      style={
                        styles.detailsSubtitle
                      }
                    >
                      {getRoleLabel(
                        selectedUser?.role
                      )}
                    </Text>

                  </View>

                </View>

              </View>


              <TouchableOpacity
                style={
                  styles.closeDetailsButton
                }
                onPress={
                  closeUserDetails
                }
                activeOpacity={
                  0.75
                }
              >

                <X
                  size={20}
                  color={
                    COLORS.gray
                  }
                />

              </TouchableOpacity>

            </View>


            {/* =================================================
                CONTENU
            ================================================= */}

            <FlatList
              data={[
                "details",
              ]}
              keyExtractor={
                item => item
              }
              showsVerticalScrollIndicator={
                false
              }
              renderItem={() => (

                <View
                  style={
                    styles.detailsContent
                  }
                >

                  {/* =================================================
                      INFORMATIONS COMPTE
                  ================================================= */}

                  <View
                    style={
                      styles.detailSection
                    }
                  >

                    <View
                      style={
                        styles.sectionHeader
                      }
                    >

                      <View
                        style={
                          styles.sectionHeaderIcon
                        }
                      >

                        <User
                          size={17}
                          color={
                            COLORS.greenDark
                          }
                        />

                      </View>


                      <View>

                        <Text
                          style={
                            styles.detailSectionTitle
                          }
                        >
                          Informations du compte
                        </Text>


                        <Text
                          style={
                            styles.detailSectionSubtitle
                          }
                        >
                          Données de l'utilisateur
                        </Text>

                      </View>

                    </View>


                    <DetailRow
                      icon={
                        <User
                          size={18}
                          color={
                            COLORS.greenDark
                          }
                        />
                      }
                      label="Nom"
                      value={
                        selectedUser?.nom ||
                        "Non renseigné"
                      }
                    />


                    <DetailRow
                      icon={
                        <Mail
                          size={18}
                          color={
                            COLORS.blue
                          }
                        />
                      }
                      label="Email"
                      value={
                        selectedUser?.email ||
                        "Non renseigné"
                      }
                    />


                    <DetailRow
                      icon={
                        <Shield
                          size={18}
                          color={
                            COLORS.purple
                          }
                        />
                      }
                      label="Rôle"
                      value={
                        getRoleLabel(
                          selectedUser?.role
                        )
                      }
                    />


                    <DetailRow
                      icon={
                        <Check
                          size={18}
                          color={
                            COLORS.green
                          }
                        />
                      }
                      label="Compte créé le"
                      value={
                        selectedUser?.created_at
                          ? new Date(
                              selectedUser.created_at
                            ).toLocaleDateString(
                              "fr-FR"
                            )
                          : "Non renseigné"
                      }
                    />

                  </View>


                  {/* =================================================
                      BOUTIQUE
                  ================================================= */}

                  {selectedUser?.store ? (

                    <View
                      style={
                        styles.storeDetailCard
                      }
                    >

                      <View
                        style={
                          styles.storeDetailHeader
                        }
                      >

                        <View
                          style={
                            styles.storeDetailIcon
                          }
                        >

                          <Store
                            size={21}
                            color={
                              COLORS.blue
                            }
                          />

                        </View>


                        <View
                          style={
                            styles.storeDetailHeaderText
                          }
                        >

                          <Text
                            style={
                              styles.storeDetailTitle
                            }
                          >
                            Informations de la boutique
                          </Text>


                          <Text
                            style={
                              styles.storeDetailSubtitle
                            }
                          >
                            Boutique du commerçant
                          </Text>

                        </View>

                      </View>


                      <View
                        style={
                          styles.storeNameBox
                        }
                      >

                        <Text
                          style={
                            styles.storeNameLabel
                          }
                        >
                          NOM DE LA BOUTIQUE
                        </Text>


                        <Text
                          style={
                            styles.storeName
                          }
                          numberOfLines={2}
                        >
                          {selectedUser.store
                            .nom_boutique ||
                            "Boutique sans nom"}
                        </Text>

                      </View>


                      <DetailRow
                        icon={
                          <MapPin
                            size={18}
                            color={
                              COLORS.red
                            }
                          />
                        }
                        label="Ville"
                        value={
                          selectedUser.store
                            .ville ||
                          "Non renseignée"
                        }
                      />


                      <DetailRow
                        icon={
                          <MapPin
                            size={18}
                            color={
                              COLORS.orange
                            }
                          />
                        }
                        label="Commune"
                        value={
                          selectedUser.store
                            .commune ||
                          "Non renseignée"
                        }
                      />


                      <DetailRow
                        icon={
                          <MapPin
                            size={18}
                            color={
                              COLORS.purple
                            }
                          />
                        }
                        label="Quartier"
                        value={
                          selectedUser.store
                            .quartier ||
                          "Non renseigné"
                        }
                      />


                      <DetailRow
                        icon={
                          <MapPin
                            size={18}
                            color={
                              COLORS.green
                            }
                          />
                        }
                        label="Avenue"
                        value={
                          selectedUser.store
                            .avenue ||
                          "Non renseignée"
                        }
                      />


                      <DetailRow
                        icon={
                          <Building2
                            size={18}
                            color={
                              COLORS.blue
                            }
                          />
                        }
                        label="Numéro du magasin"
                        value={
                          selectedUser.store
                            .numero_magasin ||
                          "Non renseigné"
                        }
                      />


                      <DetailRow
                        icon={
                          <Phone
                            size={18}
                            color={
                              COLORS.greenDark
                            }
                        />
                        }
                        label="WhatsApp"
                        value={
                          selectedUser.store
                            .whatsapp ||
                          "Non renseigné"
                        }
                      />

                    </View>

                  ) : (

                    <View
                      style={
                        styles.noStoreDetail
                      }
                    >

                      <View
                        style={
                          styles.noStoreDetailIcon
                        }
                      >

                        <Store
                          size={28}
                          color={
                            COLORS.green
                          }
                        />

                      </View>


                      <Text
                        style={
                          styles.noStoreDetailTitle
                        }
                      >
                        Aucune boutique
                      </Text>


                      <Text
                        style={
                          styles.noStoreDetailText
                        }
                      >
                        Cet utilisateur n'a pas encore créé de boutique.
                      </Text>

                    </View>

                  )}


                  {/* =================================================
                      ID
                  ================================================= */}

                  <View
                    style={
                      styles.idBox
                    }
                  >

                    <Text
                      style={
                        styles.idLabel
                      }
                    >
                      IDENTIFIANT UTILISATEUR
                    </Text>


                    <Text
                      style={
                        styles.idValue
                      }
                      numberOfLines={2}
                    >
                      {selectedUser?.id ||
                        "-"}
                    </Text>

                  </View>

                </View>

              )}
            />

          </View>

        </View>

      </Modal>


      {/* ==================================================
          MODAL CRÉATION ADMIN
      ================================================== */}

      <Modal
        visible={
          modalVisible
        }
        transparent
        animationType="fade"
        onRequestClose={
          closeModal
        }
      >

        <KeyboardAvoidingView
          style={
            styles.modalOverlay
          }
          behavior={
            Platform.OS === "ios"
              ? "padding"
              : undefined
          }
        >

          <View
            style={
              styles.modal
            }
          >

            {/* =================================================
                BANDE SUPÉRIEURE
            ================================================= */}

            <View
              style={
                styles.modalTopLine
              }
            />


            {/* =================================================
                HEADER
            ================================================= */}

            <View
              style={
                styles.modalHeader
              }
            >

              <View
                style={
                  styles.modalHeaderIcon
                }
              >

                <Shield
                  size={22}
                  color={
                    COLORS.greenDark
                  }
                />

              </View>


              <View
                style={
                  styles.modalHeaderText
                }
              >

                <Text
                  style={
                    styles.modalTitle
                  }
                >
                  Créer un administrateur
                </Text>


                <Text
                  style={
                    styles.modalSubtitle
                  }
                >
                  Ajoutez un nouveau membre à l'équipe.
                </Text>

              </View>


              <TouchableOpacity
                style={
                  styles.closeButton
                }
                onPress={
                  closeModal
                }
                disabled={
                  creating
                }
                activeOpacity={
                  0.75
                }
              >

                <X
                  size={19}
                  color={
                    COLORS.gray
                  }
                />

              </TouchableOpacity>

            </View>


            {/* =================================================
                NOM
            ================================================= */}

            <Text
              style={
                styles.inputLabel
              }
            >
              Nom complet
            </Text>


            <View
              style={
                styles.inputContainer
              }
            >

              <User
                size={18}
                color={
                  COLORS.grayLight
                }
              />


              <TextInput
                style={
                  styles.input
                }
                placeholder="Ex. Jean Dupont"
                placeholderTextColor={
                  COLORS.grayLight
                }
                value={
                  nom
                }
                onChangeText={
                  setNom
                }
                editable={
                  !creating
                }
                autoCapitalize="words"
              />

            </View>


            {/* =================================================
                EMAIL
            ================================================= */}

            <Text
              style={
                styles.inputLabel
              }
            >
              Adresse email
            </Text>


            <View
              style={
                styles.inputContainer
              }
            >

              <Mail
                size={18}
                color={
                  COLORS.grayLight
                }
              />


              <TextInput
                style={
                  styles.input
                }
                placeholder="admin@market-rdc.com"
                placeholderTextColor={
                  COLORS.grayLight
                }
                value={
                  email
                }
                onChangeText={
                  setEmail
                }
                editable={
                  !creating
                }
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={
                  false
                }
              />

            </View>


            {/* =================================================
                MOT DE PASSE
            ================================================= */}

            <Text
              style={
                styles.inputLabel
              }
            >
              Mot de passe
            </Text>


            <View
              style={
                styles.passwordContainer
              }
            >

              <Shield
                size={18}
                color={
                  COLORS.grayLight
                }
              />


              <TextInput
                style={
                  styles.passwordInput
                }
                placeholder="Minimum 6 caractères"
                placeholderTextColor={
                  COLORS.grayLight
                }
                value={
                  password
                }
                onChangeText={
                  setPassword
                }
                editable={
                  !creating
                }
                secureTextEntry={
                  !showPassword
                }
                autoCapitalize="none"
                autoCorrect={
                  false
                }
              />


              <TouchableOpacity
                style={
                  styles.passwordEye
                }
                onPress={() =>
                  setShowPassword(
                    !showPassword
                  )
                }
                disabled={
                  creating
                }
                activeOpacity={
                  0.7
                }
              >

                {showPassword ? (

                  <EyeOff
                    size={21}
                    color={
                      COLORS.gray
                    }
                  />

                ) : (

                  <Eye
                    size={21}
                    color={
                      COLORS.gray
                    }
                  />

                )}

              </TouchableOpacity>

            </View>


            {/* =================================================
                INFO
            ================================================= */}

            <View
              style={
                styles.infoBox
              }
            >

              <View
                style={
                  styles.infoIcon
                }
              >

                <Shield
                  size={17}
                  color={
                    COLORS.greenDark
                  }
                />

              </View>


              <Text
                style={
                  styles.infoText
                }
              >
                Le compte sera créé automatiquement avec le rôle « Administrateur ».
              </Text>

            </View>


            {/* =================================================
                ACTIONS
            ================================================= */}

            <View
              style={
                styles.actions
              }
            >

              <TouchableOpacity
                style={
                  styles.cancelButton
                }
                onPress={
                  closeModal
                }
                disabled={
                  creating
                }
                activeOpacity={
                  0.8
                }
              >

                <Text
                  style={
                    styles.cancelText
                  }
                >
                  Annuler
                </Text>

              </TouchableOpacity>


              <TouchableOpacity
                style={
                  styles.createButton
                }
                onPress={
                  createAdmin
                }
                disabled={
                  creating
                }
                activeOpacity={
                  0.85
                }
              >

                {creating ? (

                  <ActivityIndicator
                    size="small"
                    color={
                      COLORS.white
                    }
                  />

                ) : (

                  <>

                    <Check
                      size={18}
                      color={
                        COLORS.white
                      }
                    />

                    <Text
                      style={
                        styles.createText
                      }
                    >
                      Créer le compte
                    </Text>

                  </>

                )}

              </TouchableOpacity>

            </View>

          </View>

        </KeyboardAvoidingView>

      </Modal>

    </View>
  );
}


/*
============================================================
LIGNE DÉTAIL
============================================================
*/

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {

  return (

    <View
      style={
        styles.detailRow
      }
    >

      <View
        style={
          styles.detailIcon
        }
      >

        {icon}

      </View>


      <View
        style={
          styles.detailInfo
        }
      >

        <Text
          style={
            styles.detailLabel
          }
        >
          {label}
        </Text>


        <Text
          style={
            styles.detailValue
          }
        >
          {value}
        </Text>

      </View>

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

    /*
    ========================================================
    GLOBAL
    ========================================================
    */

    container: {
      flex: 1,
      backgroundColor:
        COLORS.background,
    },

    center: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor:
        COLORS.background,
    },

    loadingCircle: {
      width: 72,
      height: 72,
      borderRadius: 25,
      backgroundColor:
        COLORS.greenLight,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 16,
    },

    loadingTitle: {
      fontSize: 19,
      fontWeight: "900",
      color:
        COLORS.dark,
    },

    loadingText: {
      marginTop: 5,
      fontSize: 13,
      color:
        COLORS.gray,
    },


    /*
    ========================================================
    HEADER
    ========================================================
    */

    header: {
      paddingTop:
        Platform.OS === "android"
          ? 42
          : 55,

      paddingHorizontal: 18,

      paddingBottom: 14,

      backgroundColor:
        COLORS.white,

      borderBottomWidth: 1,

      borderBottomColor:
        "#DDEBE1",
    },

    headerTop: {
      flexDirection: "row",
      alignItems: "center",
    },

    backButton: {
      width: 43,
      height: 43,
      borderRadius: 14,
      backgroundColor:
        "#EEF7F1",
      alignItems: "center",
      justifyContent: "center",
      marginRight: 12,
    },

    headerText: {
      flex: 1,
    },

    title: {
      fontSize: 22,
      fontWeight: "900",
      color:
        COLORS.dark,
      letterSpacing: -0.4,
    },

    subtitle: {
      marginTop: 3,
      fontSize: 12,
      color:
        COLORS.gray,
    },

    addButton: {
      width: 44,
      height: 44,
      borderRadius: 14,
      backgroundColor:
        COLORS.green,
      alignItems: "center",
      justifyContent: "center",

      shadowColor:
        COLORS.green,

      shadowOffset: {
        width: 0,
        height: 5,
      },

      shadowOpacity: 0.25,

      shadowRadius: 8,

      elevation: 5,
    },

    headerAccent: {
      flexDirection: "row",
      height: 4,
      marginTop: 15,
      overflow: "hidden",
      borderRadius: 4,
    },

    headerAccentMain: {
      flex: 1,
      backgroundColor:
        COLORS.green,
    },

    headerAccentSmall: {
      width: 65,
      backgroundColor:
        COLORS.greenDark,
      marginLeft: 3,
    },


    /*
    ========================================================
    LISTE
    ========================================================
    */

    list: {
      paddingHorizontal: 17,
      paddingTop: 16,
      paddingBottom: 50,
    },


    /*
    ========================================================
    HERO
    ========================================================
    */

    heroBox: {
      backgroundColor:
        COLORS.greenSoft,
      borderRadius: 21,
      padding: 15,
      marginBottom: 14,
      flexDirection: "row",
      alignItems: "center",
      borderWidth: 1,
      borderColor:
        "#BBE8C9",

      shadowColor:
        COLORS.greenDark,

      shadowOffset: {
        width: 0,
        height: 3,
      },

      shadowOpacity: 0.05,

      shadowRadius: 7,

      elevation: 1,
    },

    heroIcon: {
      width: 48,
      height: 48,
      borderRadius: 15,
      backgroundColor:
        COLORS.greenLight,
      alignItems: "center",
      justifyContent: "center",
    },

    heroText: {
      flex: 1,
      marginLeft: 12,
    },

    heroTitle: {
      fontSize: 15,
      fontWeight: "900",
      color:
        COLORS.greenDeep,
    },

    heroSubtitle: {
      marginTop: 4,
      fontSize: 11,
      lineHeight: 16,
      color:
        "#4B7258",
    },


    /*
    ========================================================
    STATISTIQUES
    ========================================================
    */

    statsContainer: {
      flexDirection: "row",
      gap: 9,
      marginBottom: 15,
    },

    statCard: {
      flex: 1,
      minHeight: 108,
      backgroundColor:
        COLORS.white,
      borderRadius: 18,
      padding: 12,
      borderWidth: 1,
      borderColor:
        "#DDEBE1",

      shadowColor:
        COLORS.dark,

      shadowOffset: {
        width: 0,
        height: 2,
      },

      shadowOpacity: 0.04,

      shadowRadius: 6,

      elevation: 1,
    },

    statIcon: {
      width: 35,
      height: 35,
      borderRadius: 11,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 7,
    },

    statIconGreen: {
      backgroundColor:
        COLORS.greenLight,
    },

    statIconBlue: {
      backgroundColor:
        COLORS.blueLight,
    },

    statIconPurple: {
      backgroundColor:
        COLORS.purpleLight,
    },

    statNumber: {
      fontSize: 20,
      fontWeight: "900",
      color:
        COLORS.dark,
    },

    statLabel: {
      marginTop: 2,
      fontSize: 10,
      color:
        COLORS.gray,
      fontWeight: "700",
    },


    /*
    ========================================================
    RECHERCHE
    ========================================================
    */

    searchContainer: {
      height: 56,
      borderRadius: 17,
      backgroundColor:
        COLORS.white,
      borderWidth: 1,
      borderColor:
        "#CFE1D5",
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 8,
      marginBottom: 17,

      shadowColor:
        COLORS.greenDark,

      shadowOffset: {
        width: 0,
        height: 3,
      },

      shadowOpacity: 0.05,

      shadowRadius: 7,

      elevation: 1,
    },

    searchIconBox: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor:
        COLORS.greenSoft,
      alignItems: "center",
      justifyContent: "center",
    },

    searchInput: {
      flex: 1,
      height: 54,
      marginLeft: 9,
      fontSize: 13,
      color:
        COLORS.dark,
    },

    clearSearch: {
      width: 34,
      height: 34,
      alignItems: "center",
      justifyContent: "center",
    },


    /*
    ========================================================
    RÉSULTATS
    ========================================================
    */

    resultsHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 13,
    },

    resultsTitle: {
      fontSize: 17,
      fontWeight: "900",
      color:
        COLORS.dark,
    },

    resultsSubtitle: {
      marginTop: 3,
      fontSize: 11,
      color:
        COLORS.grayLight,
      fontWeight: "600",
    },

    searchBadge: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 10,
      paddingVertical: 7,
      borderRadius: 11,
      backgroundColor:
        COLORS.greenSoft,
      borderWidth: 1,
      borderColor:
        "#BBE8C9",
    },

    activeDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor:
        COLORS.green,
      marginRight: 6,
    },

    searchBadgeText: {
      fontSize: 9,
      fontWeight: "800",
      color:
        COLORS.greenDark,
    },


    /*
    ========================================================
    CARTE UTILISATEUR
    ========================================================
    */

    card: {
      backgroundColor:
        COLORS.white,
      borderRadius: 21,
      padding: 16,
      marginBottom: 12,
      borderWidth: 1,
      borderColor:
        "#DDEBE1",
      overflow: "hidden",

      shadowColor:
        COLORS.dark,

      shadowOffset: {
        width: 0,
        height: 4,
      },

      shadowOpacity: 0.055,

      shadowRadius: 9,

      elevation: 2,
    },

    cardGreenLine: {
      position: "absolute",
      left: 0,
      top: 18,
      bottom: 18,
      width: 4,
      borderTopRightRadius: 4,
      borderBottomRightRadius: 4,
      backgroundColor:
        COLORS.green,
    },

    userHeader: {
      flexDirection: "row",
      alignItems: "center",
    },

    avatar: {
      width: 51,
      height: 51,
      borderRadius: 16,
      alignItems: "center",
      justifyContent: "center",
    },

    avatarGreen: {
      backgroundColor:
        COLORS.greenLight,
    },

    avatarBlue: {
      backgroundColor:
        COLORS.blueLight,
    },

    userInfo: {
      flex: 1,
      marginLeft: 13,
      marginRight: 8,
    },

    name: {
      fontSize: 16,
      fontWeight: "900",
      color:
        COLORS.dark,
    },

    emailRow: {
      flexDirection: "row",
      alignItems: "center",
      marginTop: 5,
    },

    emailText: {
      flex: 1,
      marginLeft: 5,
      fontSize: 11,
      color:
        COLORS.gray,
    },

    chevronBox: {
      width: 33,
      height: 33,
      borderRadius: 11,
      backgroundColor:
        COLORS.greenSoft,
      alignItems: "center",
      justifyContent: "center",
    },

    separator: {
      height: 1,
      backgroundColor:
        "#EDF4EF",
      marginVertical: 13,
    },

    infoRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },

    infoLabelRow: {
      flexDirection: "row",
      alignItems: "center",
    },

    label: {
      marginLeft: 6,
      fontSize: 11,
      fontWeight: "800",
      color:
        COLORS.gray,
    },

    roleBadge: {
      paddingHorizontal: 11,
      paddingVertical: 6,
      borderRadius: 10,
    },

    roleText: {
      fontSize: 10,
      fontWeight: "900",
    },

    adminBadge: {
      backgroundColor:
        COLORS.greenLight,
    },

    adminText: {
      color:
        COLORS.greenDark,
    },

    merchantBadge: {
      backgroundColor:
        COLORS.blueLight,
    },

    merchantText: {
      color:
        "#1D4ED8",
    },

    clientBadge: {
      backgroundColor:
        "#F1F5F9",
    },

    clientText: {
      color:
        COLORS.gray,
    },


    /*
    ========================================================
    APERÇU BOUTIQUE
    ========================================================
    */

    storePreview: {
      marginTop: 13,
      padding: 10,
      borderRadius: 15,
      backgroundColor:
        "#F6FAFF",
      flexDirection: "row",
      alignItems: "center",
      borderWidth: 1,
      borderColor:
        "#DCEBFA",
    },

    storePreviewIcon: {
      width: 39,
      height: 39,
      borderRadius: 12,
      backgroundColor:
        COLORS.blueLight,
      alignItems: "center",
      justifyContent: "center",
    },

    storePreviewInfo: {
      flex: 1,
      marginLeft: 10,
      marginRight: 6,
    },

    storePreviewTitle: {
      fontSize: 12,
      fontWeight: "900",
      color:
        COLORS.dark,
    },

    locationRow: {
      flexDirection: "row",
      alignItems: "center",
      marginTop: 3,
    },

    storePreviewAddress: {
      marginLeft: 3,
      fontSize: 10,
      color:
        COLORS.gray,
    },

    viewButton: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 8,
      paddingVertical: 7,
      borderRadius: 9,
      backgroundColor:
        COLORS.blueLight,
    },

    viewText: {
      fontSize: 10,
      fontWeight: "900",
      color:
        COLORS.blue,
    },

    noStoreBox: {
      marginTop: 13,
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 4,
    },

    noStoreIcon: {
      width: 29,
      height: 29,
      borderRadius: 9,
      backgroundColor:
        "#F1F5F9",
      alignItems: "center",
      justifyContent: "center",
    },

    noStoreText: {
      marginLeft: 7,
      fontSize: 10,
      color:
        COLORS.grayLight,
      fontWeight: "600",
    },


    /*
    ========================================================
    EMPTY
    ========================================================
    */

    empty: {
      alignItems: "center",
      justifyContent: "center",
      paddingTop: 65,
      paddingHorizontal: 25,
    },

    emptyIcon: {
      width: 76,
      height: 76,
      borderRadius: 25,
      backgroundColor:
        COLORS.greenSoft,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor:
        "#CBEBD4",
    },

    emptyTitle: {
      marginTop: 15,
      fontSize: 18,
      fontWeight: "900",
      color:
        COLORS.darkSoft,
    },

    emptyText: {
      marginTop: 7,
      fontSize: 12,
      lineHeight: 18,
      color:
        COLORS.grayLight,
      textAlign: "center",
      maxWidth: 320,
    },

    resetButton: {
      marginTop: 18,
      height: 43,
      paddingHorizontal: 16,
      borderRadius: 13,
      backgroundColor:
        COLORS.green,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
    },

    resetButtonText: {
      marginLeft: 7,
      fontSize: 11,
      fontWeight: "900",
      color:
        COLORS.white,
    },


    /*
    ========================================================
    MODAL DÉTAILS
    ========================================================
    */

    detailsOverlay: {
      flex: 1,
      backgroundColor:
        "rgba(15,23,42,0.60)",
      justifyContent: "flex-end",
    },

    detailsModal: {
      width: "100%",
      maxHeight: "93%",
      backgroundColor:
        COLORS.background,
      borderTopLeftRadius: 30,
      borderTopRightRadius: 30,
      overflow: "hidden",
    },

    detailsHeader: {
      backgroundColor:
        COLORS.white,
      paddingHorizontal: 19,
      paddingVertical: 16,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      borderBottomWidth: 1,
      borderBottomColor:
        "#E0ECE3",
    },

    detailsHeaderInfo: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
    },

    detailsAvatar: {
      width: 49,
      height: 49,
      borderRadius: 16,
      backgroundColor:
        COLORS.greenLight,
      alignItems: "center",
      justifyContent: "center",
    },

    detailsHeaderText: {
      flex: 1,
      marginLeft: 12,
      marginRight: 10,
    },

    detailsTitle: {
      fontSize: 17,
      fontWeight: "900",
      color:
        COLORS.dark,
    },

    detailsRoleRow: {
      flexDirection: "row",
      alignItems: "center",
      marginTop: 4,
    },

    onlineDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor:
        COLORS.green,
      marginRight: 5,
    },

    detailsSubtitle: {
      fontSize: 11,
      color:
        COLORS.greenDark,
      fontWeight: "800",
    },

    closeDetailsButton: {
      width: 40,
      height: 40,
      borderRadius: 13,
      backgroundColor:
        "#F1F5F9",
      alignItems: "center",
      justifyContent: "center",
    },

    detailsContent: {
      padding: 17,
      paddingBottom: 45,
    },


    /*
    ========================================================
    SECTIONS DÉTAILS
    ========================================================
    */

    detailSection: {
      backgroundColor:
        COLORS.white,
      borderRadius: 21,
      padding: 16,
      borderWidth: 1,
      borderColor:
        "#DDEBE1",
      marginBottom: 14,

      shadowColor:
        COLORS.dark,

      shadowOffset: {
        width: 0,
        height: 2,
      },

      shadowOpacity: 0.035,

      shadowRadius: 6,

      elevation: 1,
    },

    sectionHeader: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 7,
    },

    sectionHeaderIcon: {
      width: 38,
      height: 38,
      borderRadius: 12,
      backgroundColor:
        COLORS.greenLight,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 10,
    },

    detailSectionTitle: {
      fontSize: 14,
      fontWeight: "900",
      color:
        COLORS.dark,
    },

    detailSectionSubtitle: {
      marginTop: 2,
      fontSize: 10,
      color:
        COLORS.grayLight,
    },

    detailRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 11,
      borderTopWidth: 1,
      borderTopColor:
        "#F1F5F9",
    },

    detailIcon: {
      width: 37,
      height: 37,
      borderRadius: 11,
      backgroundColor:
        "#F7FAF8",
      alignItems: "center",
      justifyContent: "center",
    },

    detailInfo: {
      flex: 1,
      marginLeft: 10,
    },

    detailLabel: {
      fontSize: 9,
      fontWeight: "800",
      color:
        COLORS.grayLight,
      textTransform: "uppercase",
      letterSpacing: 0.4,
    },

    detailValue: {
      marginTop: 3,
      fontSize: 13,
      fontWeight: "700",
      color:
        COLORS.darkSoft,
    },


    /*
    ========================================================
    BOUTIQUE DÉTAIL
    ========================================================
    */

    storeDetailCard: {
      backgroundColor:
        COLORS.white,
      borderRadius: 21,
      padding: 16,
      borderWidth: 1,
      borderColor:
        "#CFE2F8",
      marginBottom: 14,

      shadowColor:
        COLORS.blue,

      shadowOffset: {
        width: 0,
        height: 3,
      },

      shadowOpacity: 0.05,

      shadowRadius: 7,

      elevation: 1,
    },

    storeDetailHeader: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 14,
    },

    storeDetailIcon: {
      width: 43,
      height: 43,
      borderRadius: 13,
      backgroundColor:
        COLORS.blueLight,
      alignItems: "center",
      justifyContent: "center",
    },

    storeDetailHeaderText: {
      flex: 1,
      marginLeft: 11,
    },

    storeDetailTitle: {
      fontSize: 14,
      fontWeight: "900",
      color:
        COLORS.dark,
    },

    storeDetailSubtitle: {
      marginTop: 3,
      fontSize: 10,
      color:
        COLORS.gray,
    },

    storeNameBox: {
      backgroundColor:
        "#EFF6FF",
      borderRadius: 15,
      padding: 13,
      marginBottom: 7,
      borderWidth: 1,
      borderColor:
        "#DBEAFE",
    },

    storeNameLabel: {
      fontSize: 8,
      fontWeight: "900",
      color:
        "#60A5FA",
      letterSpacing: 0.7,
    },

    storeName: {
      marginTop: 5,
      fontSize: 17,
      fontWeight: "900",
      color:
        "#1E3A8A",
    },

    noStoreDetail: {
      backgroundColor:
        COLORS.white,
      borderRadius: 21,
      padding: 27,
      alignItems: "center",
      borderWidth: 1,
      borderColor:
        "#DDEBE1",
      marginBottom: 14,
    },

    noStoreDetailIcon: {
      width: 67,
      height: 67,
      borderRadius: 22,
      backgroundColor:
        COLORS.greenSoft,
      alignItems: "center",
      justifyContent: "center",
    },

    noStoreDetailTitle: {
      marginTop: 12,
      fontSize: 16,
      fontWeight: "900",
      color:
        COLORS.darkSoft,
    },

    noStoreDetailText: {
      marginTop: 5,
      fontSize: 11,
      lineHeight: 17,
      color:
        COLORS.grayLight,
      textAlign: "center",
    },


    /*
    ========================================================
    ID
    ========================================================
    */

    idBox: {
      backgroundColor:
        "#EAF5EE",
      borderRadius: 15,
      padding: 13,
      borderWidth: 1,
      borderColor:
        "#D2E9D9",
    },

    idLabel: {
      fontSize: 8,
      fontWeight: "900",
      color:
        COLORS.greenDark,
      letterSpacing: 0.6,
    },

    idValue: {
      marginTop: 5,
      fontSize: 9,
      color:
        COLORS.gray,
      lineHeight: 14,
    },


    /*
    ========================================================
    MODAL CRÉATION ADMIN
    ========================================================
    */

    modalOverlay: {
      flex: 1,
      backgroundColor:
        "rgba(15,23,42,0.62)",
      justifyContent: "center",
      paddingHorizontal: 18,
    },

    modal: {
      width: "100%",
      maxWidth: 500,
      alignSelf: "center",
      backgroundColor:
        COLORS.white,
      borderRadius: 26,
      padding: 20,
      overflow: "hidden",

      shadowColor:
        COLORS.dark,

      shadowOffset: {
        width: 0,
        height: 8,
      },

      shadowOpacity: 0.18,

      shadowRadius: 18,

      elevation: 10,
    },

    modalTopLine: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      height: 5,
      backgroundColor:
        COLORS.green,
    },

    modalHeader: {
      flexDirection: "row",
      alignItems: "flex-start",
      marginBottom: 17,
      marginTop: 4,
    },

    modalHeaderIcon: {
      width: 44,
      height: 44,
      borderRadius: 14,
      backgroundColor:
        COLORS.greenLight,
      alignItems: "center",
      justifyContent: "center",
    },

    modalHeaderText: {
      flex: 1,
      marginLeft: 11,
      marginRight: 8,
    },

    modalTitle: {
      fontSize: 18,
      fontWeight: "900",
      color:
        COLORS.dark,
    },

    modalSubtitle: {
      marginTop: 4,
      fontSize: 10,
      lineHeight: 15,
      color:
        COLORS.gray,
    },

    closeButton: {
      width: 38,
      height: 38,
      borderRadius: 12,
      backgroundColor:
        "#F1F5F9",
      alignItems: "center",
      justifyContent: "center",
    },

    inputLabel: {
      fontSize: 11,
      fontWeight: "900",
      color:
        COLORS.darkSoft,
      marginBottom: 7,
      marginTop: 8,
    },

    inputContainer: {
      height: 51,
      borderWidth: 1,
      borderColor:
        "#CFE0D5",
      borderRadius: 14,
      backgroundColor:
        "#F8FCF9",
      paddingHorizontal: 13,
      flexDirection: "row",
      alignItems: "center",
    },

    input: {
      flex: 1,
      height: 49,
      marginLeft: 9,
      color:
        COLORS.dark,
      fontSize: 13,
    },

    passwordContainer: {
      height: 51,
      borderWidth: 1,
      borderColor:
        "#CFE0D5",
      borderRadius: 14,
      backgroundColor:
        "#F8FCF9",
      paddingLeft: 13,
      flexDirection: "row",
      alignItems: "center",
    },

    passwordInput: {
      flex: 1,
      marginLeft: 9,
      color:
        COLORS.dark,
      fontSize: 13,
      height: 49,
    },

    passwordEye: {
      width: 47,
      height: 49,
      alignItems: "center",
      justifyContent: "center",
    },

    infoBox: {
      marginTop: 16,
      padding: 12,
      borderRadius: 14,
      backgroundColor:
        COLORS.greenSoft,
      flexDirection: "row",
      alignItems: "center",
      borderWidth: 1,
      borderColor:
        "#CBEBD4",
    },

    infoIcon: {
      width: 32,
      height: 32,
      borderRadius: 10,
      backgroundColor:
        COLORS.greenLight,
      alignItems: "center",
      justifyContent: "center",
    },

    infoText: {
      flex: 1,
      marginLeft: 9,
      fontSize: 10,
      lineHeight: 16,
      color:
        COLORS.greenDeep,
      fontWeight: "600",
    },

    actions: {
      flexDirection: "row",
      gap: 10,
      marginTop: 19,
    },

    cancelButton: {
      flex: 0.8,
      height: 50,
      borderRadius: 14,
      backgroundColor:
        "#F1F5F9",
      alignItems: "center",
      justifyContent: "center",
    },

    cancelText: {
      fontSize: 12,
      fontWeight: "800",
      color:
        COLORS.gray,
    },

    createButton: {
      flex: 1.2,
      height: 50,
      borderRadius: 14,
      backgroundColor:
        COLORS.green,
      alignItems: "center",
      justifyContent: "center",
      flexDirection: "row",

      shadowColor:
        COLORS.green,

      shadowOffset: {
        width: 0,
        height: 4,
      },

      shadowOpacity: 0.2,

      shadowRadius: 7,

      elevation: 3,
    },

    createText: {
      marginLeft: 7,
      color:
        COLORS.white,
      fontSize: 12,
      fontWeight: "900",
    },

  });

