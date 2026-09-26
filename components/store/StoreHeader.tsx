import React from "react";

import {
View,
Text,
StyleSheet,
Image,
} from "react-native";

import {
MapPin,
BadgeCheck,
} from "lucide-react-native";

type Props={

store:any;

};

export default function StoreHeader({

store,

}:Props){

return(

<View style={styles.container}>

<View style={styles.banner}/>

<View style={styles.logoContainer}>

{

store?.image ?

<Image

source={{
uri:store.image
}}

style={styles.logo}

/>

:

<View style={styles.placeholder}>

<Text style={styles.placeholderText}>

🏪

</Text>

</View>

}

</View>

<Text style={styles.name}>

{store?.nom_boutique || "Ma boutique"}

</Text>

<View style={styles.badge}>

<BadgeCheck
size={18}
color="#22C55E"
/>

<Text style={styles.badgeText}>

Boutique vérifiée

</Text>

</View>

<View style={styles.location}>

<MapPin
size={18}
color="#64748B"
/>

<Text style={styles.locationText}>

{store?.ville || "RDC"}

</Text>

</View>
<View style={styles.memberCard}>

  <Text style={styles.memberTitle}>
    Bienvenue sur MarketSev
  </Text>

  <Text style={styles.memberSubtitle}>
    Boutique active • Prête à recevoir des clients
  </Text>

</View>

</View>

);
}
const styles = StyleSheet.create({

container:{
backgroundColor:"#FFFFFF",
borderRadius:24,
overflow:"hidden",
marginBottom:20,
shadowColor:"#000",
shadowOpacity:0.08,
shadowRadius:12,
elevation:4,
},

banner:{
height:120,
backgroundColor:"#22C55E",
},

logoContainer:{
alignItems:"center",
marginTop:-60,
},

logo:{
width:120,
height:120,
borderRadius:60,
borderWidth:5,
borderColor:"#FFFFFF",
backgroundColor:"#FFFFFF",
},

placeholder:{
width:120,
height:120,
borderRadius:60,
backgroundColor:"#DCFCE7",
justifyContent:"center",
alignItems:"center",
borderWidth:5,
borderColor:"#FFFFFF",
},

placeholderText:{
fontSize:50,
},

name:{
marginTop:15,
fontSize:24,
fontWeight:"700",
textAlign:"center",
color:"#0F172A",
},

badge:{
marginTop:12,
alignSelf:"center",
backgroundColor:"#DCFCE7",
paddingHorizontal:14,
paddingVertical:8,
borderRadius:20,
flexDirection:"row",
alignItems:"center",
},

badgeText:{
marginLeft:6,
fontSize:14,
fontWeight:"600",
color:"#166534",
},

location:{
marginTop:15,
marginBottom:20,
justifyContent:"center",
alignItems:"center",
flexDirection:"row",
},

locationText:{
marginLeft:6,
fontSize:16,
color:"#64748B",
},

memberCard:{
marginHorizontal:20,
marginBottom:25,
padding:16,
backgroundColor:"#F8FAFC",
borderRadius:16,
},

memberTitle:{
fontSize:16,
fontWeight:"700",
color:"#0F172A",
},

memberSubtitle:{
marginTop:6,
fontSize:14,
color:"#64748B",
},

});