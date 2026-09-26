import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useTheme } from "../lib/settings/ThemeContext";


type Props = {
  name: string;
  emoji: string;
};


export default function CategoryCard({ name, emoji }: Props) {

  const { darkMode } = useTheme();


  return (

    <View
      style={[
        styles.card,
        darkMode && styles.darkCard,
      ]}
    >

      <Text style={styles.emoji}>
        {emoji}
      </Text>


      <Text
        style={[
          styles.name,
          darkMode && styles.darkText,
        ]}
      >
        {name}
      </Text>


    </View>

  );

}



const styles = StyleSheet.create({

  card:{
    width:90,
    height:90,
    backgroundColor:"#FFFFFF",
    borderRadius:15,
    justifyContent:"center",
    alignItems:"center",
    marginRight:12,
    borderWidth:1,
    borderColor:"#D8EDE0",
  },


  darkCard:{
    backgroundColor:"#222222",
    borderColor:"#444444",
  },


  emoji:{
    fontSize:30,
  },


  name:{
    marginTop:8,
    fontSize:12,
    color:"#333333",
    fontWeight:"600",
  },


  darkText:{
    color:"#FFFFFF",
  },

});