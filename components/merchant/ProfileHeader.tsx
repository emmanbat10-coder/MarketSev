import React from "react";

import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
} from "react-native";

import {
  Store,
  MapPin,
  Edit,
} from "lucide-react-native";

import { Colors } from "../../constants/colors";
import { Spacing } from "../../constants/spacing";

interface ProfileHeaderProps {
  store: any;
  onEdit: () => void;
}

export default function ProfileHeader({
  store,
  onEdit,
}: ProfileHeaderProps) {

  // =====================================================
  // IMAGE DE LA BOUTIQUE
  // =====================================================

  const storeImage =
    store?.image ||
    store?.image_url ||
    store?.logo ||
    store?.photo ||
    null;


  // =====================================================
  // NOM DE LA BOUTIQUE
  // =====================================================

  const storeName =
    store?.nom_boutique ||
    store?.name ||
    "Ma boutique";


  // =====================================================
  // VILLE
  // =====================================================

  const storeCity =
    store?.ville ||
    store?.city ||
    "RDC";


  return (
    <View style={styles.container}>

      {/* =================================================
          LOGO
          ================================================= */}

      <View style={styles.storeAvatar}>

        {storeImage ? (

          <Image
            source={{
              uri: String(storeImage),
            }}
            style={styles.storeImage}
            resizeMode="cover"
          />

        ) : (

          <Store
            size={45}
            color={Colors.primary}
          />

        )}

      </View>


      {/* =================================================
          NOM
          ================================================= */}

      <Text
        style={styles.storeName}
        numberOfLines={2}
      >
        {storeName}
      </Text>


      {/* =================================================
          LOCALISATION
          ================================================= */}

      <View style={styles.location}>

        <MapPin
          size={18}
          color={Colors.textSecondary}
        />

        <Text
          style={styles.city}
          numberOfLines={1}
        >
          {storeCity}
        </Text>

      </View>


      {/* =================================================
          MESSAGE
          ================================================= */}

      <Text style={styles.welcome}>
        👋 Bienvenue sur votre espace commerçant.
        {"\n"}
        Gérez votre boutique et vos produits facilement.
      </Text>


      {/* =================================================
          MODIFIER
          ================================================= */}

      <TouchableOpacity
        style={styles.editButton}
        activeOpacity={0.75}
        onPress={() => {

          console.log(
            "================================="
          );

          console.log(
            "MODIFIER LA BOUTIQUE CLIQUÉ"
          );

          console.log(
            "================================="
          );

          onEdit();

        }}
      >

        <Edit
          size={20}
          color={Colors.white}
        />

        <Text style={styles.editText}>
          Modifier la boutique
        </Text>

      </TouchableOpacity>

    </View>
  );
}


// =======================================================
// STYLES
// =======================================================

const styles = StyleSheet.create({

  container: {
    backgroundColor: Colors.card,
    borderRadius: Spacing.borderRadiusLarge,
    padding: Spacing.xl,
    alignItems: "center",

    // Important pour séparer le header
    // des éléments qui se trouvent dessous.
    marginBottom: 16,

    // Aucun positionnement absolu
    // qui pourrait bloquer les boutons.
    position: "relative",

    width: "100%",
  },


  storeAvatar: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: Colors.lightGreen,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },


  storeImage: {
    width: "100%",
    height: "100%",
  },


  storeName: {
    fontSize: 24,
    fontWeight: "700",
    color: Colors.text,
    marginTop: 15,
    textAlign: "center",
    maxWidth: "100%",
  },


  location: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
  },


  city: {
    marginLeft: 5,
    fontSize: 15,
    color: Colors.textSecondary,
  },


  welcome: {
    textAlign: "center",
    marginTop: 15,
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
  },


  editButton: {
    marginTop: 20,

    backgroundColor: Colors.primary,

    paddingHorizontal: 25,
    paddingVertical: 13,

    borderRadius: 30,

    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",

    // Important : le bouton doit avoir
    // sa propre zone tactile.
    minHeight: 48,

    elevation: 2,
  },


  editText: {
    color: Colors.white,
    fontWeight: "700",
    marginLeft: 8,
    fontSize: 15,
  },

});