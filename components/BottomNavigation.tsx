import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { router } from "expo-router";

export default function BottomNavigation() {
  return (
    <View style={styles.container}>

      <TouchableOpacity style={styles.item}>
        <Text style={styles.icon}>🏠</Text>
        <Text style={styles.text}>Accueil</Text>
      </TouchableOpacity>


      <TouchableOpacity style={styles.item}>
        <Text style={styles.icon}>🔍</Text>
        <Text style={styles.text}>Recherche</Text>
      </TouchableOpacity>


      <TouchableOpacity style={styles.item}>
        <Text style={styles.icon}>🛒</Text>
        <Text style={styles.text}>Panier</Text>
      </TouchableOpacity>


      <TouchableOpacity
  style={styles.item}
  onPress={() => router.push("/profile")}
>
  <Text style={styles.icon}>👤</Text>
  <Text style={styles.text}>Compte</Text>
</TouchableOpacity>

    </View>
  );
}


const styles = StyleSheet.create({

  container: {
    height: 75,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    borderTopWidth: 1,
    borderColor: "#D8EDE0",
  },


  item: {
    alignItems: "center",
  },


  icon: {
    fontSize: 24,
  },


  text: {
    marginTop: 5,
    fontSize: 12,
    color: "#333333",
  },

});