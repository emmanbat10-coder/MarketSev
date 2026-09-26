import React from "react";
import {
  View,
  StyleSheet,
} from "react-native";

export default function AppCard({children}:any){

return(

<View style={styles.card}>
{children}
</View>

);

}

const styles=StyleSheet.create({

card:{
backgroundColor:"#fff",
padding:20,
borderRadius:18,
marginVertical:10,

shadowColor:"#000",
shadowOpacity:0.1,
shadowRadius:10,

elevation:4,

},

});