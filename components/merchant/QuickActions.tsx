
import React from "react";

import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from "react-native";

import {
  PackagePlus,
  Package,
  Store,
  Edit3,
  CreditCard,
} from "lucide-react-native";

import { router } from "expo-router";

import { supabase } from "../../services/supabase";


export default function QuickActions({

  onAddProduct,
  onProducts,
  onStore,

}: {

  onAddProduct: () => void;
  onProducts: () => void;
  onStore: () => void;

}) {

  // =====================================================
  // OUVRIR LA BOUTIQUE
  // =====================================================

  async function handleMyStore() {

    try {

      console.log(
        "Recherche de la boutique du commerçant..."
      );

      const {
        data: {
          session,
        },
        error: sessionError,
      } = await supabase.auth.getSession();


      if (sessionError) {

        console.log(
          "Erreur session :",
          sessionError
        );

        Alert.alert(
          "Erreur",
          "Impossible de récupérer votre session."
        );

        return;
      }


      if (!session) {

        Alert.alert(
          "Connexion",
          "Vous devez être connecté."
        );

        return;
      }


      console.log(
        "Utilisateur :",
        session.user.id
      );


      // =================================================
      // RÉCUPÉRER LA BOUTIQUE
      // =================================================

      const {
        data: store,
        error: storeError,
      } = await supabase
        .from("stores")
        .select("id")
        .eq(
          "user_id",
          session.user.id
        )
        .maybeSingle();


      if (storeError) {

        console.log(
          "Erreur récupération boutique :",
          storeError
        );

        Alert.alert(
          "Erreur",
          "Impossible de récupérer votre boutique."
        );

        return;
      }


      if (!store) {

        Alert.alert(
          "Ma boutique",
          "Aucune boutique n'a été trouvée pour votre compte."
        );

        return;
      }


      if (!store.id) {

        Alert.alert(
          "Ma boutique",
          "L'identifiant de votre boutique est introuvable."
        );

        return;
      }


      console.log(
        "Boutique trouvée :",
        store.id
      );


      // =================================================
      // OUVRIR LA PAGE PUBLIQUE DE LA BOUTIQUE
      // =================================================

      router.push({
        pathname: "/store/[id]",
        params: {
          id: String(store.id),
        },
      });


    } catch (error) {

      console.log(
        "Erreur Ma boutique :",
        error
      );

      Alert.alert(
        "Erreur",
        "Impossible d'ouvrir votre boutique."
      );

    }

  }


  return (

    <View style={styles.container}>

      {/* =================================================
          AJOUTER PRODUIT
          ================================================= */}

      <TouchableOpacity
        style={styles.button}
        onPress={onAddProduct}
        activeOpacity={0.75}
      >

        <PackagePlus
          size={25}
          color="#22C55E"
        />

        <Text style={styles.text}>
          Ajouter un produit
        </Text>

      </TouchableOpacity>


      {/* =================================================
          MES PRODUITS
          ================================================= */}

      <TouchableOpacity
        style={styles.button}
        onPress={onProducts}
        activeOpacity={0.75}
      >

        <Package
          size={25}
          color="#208AEF"
        />

        <Text style={styles.text}>
          Mes produits
        </Text>

      </TouchableOpacity>


      {/* =================================================
          MA BOUTIQUE
          ================================================= */}

      <TouchableOpacity
        style={styles.button}
        onPress={handleMyStore}
        activeOpacity={0.75}
      >

        <Store
          size={25}
          color="#22C55E"
        />

        <Text style={styles.text}>
          Ma boutique
        </Text>

      </TouchableOpacity>


      {/* =================================================
          MODIFIER PROFIL
          ================================================= */}

      <TouchableOpacity
        style={styles.button}
        onPress={() =>
          router.push(
            "/merchant/edit-profile"
          )
        }
        activeOpacity={0.75}
      >

        <Edit3
          size={25}
          color="#8B5CF6"
        />

        <Text style={styles.text}>
          Modifier le profil
        </Text>

      </TouchableOpacity>


      {/* =================================================
          ABONNEMENT
          ================================================= */}

      <TouchableOpacity
        style={[
          styles.button,
          styles.subscription,
        ]}
        onPress={() =>
          router.push(
            "/merchant/subscription"
          )
        }
        activeOpacity={0.75}
      >

        <CreditCard
          size={25}
          color="#F59E0B"
        />

        <View>

          <Text style={styles.text}>
            Abonnement
          </Text>

          <Text style={styles.subtitle}>
            Gérer votre plan commerçant
          </Text>

        </View>

      </TouchableOpacity>

    </View>

  );

}


// =======================================================
// STYLES
// =======================================================

const styles = StyleSheet.create({

  container: {

    marginTop: 20,

  },


  button: {

    backgroundColor: "#FFFFFF",

    borderRadius: 18,

    padding: 18,

    marginBottom: 15,

    flexDirection: "row",

    alignItems: "center",

    shadowColor: "#000",

    shadowOpacity: 0.05,

    shadowRadius: 8,

    elevation: 2,

  },


  subscription: {

    borderWidth: 1,

    borderColor: "#FCD34D",

  },


  text: {

    marginLeft: 15,

    fontSize: 16,

    fontWeight: "700",

    color: "#0F172A",

  },


  subtitle: {

    marginLeft: 15,

    marginTop: 4,

    fontSize: 13,

    color: "#64748B",

  },

});

