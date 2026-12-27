import React, { useEffect, useState } from "react";

import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  Platform,
} from "react-native";

import { useRouter } from "expo-router";

import {
  Store,
  User,
  LogIn,
  UserPlus,
  LogOut,
  Package,
  Heart,
  PackagePlus,
  ShoppingBag,
  Settings,
  Globe,
  CircleHelp,
  MapPin,
  Pencil,
  ChevronRight,
} from "lucide-react-native";

import { supabase } from "../lib/supabase";
/* ---------- Composants visuels (aucune logique) ---------- */

type RowProps = {
  icon: React.ReactNode;
  label: string;
  tint: string;
  onPress: () => void;
  danger?: boolean;
  last?: boolean;
};

function Row({ icon, label, tint, onPress, danger, last }: RowProps) {
  return (
    <TouchableOpacity
      activeOpacity={0.6}
      onPress={onPress}
      style={[styles.row, !last && styles.rowDivider]}
    >
      <View style={[styles.rowIcon, { backgroundColor: tint }]}>{icon}</View>
      <Text style={[styles.rowText, danger && styles.rowTextDanger]}>
        {label}
      </Text>
      {!danger && <ChevronRight size={20} color="#CBD5E1" />}
    </TouchableOpacity>
  );
}

export default function Profile() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [store, setStore] = useState<any>(null);
  const [productsCount, setProductsCount] = useState(0);

  useEffect(() => {
    loadData();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      loadData();
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  async function loadData() {
    try {
      setLoading(true);

      const {
        data: { session },
      } = await supabase.auth.getSession();

      setSession(session);

      if (!session) {
        setProfile(null);
        setStore(null);
        setProductsCount(0);
        return;
      }

      const { data: profileData, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", session.user.id)
        .maybeSingle();

      if (profileError) {
        console.log("Erreur profil :", profileError);
      }

      setProfile(profileData);

      const { data: storeData, error: storeError } = await supabase
        .from("stores")
        .select("*")
        .eq("user_id", session.user.id)
        .maybeSingle();

      if (storeError) {
        console.log("Erreur boutique :", storeError);
      }

      setStore(storeData);

      const { count } = await supabase
        .from("products")
        .select("*", { count: "exact", head: true })
        .eq("merchant_id", session.user.id);

      setProductsCount(count || 0);
    } catch (error) {
      console.log("Erreur chargement :", error);
    } finally {
      setLoading(false);
    }
  }

  /* ---------- Chargement ---------- */

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#22C55E" />
      </View>
    );
  }

  /* ---------- Visiteur non connecté ---------- */

  if (!session) {
    return (
      <ScrollView
        contentContainerStyle={styles.welcomeContainer}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.logoWrapper}>
          <Image
            source={require("./assets/image/logo.png")}
            style={styles.logo}
          />
        </View>

        <Text style={styles.title}>Bienvenue sur MarketSev</Text>

        <Text style={styles.subtitle}>
          Trouvez facilement les meilleurs produits et boutiques.
        </Text>

        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.loginButton}
          onPress={() => router.push("/auth/login")}
        >
          <LogIn size={22} color="#FFFFFF" />
          <Text style={styles.loginText}>Se connecter</Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.clientButton}
          onPress={() => router.push("/auth/register")}
        >
          <UserPlus size={22} color="#16A34A" />
          <Text style={styles.clientText}>Créer un compte client</Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.merchantButton}
          onPress={() => router.push("/merchant/create-store")}
        >
          <Store size={22} color="#FFFFFF" />
          <Text style={styles.merchantText}>Créer un compte commerçant</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  /* ---------- Connecté sans boutique ---------- */

  if (session && !store) {
    return (
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.banner} />

        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <User size={48} color="#16A34A" />
          </View>

          <Text style={styles.name}>
            {profile?.nom || "Utilisateur MarketSev"}
          </Text>

          <Text style={styles.email}>{session.user.email}</Text>
        </View>

        <Text style={styles.sectionTitle}>Mon compte</Text>

        <View style={styles.group}>
          <Row
            icon={<Store size={22} color="#16A34A" />}
            tint="#DCFCE7"
            label="Créer ma boutique"
            onPress={() => router.push("/merchant/create-store")}
          />
          <Row
            icon={<Pencil size={22} color="#208AEF" />}
            tint="#DBEAFE"
            label="Modifier mon profil"
            onPress={() => router.push("/profile/edit")}
            last
          />
        </View>

        <Text style={styles.sectionTitle}>Paramètres</Text>

        <View style={styles.group}>
          <Row
            icon={<Settings size={22} color="#64748B" />}
            tint="#F1F5F9"
            label="Paramètres"
            onPress={() => router.push("/settings")}
          />
          <Row
            icon={<LogOut size={22} color="#EF4444" />}
            tint="#FEE2E2"
            label="Déconnexion"
            danger
            last
            onPress={async () => {
              await supabase.auth.signOut();

              setSession(null);
              setProfile(null);
              setStore(null);
            }}
          />
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    );
  }

  /* ---------- Commerçant avec boutique ---------- */

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.banner} />

      <View style={styles.profileCard}>
        {store?.image ? (
          <Image source={{ uri: store.image }} style={styles.avatarImage} />
        ) : (
          <View style={styles.avatar}>
            <User size={48} color="#16A34A" />
          </View>
        )}

        <Text style={styles.name}>{store?.nom_boutique || "Ma boutique"}</Text>

        <View style={styles.locationRow}>
          <MapPin size={16} color="#64748B" />
          <Text style={styles.location}>{store?.ville || "RDC"}</Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.editButton}
          onPress={() => router.push("/profile/edit")}
        >
          <Pencil size={16} color="#16A34A" />
          <Text style={styles.editText}>Modifier le profil</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>Tableau de bord</Text>

      <View style={styles.stats}>
        <View style={styles.statBox}>
          <View style={[styles.statIcon, { backgroundColor: "#DCFCE7" }]}>
            <Package size={22} color="#16A34A" />
          </View>
          <Text style={styles.number}>{productsCount}</Text>
          <Text style={styles.label}>Produits</Text>
        </View>

        <View style={styles.statBox}>
          <View style={[styles.statIcon, { backgroundColor: "#FEE2E2" }]}>
            <Heart size={22} color="#EF4444" />
          </View>
          <Text style={styles.number}>0</Text>
          <Text style={styles.label}>Favoris</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Gestion boutique</Text>

      <View style={styles.group}>
        <Row
          icon={<PackagePlus size={22} color="#16A34A" />}
          tint="#DCFCE7"
          label="Ajouter un produit"
          onPress={() => router.push("/merchant/add-product")}
        />
        <Row
          icon={<ShoppingBag size={22} color="#208AEF" />}
          tint="#DBEAFE"
          label="Mes produits"
          onPress={() => router.push("/merchant/products")}
        />
        <Row
          icon={<Store size={22} color="#16A34A" />}
          tint="#DCFCE7"
          label="Ma boutique"
          onPress={() => router.push("/store/" + store.id)}
          last
        />
      </View>

      <Text style={styles.sectionTitle}>Paramètres</Text>

      <View style={styles.group}>
        <Row
          icon={<Settings size={22} color="#64748B" />}
          tint="#F1F5F9"
          label="Paramètres"
          onPress={() => router.push("/settings")}
        />
        <Row
          icon={<Globe size={22} color="#208AEF" />}
          tint="#DBEAFE"
          label="Langue"
          onPress={() => router.push("/language")}
        />
        <Row
          icon={<CircleHelp size={22} color="#F59E0B" />}
          tint="#FEF3C7"
          label="Aide et assistance"
          onPress={() => router.push("/help")}
        />
        <Row
          icon={<LogOut size={22} color="#EF4444" />}
          tint="#FEE2E2"
          label="Déconnexion"
          danger
          last
          onPress={async () => {
            const { error } = await supabase.auth.signOut();

            if (error) {
              Alert.alert("Erreur", "Déconnexion impossible.");
              return;
            }

            setSession(null);
            setProfile(null);
            setStore(null);
            setProductsCount(0);
          }}
        />
      </View>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const shadow = Platform.select({
  ios: {
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
  },
  android: { elevation: 3 },
  default: {},
});

const styles = StyleSheet.create({
  /* Conteneurs */
  container: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: "#F1F5F9",
  },

  welcomeContainer: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 40,
    backgroundColor: "#F8FAFC",
  },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
  },

  /* Accueil visiteur */
  logoWrapper: {
    alignSelf: "center",
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 28,
    ...shadow,
  },

  logo: {
    width: 90,
    height: 90,
    resizeMode: "contain",
  },

  title: {
    fontSize: 26,
    fontWeight: "800",
    color: "#0F172A",
    textAlign: "center",
    letterSpacing: -0.5,
  },

  subtitle: {
    marginTop: 10,
    marginBottom: 12,
    paddingHorizontal: 10,
    color: "#64748B",
    textAlign: "center",
    fontSize: 15,
    lineHeight: 22,
  },

  loginButton: {
    width: "100%",
    marginTop: 28,
    paddingVertical: 16,
    borderRadius: 16,
    backgroundColor: "#208AEF",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    ...shadow,
  },

  loginText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    marginLeft: 10,
  },

  clientButton: {
    width: "100%",
    marginTop: 14,
    paddingVertical: 16,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: "#22C55E",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },

  clientText: {
    color: "#16A34A",
    fontSize: 16,
    fontWeight: "700",
    marginLeft: 10,
  },

  merchantButton: {
    width: "100%",
    marginTop: 14,
    paddingVertical: 16,
    borderRadius: 16,
    backgroundColor: "#22C55E",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    ...shadow,
  },

  merchantText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    marginLeft: 10,
  },

  /* En-tête profil */
  banner: {
    height: 130,
    marginHorizontal: -20,
    backgroundColor: "#22C55E",
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },

  profileCard: {
    width: "100%",
    marginTop: -60,
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingBottom: 22,
    alignItems: "center",
    ...shadow,
  },

  avatar: {
    width: 104,
    height: 104,
    borderRadius: 52,
    marginTop: -52,
    backgroundColor: "#DCFCE7",
    borderWidth: 4,
    borderColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
  },

  avatarImage: {
    width: 104,
    height: 104,
    borderRadius: 52,
    marginTop: -52,
    borderWidth: 4,
    borderColor: "#FFFFFF",
    backgroundColor: "#E2E8F0",
  },

  name: {
    marginTop: 14,
    fontSize: 22,
    fontWeight: "800",
    color: "#0F172A",
    letterSpacing: -0.3,
    textAlign: "center",
  },

  email: {
    marginTop: 6,
    color: "#64748B",
    fontSize: 14,
  },

  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: "#F1F5F9",
  },

  location: {
    marginLeft: 5,
    color: "#475569",
    fontSize: 13,
    fontWeight: "500",
  },

  editButton: {
    marginTop: 18,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 22,
    backgroundColor: "#F0FDF4",
    borderWidth: 1,
    borderColor: "#BBF7D0",
    flexDirection: "row",
    alignItems: "center",
  },

  editText: {
    marginLeft: 8,
    color: "#16A34A",
    fontWeight: "700",
    fontSize: 14,
  },

  /* Sections */
  sectionTitle: {
    width: "100%",
    fontSize: 13,
    fontWeight: "700",
    color: "#64748B",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginTop: 26,
    marginBottom: 10,
    marginLeft: 4,
  },

  /* Statistiques */
  stats: {
    flexDirection: "row",
    justifyContent: "space-between",
  },

  statBox: {
    width: "48%",
    paddingVertical: 18,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    ...shadow,
  },

  statIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },

  number: {
    fontSize: 26,
    fontWeight: "800",
    marginTop: 10,
    color: "#0F172A",
  },

  label: {
    marginTop: 2,
    color: "#64748B",
    fontSize: 13,
    fontWeight: "500",
  },

  /* Listes de menus */
  group: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    overflow: "hidden",
    ...shadow,
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
  },

  rowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E2E8F0",
  },

  rowIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },

  rowText: {
    flex: 1,
    marginLeft: 14,
    fontSize: 16,
    fontWeight: "600",
    color: "#0F172A",
  },

  rowTextDanger: {
    color: "#EF4444",
  },
});