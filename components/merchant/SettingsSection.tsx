import React from "react";

import {
  View,
  Text,
  StyleSheet,
} from "react-native";

import {
  UserRound,
  Languages,
  Moon,
  Bell,
  CircleHelp,
  FileText,
  ShieldCheck,
  Info,
} from "lucide-react-native";

import MenuItem from "./MenuItem";

import { Colors } from "../../constants/colors";
import { Spacing } from "../../constants/spacing";


interface SettingsSectionProps {

  onEdit: () => void;

  onLanguage: () => void;

  onDarkMode: () => void;

  onNotifications: () => void;

  onHelp: () => void;

  onTerms: () => void;

  onPrivacy: () => void;

  onAbout: () => void;

}


export default function SettingsSection({

  onEdit,

  onLanguage,

  onDarkMode,

  onNotifications,

  onHelp,

  onTerms,

  onPrivacy,

  onAbout,

}: SettingsSectionProps) {


  return (

    <View style={styles.container}>

      {/* =====================================================
          TITRE
      ===================================================== */}

      <Text style={styles.title}>
        ⚙️ Paramètres
      </Text>


      {/* =====================================================
          MODIFIER LE PROFIL
      ===================================================== */}

      <MenuItem

        title="Modifier le profil"

        icon={
          <UserRound
            size={22}
            color={Colors.primary}
          />
        }

        onPress={onEdit}

      />


    


     


     


      {/* =====================================================
          AIDE
      ===================================================== */}

      <MenuItem

        title="Aide"

        icon={
          <CircleHelp
            size={22}
            color={Colors.primary}
          />
        }

        onPress={onHelp}

      />


      {/* =====================================================
          CONDITIONS D'UTILISATION
      ===================================================== */}

      <MenuItem

        title="Conditions d'utilisation"

        icon={
          <FileText
            size={22}
            color={Colors.primary}
          />
        }

        onPress={onTerms}

      />


      {/* =====================================================
          CONFIDENTIALITÉ
      ===================================================== */}

      <MenuItem

        title="Confidentialité"

        icon={
          <ShieldCheck
            size={22}
            color={Colors.primary}
          />
        }

        onPress={onPrivacy}

      />


      {/* =====================================================
          À PROPOS
      ===================================================== */}

      <MenuItem

        title="À propos de MarketSev"

        icon={
          <Info
            size={22}
            color={Colors.primary}
          />
        }

        onPress={onAbout}

      />

    </View>

  );

}


const styles = StyleSheet.create({

  container: {

    backgroundColor: Colors.card,

    borderRadius:
      Spacing.borderRadiusLarge,

    padding:
      Spacing.lg,

    marginTop:
      Spacing.lg,

    marginBottom:
      Spacing.lg,

  },


  title: {

    fontSize: 20,

    fontWeight: "700",

    color: Colors.text,

    marginBottom: 15,

  },

});