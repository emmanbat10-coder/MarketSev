import React from "react";

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from "react-native";

import { router } from "expo-router";

import {
  ArrowLeft,
  Info,
  Store,
  ShoppingBag,
  Search,
  ShieldCheck,
  Smartphone,
  MapPin,
  Users,
  Target,
  Heart,
  ChevronRight,
} from "lucide-react-native";

import { Colors } from "../../constants/colors";
import { Spacing } from "../../constants/spacing";


export default function About() {

  return (
    <View style={styles.screen}>

      {/* =================================================
          HEADER
          ================================================= */}

      <View style={styles.header}>

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.8}
        >

          <ArrowLeft
            size={23}
            color="#0F172A"
          />

        </TouchableOpacity>


        <View style={styles.headerTextContainer}>

          <Text style={styles.headerTitle}>
            À propos
          </Text>

          <Text style={styles.headerSubtitle}>
            MarketSev
          </Text>

        </View>


        <View style={styles.headerIcon}>

          <Info
            size={24}
            color={Colors.primary}
          />

        </View>

      </View>


      {/* =================================================
          CONTENU
          ================================================= */}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >


        {/* =================================================
            HERO
            ================================================= */}

        <View style={styles.hero}>

          <View style={styles.logoContainer}>

            <View style={styles.logoInner}>

              <ShoppingBag
                size={38}
                color="#FFFFFF"
              />

            </View>

          </View>


          <Text style={styles.heroTitle}>
            MarketSev
          </Text>


          <Text style={styles.heroSubtitle}>
            Votre marché en ligne en RDC 🇨🇩
          </Text>


          <View style={styles.versionBadge}>

            <Text style={styles.versionBadgeText}>
              Version 1.0.0
            </Text>

          </View>

        </View>


        {/* =================================================
            PRÉSENTATION
            ================================================= */}

        <View style={styles.card}>

          <View style={styles.cardHeader}>

            <View style={styles.cardIcon}>

              <Info
                size={21}
                color={Colors.primary}
              />

            </View>

            <View style={styles.cardHeaderText}>

              <Text style={styles.cardTitle}>
                Qui sommes-nous ?
              </Text>

              <Text style={styles.cardSubtitle}>
                Découvrez MarketSev
              </Text>

            </View>

          </View>


          <Text style={styles.paragraph}>

            MarketSev est une plateforme marketplace
            conçue pour faciliter l'achat et la découverte
            de produits et de boutiques en République
            démocratique du Congo.

          </Text>


          <Text style={styles.paragraph}>

            Notre objectif est de rapprocher les
            commerçants et les clients grâce à une
            expérience simple, moderne et accessible
            depuis un téléphone.

          </Text>

        </View>


        {/* =================================================
            NOTRE OBJECTIF
            ================================================= */}

        <View style={styles.card}>

          <View style={styles.cardHeader}>

            <View style={styles.cardIcon}>

              <Target
                size={21}
                color={Colors.primary}
              />

            </View>

            <View style={styles.cardHeaderText}>

              <Text style={styles.cardTitle}>
                Notre objectif
              </Text>

              <Text style={styles.cardSubtitle}>
                Simplifier le commerce en RDC
              </Text>

            </View>

          </View>


          <Text style={styles.paragraph}>

            Nous voulons permettre aux commerçants de
            présenter facilement leurs produits et aux
            clients de découvrir rapidement ce qui est
            disponible autour d'eux.

          </Text>


          <View style={styles.objectiveBox}>

            <Heart
              size={20}
              color={Colors.primary}
            />

            <Text style={styles.objectiveText}>
              Construire un marché numérique pratique,
              fiable et accessible à tous.
            </Text>

          </View>

        </View>


        {/* =================================================
            FONCTIONNALITÉS
            ================================================= */}

        <View style={styles.sectionHeader}>

          <Text style={styles.sectionTitle}>
            Ce que vous pouvez faire
          </Text>

          <Text style={styles.sectionSubtitle}>
            Une plateforme pensée pour les clients et
            les commerçants
          </Text>

        </View>


        {/* RECHERCHE */}

        <FeatureCard
          icon={
            <Search
              size={22}
              color={Colors.primary}
            />
          }
          title="Rechercher des produits"
          description="Trouvez rapidement les produits disponibles sur MarketSev."
        />


        {/* BOUTIQUES */}

        <FeatureCard
          icon={
            <Store
              size={22}
              color={Colors.primary}
            />
          }
          title="Découvrir des boutiques"
          description="Explorez les boutiques et découvrez leurs produits."
        />


        {/* COMMERÇANTS */}

        <FeatureCard
          icon={
            <ShoppingBag
              size={22}
              color={Colors.primary}
            />
          }
          title="Présenter ses produits"
          description="Les commerçants peuvent présenter leurs produits à davantage de clients."
        />


        {/* MOBILE */}

        <FeatureCard
          icon={
            <Smartphone
              size={22}
              color={Colors.primary}
            />
          }
          title="Une expérience mobile"
          description="MarketSev est conçu pour être simple et pratique sur téléphone."
        />


        {/* =================================================
            NOS VALEURS
            ================================================= */}

        <View style={styles.sectionHeader}>

          <Text style={styles.sectionTitle}>
            Nos valeurs
          </Text>

          <Text style={styles.sectionSubtitle}>
            Les principes qui guident MarketSev
          </Text>

        </View>


        <View style={styles.valuesGrid}>

          <ValueCard
            icon={
              <ShieldCheck
                size={22}
                color={Colors.primary}
              />
            }
            title="Confiance"
            description="Favoriser des échanges plus transparents."
          />


          <ValueCard
            icon={
              <Users
                size={22}
                color={Colors.primary}
              />
            }
            title="Communauté"
            description="Connecter clients et commerçants."
          />


          <ValueCard
            icon={
              <MapPin
                size={22}
                color={Colors.primary}
              />
            }
            title="RDC"
            description="Une plateforme pensée pour le marché congolais."
          />


          <ValueCard
            icon={
              <Heart
                size={22}
                color={Colors.primary}
              />
            }
            title="Simplicité"
            description="Rendre le commerce en ligne plus accessible."
          />

        </View>


        {/* =================================================
            POUR LES COMMERÇANTS
            ================================================= */}

        <View style={styles.merchantCard}>

          <View style={styles.merchantIcon}>

            <Store
              size={25}
              color="#FFFFFF"
            />

          </View>


          <Text style={styles.merchantTitle}>
            Vous êtes commerçant ?
          </Text>


          <Text style={styles.merchantText}>

            Présentez votre boutique et vos produits
            sur MarketSev afin de permettre à vos
            clients de les découvrir plus facilement.

          </Text>

        </View>


        {/* =================================================
            INFORMATIONS
            ================================================= */}

        <View style={styles.infoCard}>

          <View style={styles.infoRow}>

            <View style={styles.infoIcon}>

              <Info
                size={19}
                color={Colors.primary}
              />

            </View>

            <View style={styles.infoContent}>

              <Text style={styles.infoLabel}>
                Application
              </Text>

              <Text style={styles.infoValue}>
                MarketSev
              </Text>

            </View>

          </View>


          <View style={styles.separator} />


          <View style={styles.infoRow}>

            <View style={styles.infoIcon}>

              <MapPin
                size={19}
                color={Colors.primary}
              />

            </View>

            <View style={styles.infoContent}>

              <Text style={styles.infoLabel}>
                Marché
              </Text>

              <Text style={styles.infoValue}>
                République démocratique du Congo
              </Text>

            </View>

          </View>


          <View style={styles.separator} />


          <View style={styles.infoRow}>

            <View style={styles.infoIcon}>

              <Smartphone
                size={19}
                color={Colors.primary}
              />

            </View>

            <View style={styles.infoContent}>

              <Text style={styles.infoLabel}>
                Version
              </Text>

              <Text style={styles.infoValue}>
                1.0.0
              </Text>

            </View>

          </View>

        </View>


        {/* =================================================
            FOOTER
            ================================================= */}

        <View style={styles.footer}>

          <View style={styles.footerLogo}>

            <ShoppingBag
              size={22}
              color="#FFFFFF"
            />

          </View>


          <Text style={styles.footerTitle}>
            MarketSev
          </Text>


          <Text style={styles.footerText}>
            Votre marché en ligne en RDC 🇨🇩
          </Text>


          <Text style={styles.footerCopyright}>
            © 2026 MarketSev. Tous droits réservés.
          </Text>

        </View>


      </ScrollView>

    </View>
  );
}


/*
 * =====================================================
 * COMPOSANT FEATURE
 * =====================================================
 */

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {

  return (

    <View style={styles.featureCard}>

      <View style={styles.featureIcon}>

        {icon}

      </View>


      <View style={styles.featureContent}>

        <Text style={styles.featureTitle}>
          {title}
        </Text>

        <Text style={styles.featureDescription}>
          {description}
        </Text>

      </View>


      <ChevronRight
        size={19}
        color="#CBD5E1"
      />

    </View>

  );
}


/*
 * =====================================================
 * COMPOSANT VALUE
 * =====================================================
 */

function ValueCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {

  return (

    <View style={styles.valueCard}>

      <View style={styles.valueIcon}>

        {icon}

      </View>


      <Text style={styles.valueTitle}>
        {title}
      </Text>


      <Text style={styles.valueDescription}>
        {description}
      </Text>

    </View>

  );
}


/*
 * =====================================================
 * STYLES
 * =====================================================
 */

const styles = StyleSheet.create({

  screen: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },


  // =====================================================
  // HEADER
  // =====================================================

  header: {
    height: 76,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },

  backButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#F1F5F9",
    justifyContent: "center",
    alignItems: "center",
  },

  headerTextContainer: {
    flex: 1,
    marginLeft: 13,
  },

  headerTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: "#0F172A",
  },

  headerSubtitle: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },

  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#F0FDF4",
    justifyContent: "center",
    alignItems: "center",
  },


  // =====================================================
  // CONTENT
  // =====================================================

  content: {
    padding: Spacing.screen,
    paddingBottom: 45,
  },


  // =====================================================
  // HERO
  // =====================================================

  hero: {
    backgroundColor: Colors.primary,
    borderRadius: 24,
    padding: 25,
    alignItems: "center",
    marginBottom: 18,
  },

  logoContainer: {
    width: 82,
    height: 82,
    borderRadius: 25,
    backgroundColor: "rgba(255,255,255,0.18)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 15,
  },

  logoInner: {
    width: 62,
    height: 62,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.18)",
    justifyContent: "center",
    alignItems: "center",
  },

  heroTitle: {
    fontSize: 28,
    fontWeight: "900",
    color: "#FFFFFF",
  },

  heroSubtitle: {
    fontSize: 14,
    color: "rgba(255,255,255,0.9)",
    marginTop: 5,
    textAlign: "center",
  },

  versionBadge: {
    marginTop: 15,
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.18)",
  },

  versionBadgeText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },


  // =====================================================
  // CARDS
  // =====================================================

  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 20,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },

  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
  },

  cardIcon: {
    width: 45,
    height: 45,
    borderRadius: 14,
    backgroundColor: "#F0FDF4",
    justifyContent: "center",
    alignItems: "center",
  },

  cardHeaderText: {
    flex: 1,
    marginLeft: 11,
  },

  cardTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#0F172A",
  },

  cardSubtitle: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 3,
  },

  paragraph: {
    fontSize: 14,
    lineHeight: 22,
    color: "#64748B",
    marginBottom: 10,
  },


  // =====================================================
  // OBJECTIF
  // =====================================================

  objectiveBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F0FDF4",
    borderRadius: 14,
    padding: 13,
    marginTop: 4,
  },

  objectiveText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: "#166534",
    fontWeight: "600",
    marginLeft: 10,
  },


  // =====================================================
  // SECTIONS
  // =====================================================

  sectionHeader: {
    marginTop: 10,
    marginBottom: 13,
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: "#0F172A",
  },

  sectionSubtitle: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 4,
    lineHeight: 19,
  },


  // =====================================================
  // FEATURES
  // =====================================================

  featureCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 17,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },

  featureIcon: {
    width: 45,
    height: 45,
    borderRadius: 14,
    backgroundColor: "#F0FDF4",
    justifyContent: "center",
    alignItems: "center",
  },

  featureContent: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },

  featureTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#1E293B",
  },

  featureDescription: {
    fontSize: 12,
    lineHeight: 18,
    color: "#64748B",
    marginTop: 4,
  },


  // =====================================================
  // VALUES
  // =====================================================

  valuesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },

  valueCard: {
    width: "48%",
    backgroundColor: "#FFFFFF",
    borderRadius: 17,
    padding: 15,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },

  valueIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: "#F0FDF4",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 11,
  },

  valueTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#1E293B",
  },

  valueDescription: {
    fontSize: 12,
    lineHeight: 17,
    color: "#64748B",
    marginTop: 5,
  },


  // =====================================================
  // COMMERÇANTS
  // =====================================================

  merchantCard: {
    backgroundColor: "#0F172A",
    borderRadius: 20,
    padding: 20,
    marginTop: 15,
  },

  merchantIcon: {
    width: 50,
    height: 50,
    borderRadius: 15,
    backgroundColor: Colors.primary,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
  },

  merchantTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: "#FFFFFF",
    marginBottom: 7,
  },

  merchantText: {
    fontSize: 13,
    lineHeight: 20,
    color: "#CBD5E1",
  },


  // =====================================================
  // INFORMATIONS
  // =====================================================

  infoCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 18,
    marginTop: 15,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },

  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 4,
  },

  infoIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#F0FDF4",
    justifyContent: "center",
    alignItems: "center",
  },

  infoContent: {
    flex: 1,
    marginLeft: 11,
  },

  infoLabel: {
    fontSize: 11,
    color: "#94A3B8",
    marginBottom: 2,
  },

  infoValue: {
    fontSize: 14,
    fontWeight: "600",
    color: "#334155",
  },

  separator: {
    height: 1,
    backgroundColor: "#F1F5F9",
    marginVertical: 12,
  },


  // =====================================================
  // FOOTER
  // =====================================================

  footer: {
    alignItems: "center",
    paddingTop: 30,
    paddingBottom: 10,
  },

  footerLogo: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: Colors.primary,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },

  footerTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: "#0F172A",
  },

  footerText: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 4,
  },

  footerCopyright: {
    fontSize: 11,
    color: "#94A3B8",
    marginTop: 9,
  },

});