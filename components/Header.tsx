import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useTheme } from "../lib/settings/ThemeContext";


export default function Header() {

  const { darkMode } = useTheme();


  return (

    <View
      style={[
        styles.container,
        darkMode && styles.darkContainer,
      ]}
    >

      <View>

        <Text style={styles.logo}>
          🛒 MarketSev
        </Text>


        <Text
          style={[
            styles.subtitle,
            darkMode && styles.darkText,
          ]}
        >
          Trouvez tout près de chez vous
        </Text>

      </View>



      <View
        style={[
          styles.notification,
          darkMode && styles.darkNotification,
        ]}
      >

        <Text style={styles.bell}>
          🔔
        </Text>

      </View>


    </View>

  );

}



const styles = StyleSheet.create({

  container:{
    backgroundColor:"#FFFFFF",
    paddingHorizontal:20,
    paddingTop:50,
    paddingBottom:20,
    flexDirection:"row",
    justifyContent:"space-between",
    alignItems:"center",
  },


  darkContainer:{
    backgroundColor:"#121212",
  },


  logo:{
    fontSize:26,
    fontWeight:"bold",
    color:"#1FAF5A",
  },


  subtitle:{
    marginTop:5,
    fontSize:14,
    color:"#555555",
  },


  darkText:{
    color:"#DDDDDD",
  },


  notification:{
    width:45,
    height:45,
    borderRadius:25,
    backgroundColor:"#E8F8EF",
    justifyContent:"center",
    alignItems:"center",
  },


  darkNotification:{
    backgroundColor:"#333333",
  },


  bell:{
    fontSize:22,
  },

});