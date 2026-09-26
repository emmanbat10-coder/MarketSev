import React from "react";
import { View, Text, StyleSheet } from "react-native";

export default function Help(){

  return(
    <View style={styles.container}>
      <Text style={styles.text}>
        Centre d'aide MarketSev
      </Text>
    </View>
  );

}

const styles = StyleSheet.create({

  container:{
    flex:1,
    justifyContent:"center",
    alignItems:"center",
    backgroundColor:"#F8FAFC",
  },

  text:{
    fontSize:20,
    fontWeight:"bold",
  },

});