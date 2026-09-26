import React from "react";

import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
} from "react-native";

import {
  Package,
} from "lucide-react-native";

import { router } from "expo-router";


type Props = {

  products:any[];

};



export default function StoreProducts({

  products,

}:Props){



return(

<View style={styles.container}>


<View style={styles.titleRow}>


<Package

size={22}

color="#22C55E"

/>


<Text style={styles.title}>

Produits de la boutique

</Text>


</View>





{

products && products.length > 0 ?

<View style={styles.grid}>


{

products.map((product)=>(


<TouchableOpacity

key={product.id}

style={styles.card}

onPress={()=>


router.push(
`/product/${product.id}`
)

}

>


{

product.image1 ?

<Image

source={{
uri:product.image1
}}

style={styles.image}

/>

:

<View style={styles.emptyImage}>

<Text>

📦

</Text>

</View>

}





<Text

numberOfLines={1}

style={styles.name}

>

{product.nom}

</Text>




<Text style={styles.price}>

{product.prix}

{product.currency || " USD"}

</Text>




<Text style={styles.available}>

{

product.disponible

?

"Disponible"

:

"Indisponible"

}

</Text>


</TouchableOpacity>


))

}


</View>

:

<Text style={styles.empty}>

Aucun produit disponible

</Text>

}



</View>

);

}





const styles = StyleSheet.create({


container:{

backgroundColor:"#FFFFFF",

borderRadius:20,

padding:20,

marginBottom:20,

},



titleRow:{

flexDirection:"row",

alignItems:"center",

marginBottom:20,

},



title:{

fontSize:20,

fontWeight:"700",

marginLeft:10,

color:"#0F172A",

},



grid:{

flexDirection:"row",

flexWrap:"wrap",

justifyContent:"space-between",

},



card:{

width:"48%",

backgroundColor:"#F8FAFC",

borderRadius:15,

padding:10,

marginBottom:15,

},



image:{

width:"100%",

height:120,

borderRadius:12,

},



emptyImage:{

width:"100%",

height:120,

borderRadius:12,

backgroundColor:"#E2E8F0",

justifyContent:"center",

alignItems:"center",

},



name:{

fontSize:15,

fontWeight:"600",

marginTop:10,

color:"#0F172A",

},



price:{

fontSize:16,

fontWeight:"700",

color:"#22C55E",

marginTop:6,

},



available:{

fontSize:12,

color:"#64748B",

marginTop:5,

},



empty:{

textAlign:"center",

color:"#64748B",

},

});