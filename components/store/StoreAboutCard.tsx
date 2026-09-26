import React from "react";

import {
  View,
  Text,
  StyleSheet,
} from "react-native";

import {
  MapPin,
  Building2,
  Home,
  Navigation,
  Store,
  CalendarDays,
} from "lucide-react-native";


type Props = {

  store:any;

};



export default function StoreAboutCard({

  store,

}:Props){



return(

<View style={styles.container}>


<Text style={styles.title}>

À propos de la boutique

</Text>





<View style={styles.item}>

<MapPin

size={22}

color="#22C55E"

/>

<Text style={styles.label}>

Ville

</Text>

<Text style={styles.value}>

{store?.ville || "Non renseigné"}

</Text>

</View>





<View style={styles.item}>

<Building2

size={22}

color="#208AEF"

/>

<Text style={styles.label}>

Commune

</Text>

<Text style={styles.value}>

{store?.commune || "Non renseigné"}

</Text>

</View>





<View style={styles.item}>

<Home

size={22}

color="#8B5CF6"

/>

<Text style={styles.label}>

Quartier

</Text>

<Text style={styles.value}>

{store?.quartier || "Non renseigné"}

</Text>

</View>





<View style={styles.item}>

<Navigation

size={22}

color="#F59E0B"

/>

<Text style={styles.label}>

Avenue

</Text>

<Text style={styles.value}>

{store?.avenue || "Non renseigné"}

</Text>

</View>





<View style={styles.item}>

<Store

size={22}

color="#EF4444"

/>

<Text style={styles.label}>

Numéro magasin

</Text>

<Text style={styles.value}>

{store?.numero_magasin || "Non renseigné"}

</Text>

</View>





<View style={styles.item}>

<CalendarDays

size={22}

color="#64748B"

/>

<Text style={styles.label}>

Membre depuis

</Text>

<Text style={styles.value}>

{store?.created_at
?
new Date(store.created_at).getFullYear()
:
"2026"}

</Text>

</View>



</View>

);

}





const styles = StyleSheet.create({


container:{

backgroundColor:"#FFFFFF",

borderRadius:20,

padding:20,

marginBottom:20,

shadowColor:"#000",

shadowOpacity:0.06,

shadowRadius:8,

elevation:3,

},



title:{

fontSize:20,

fontWeight:"700",

color:"#0F172A",

marginBottom:20,

},



item:{

flexDirection:"row",

alignItems:"center",

paddingVertical:12,

borderBottomWidth:1,

borderBottomColor:"#F1F5F9",

},



label:{

marginLeft:12,

fontSize:15,

color:"#64748B",

flex:1,

},



value:{

fontSize:15,

fontWeight:"600",

color:"#0F172A",

},


});