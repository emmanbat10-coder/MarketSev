import React from "react";

import {
View,
Text,
StyleSheet,
} from "react-native";

import {
Package,
Heart,
} from "lucide-react-native";


type Props = {

productsCount:number;

favoritesCount:number;

};



export default function StoreStats({

productsCount,

favoritesCount,

}:Props){



return(

<View style={styles.container}>


<View style={styles.box}>


<Package

size={26}

color="#22C55E"

/>


<Text style={styles.number}>

{productsCount}

</Text>


<Text style={styles.label}>

Produits

</Text>


</View>





<View style={styles.box}>


<Heart

size={26}

color="#EF4444"

/>


<Text style={styles.number}>

{favoritesCount}

</Text>


<Text style={styles.label}>

Favoris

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

flexDirection:"row",

justifyContent:"space-around",

marginBottom:20,

shadowColor:"#000",

shadowOpacity:0.06,

shadowRadius:8,

elevation:3,

},


box:{

alignItems:"center",

},


number:{

fontSize:24,

fontWeight:"700",

marginTop:8,

color:"#0F172A",

},


label:{

marginTop:5,

color:"#64748B",

fontSize:14,

},

});