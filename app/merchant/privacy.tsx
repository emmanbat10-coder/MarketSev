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
  ShieldCheck,
  User,
  Lock,
  Eye,
  Database,
  Bell,
} from "lucide-react-native";

import { Colors } from "../../constants/colors";
import { Spacing } from "../../constants/spacing";

interface SectionProps {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}

export default function Privacy() {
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

          <ShieldCheck
            size={22}
            color={Colors.primary}
          />

          <Text style={styles.headerTitle}>
            Confidentialité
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
            Votre confidentialité compte
          </Text>

          <Text style={styles.heroText}>
            MarketSev accorde une grande importance à
            la protection des informations de ses
            utilisateurs et commerçants.
          </Text>

        </View>


        {/* 1 */}

        <Section
          title="1. Informations collectées"
          icon={
            <User
              size={22}
              color={Colors.primary}
            />
          }
        >

          <Text style={styles.paragraph}>
            Lorsque vous utilisez MarketSev, certaines
            informations peuvent être nécessaires au
            fonctionnement de votre compte et de votre
            boutique.
          </Text>

          <Text style={styles.paragraph}>
            Il peut notamment s'agir de votre nom,
            numéro de téléphone, adresse e-mail,
            informations de boutique et informations
            relatives aux produits publiés.
          </Text>

        </Section>


        {/* 2 */}

        <Section
          title="2. Utilisation des informations"
          icon={
            <Database
              size={22}
              color={Colors.primary}
            />
          }
        >

          <Text style={styles.paragraph}>
            Les informations sont utilisées pour fournir
            les fonctionnalités de MarketSev, gérer les
            comptes et permettre la présentation des
            boutiques et produits.
          </Text>

          <Text style={styles.paragraph}>
            Elles peuvent également permettre
            d'améliorer la sécurité et la qualité du
            service.
          </Text>

        </Section>


        {/* 3 */}

        <Section
          title="3. Protection des données"
          icon={
            <Lock
              size={22}
              color={Colors.primary}
            />
          }
        >

          <Text style={styles.paragraph}>
            MarketSev met en place des mesures destinées
            à protéger les informations des utilisateurs
            contre les accès non autorisés.
          </Text>

          <Text style={styles.paragraph}>
            Les utilisateurs doivent également protéger
            leurs informations de connexion et éviter de
            partager leur mot de passe.
          </Text>

        </Section>


        {/* 4 */}

        <Section
          title="4. Visibilité des informations"
          icon={
            <Eye
              size={22}
              color={Colors.primary}
            />
          }
        >

          <Text style={styles.paragraph}>
            Certaines informations liées à une boutique
            ou à un produit peuvent être visibles par les
            utilisateurs de MarketSev.
          </Text>

          <Text style={styles.paragraph}>
            Les commerçants doivent donc vérifier les
            informations avant de les publier.
          </Text>

        </Section>


        {/* 5 */}

        <Section
          title="5. Notifications"
          icon={
            <Bell
              size={22}
              color={Colors.primary}
            />
          }
        >

          <Text style={styles.paragraph}>
            MarketSev peut envoyer des notifications
            nécessaires au fonctionnement du compte,
            notamment concernant les produits, la
            boutique ou l'abonnement.
          </Text>

        </Section>


        {/* 6 */}

        <Section title="6. Suppression des informations">

          <Text style={styles.paragraph}>
            Les demandes concernant la modification ou
            la suppression d'informations personnelles
            pourront être traitées selon les
            fonctionnalités disponibles sur MarketSev.
          </Text>

        </Section>


        {/* 7 */}

        <Section title="7. Évolution de cette politique">

          <Text style={styles.paragraph}>
            Cette politique de confidentialité peut être
            mise à jour lorsque les fonctionnalités de
            MarketSev évoluent.
          </Text>

        </Section>


        {/* FOOTER */}

        <View style={styles.footerCard}>

          <Text style={styles.footerTitle}>
            MarketSev
          </Text>

          <Text style={styles.footerText}>
            Politique de confidentialité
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