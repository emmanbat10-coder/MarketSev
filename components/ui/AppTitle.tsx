import React from "react";
import {
Text,
StyleSheet,
} from "react-native";

export default function AppTitle({children}:any){

return(

<Text style={styles.title}>
{children}
</Text>

);

}

const styles=StyleSheet.create({

title:{
fontSize:28,
fontWeight:"bold",
color:"#1565C0",
textAlign:"center",
marginBottom:20,
},

});