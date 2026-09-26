import React from "react";

import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
} from "react-native";

import { router } from "expo-router";

import {
  ArrowLeft,
  FileText,
  ShieldCheck,
  Store,
  UserCheck,
  CreditCard,
  AlertCircle,
} from "lucide-react-native";

import { Colors } from "../../constants/colors";
import { Spacing } from "../../constants/spacing";

interface SectionProps {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}

export default function Terms() {
  return (
    <View style={styles.screen}>

      {/* HEADER */}

      <View style={styles.header}>

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <ArrowLeft
            size={24}
            color={Colors.text}
          />
        </TouchableOpacity>

        <View style={styles.headerTitleContainer}>

          <FileText
            size={22}
            color={Colors.primary}
          />

          <Text style={styles.headerTitle}>
            Conditions d'utilisation
          </Text>

        </View>

      </View>


      {/* CONTENU */}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >

        {/* INTRODUCTION */}

        <View style={styles.heroCard}>

          <View style={styles.heroIcon}>

            <ShieldCheck
              size={32}
              color={Colors.primary}
            />

          </View>

          <Text style={styles.heroTitle}>
            Bienvenue sur MarketSev
          </Text>

          <Text style={styles.heroText}>
            Ces conditions définissent les règles
            d'utilisation de la plateforme MarketSev
            pour les commerçants et les utilisateurs.
          </Text>

        </View>


        {/* COMPTE */}

        <Section
          title="1. Utilisation du compte"
          icon={
            <UserCheck
              size={22}
              color={Colors.primary}
            />
          }
        >

          <Text style={styles.paragraph}>
            Chaque utilisateur est responsable des
            informations fournies lors de la création
            de son compte.
          </Text>

          <Text style={styles.paragraph}>
            Vous devez conserver vos informations de
            connexion confidentielles et ne pas partager
            votre mot de passe.
          </Text>

        </Section>


        {/* BOUTIQUE */}

        <Section
          title="2. Utilisation des boutiques"
          icon={
            <Store
              size={22}
              color={Colors.primary}
            />
          }
        >

          <Text style={styles.paragraph}>
            Les commerçants peuvent créer une boutique
            afin de présenter leurs produits sur
            MarketSev.
          </Text>

          <Text style={styles.paragraph}>
            Les informations publiées doivent être
            exactes et respecter les lois applicables
            en République démocratique du Congo.
          </Text>

        </Section>


        {/* ABONNEMENT */}

        <Section
          title="3. Abonnement et paiements"
          icon={
            <CreditCard
              size={22}
              color={Colors.primary}
            />
          }
        >

          <Text style={styles.paragraph}>
            Certaines fonctionnalités destinées aux
            commerçants peuvent nécessiter un
            abonnement actif.
          </Text>

          <Text style={styles.paragraph}>
            Le commerçant est responsable du
            renouvellement de son abonnement afin
            de maintenir sa boutique active.
          </Text>

        </Section>


        {/* PRODUITS */}

        <Section
          title="4. Produits et contenus"
          icon={
            <AlertCircle
              size={22}
              color={Colors.primary}
            />
          }
        >

          <Text style={styles.paragraph}>
            Les commerçants sont responsables des
            produits, photos, descriptions, prix et
            informations qu'ils publient.
          </Text>

          <Text style={styles.paragraph}>
            Il est interdit de publier des contenus
            illégaux, frauduleux ou portant atteinte
            aux droits d'autrui.
          </Text>

        </Section>


        {/* RESPONSABILITÉ */}

        <Section title="5. Responsabilité">

          <Text style={styles.paragraph}>
            MarketSev facilite la mise en relation
            entre commerçants et clients.
          </Text>

          <Text style={styles.paragraph}>
            Les transactions, échanges et accords
            conclus entre utilisateurs restent sous
            la responsabilité des parties concernées.
          </Text>

        </Section>


        {/* SUSPENSION */}

        <Section title="6. Suspension d'un compte">

          <Text style={styles.paragraph}>
            MarketSev peut suspendre ou désactiver
            une boutique lorsqu'une utilisation de la
            plateforme ne respecte pas les présentes
            conditions.
          </Text>

        </Section>


        {/* MODIFICATION */}

        <Section title="7. Modification des conditions">

          <Text style={styles.paragraph}>
            Les présentes conditions peuvent être
            mises à jour afin de tenir compte de
            l'évolution de MarketSev, de ses
            fonctionnalités ou des exigences légales.
          </Text>

        </Section>


        {/* FOOTER */}

        <View style={styles.footerCard}>

          <Text style={styles.footerTitle}>
            MarketSev
          </Text>

          <Text style={styles.footerText}>
            Conditions d'utilisation
          </Text>

          <Text style={styles.footerVersion}>
            Version 1.0.0
          </Text>

        </View>

      </ScrollView>

    </View>
  );
}


/* =====================================================
   SECTION
===================================================== */

function Section({
  title,
  icon,
  children,
}: SectionProps) {

  return (
    <View style={styles.section}>

      <View style={styles.sectionHeader}>

        {icon && (
          <View style={styles.sectionIcon}>
            {icon}
          </View>
        )}

        <Text style={styles.sectionTitle}>
          {title}
        </Text>

      </View>

      <View>
        {children}
      </View>

    </View>
  );
}


/* =====================================================
   STYLES
===================================================== */

const styles = StyleSheet.create({

  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  header: {
    height: 64,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.screen,
    backgroundColor: Colors.card,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },

  headerTitleContainer: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },

  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: Colors.text,
    marginLeft: 10,
  },

  content: {
    padding: Spacing.screen,
    paddingBottom: 50,
  },

  heroCard: {
    backgroundColor: Colors.card,
    borderRadius: 20,
    padding: 22,
    marginBottom: 18,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },

  heroIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#DCFCE7",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
  },

  heroTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: Colors.text,
    textAlign: "center",
    marginBottom: 8,
  },

  heroText: {
    fontSize: 14,
    lineHeight: 22,
    color: Colors.textSecondary,
    textAlign: "center",
  },

  section: {
    backgroundColor: Colors.card,
    borderRadius: 18,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },

  sectionIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#DCFCE7",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },

  sectionTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: "700",
    color: Colors.text,
  },

  paragraph: {
    fontSize: 14,
    lineHeight: 23,
    color: Colors.textSecondary,
    marginBottom: 9,
  },

  footerCard: {
    alignItems: "center",
    paddingVertical: 25,
  },

  footerTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: Colors.primary,
  },

  footerText: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 4,
  },

  footerVersion: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 4,
  },

});