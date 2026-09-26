import React from "react";
import { View, TextInput, StyleSheet } from "react-native";
import { useTheme } from "../lib/settings/ThemeContext";


export default function SearchBar() {

  const { darkMode } = useTheme();


  return (

    <View
      style={[
        styles.container,
        darkMode && styles.darkContainer,
      ]}
    >

      <TextInput

        style={[
          styles.input,
          darkMode && styles.darkInput,
        ]}

        placeholder="Rechercher un produit, un magasin..."

        placeholderTextColor={
          darkMode ? "#AAAAAA" : "#777"
        }

      />

    </View>

  );

}



const styles = StyleSheet.create({

  container:{
    paddingHorizontal:20,
    paddingVertical:10,
    backgroundColor:"#FFFFFF",
  },


  darkContainer:{
    backgroundColor:"#121212",
  },


  input:{
    height:50,
    backgroundColor:"#F2F7F4",
    borderRadius:25,
    paddingHorizontal:20,
    fontSize:15,
    color:"#333",
    borderWidth:1,
    borderColor:"#D8EDE0",
  },


  darkInput:{
    backgroundColor:"#222222",
    color:"#FFFFFF",
    borderColor:"#444444",
  },

});