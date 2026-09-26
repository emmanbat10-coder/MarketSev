import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet
} from "react-native";
import { router } from "expo-router";

export default function MerchantHome() {

  return (
    <View style={styles.container}>

      <Text style={styles.title}>
        Espace commerçant
      </Text>

      <TouchableOpacity
        style={styles.button}
        onPress={() => router.push("/merchant/add")}
      >
        <Text style={styles.text}>
          ➕ Ajouter un produit
        </Text>
      </TouchableOpacity>


      <TouchableOpacity
  style={styles.button}
  onPress={() => router.push("/merchant/products")}
>
  <Text style={styles.text}>
    📦 Mes produits
  </Text>
</TouchableOpacity>


      <TouchableOpacity
        style={styles.button}
        onPress={() => router.push("/merchant/create-store")}
      >
        <Text style={styles.text}>
          🏪 Enregistrer ma boutique
        </Text>
      </TouchableOpacity>

    </View>
  );
}


const styles = StyleSheet.create({

  container:{
    flex:1,
    backgroundColor:"#F5F9FF",
    padding:20,
    justifyContent:"center",
  },

  title:{
    fontSize:28,
    fontWeight:"bold",
    color:"#1565C0",
    textAlign:"center",
    marginBottom:40,
  },

  button:{
    backgroundColor:"#1FAF5A",
    padding:18,
    borderRadius:12,
    marginBottom:15,
  },

  text:{
    color:"#fff",
    fontSize:17,
    fontWeight:"bold",
    textAlign:"center",
  }

});