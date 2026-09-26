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

import { Colors } from "../../constants/colors";
import { Spacing } from "../../constants/spacing";



interface StatisticsCardProps {

  products: number;

  favorites: number;

}



export default function StatisticsCard({

  products,

  favorites,

}: StatisticsCardProps) {



return (

<View style={styles.container}>


<Text style={styles.title}>

📊 Statistiques

</Text>



<View style={styles.stats}>


<View style={styles.statItem}>


<View style={[
  styles.iconBox,
  {
    backgroundColor: Colors.lightGreen
  }
]}>

<Package

size={26}

color={Colors.primary}

/>

</View>



<Text style={styles.number}>

{products}

</Text>



<Text style={styles.label}>

Produits

</Text>


</View>







<View style={styles.statItem}>


<View style={[
  styles.iconBox,
  {
    backgroundColor:"#FCE7F3"
  }
]}>

<Heart

size={26}

color="#EC4899"

/>

</View>



<Text style={styles.number}>

{favorites}

</Text>



<Text style={styles.label}>

Favoris

</Text>


</View>




</View>


</View>

);


}




const styles = StyleSheet.create({


container:{

backgroundColor:Colors.card,

borderRadius:Spacing.borderRadiusLarge,

padding:Spacing.xl,

marginTop:Spacing.lg,

},



title:{

fontSize:20,

fontWeight:"700",

color:Colors.text,

marginBottom:20,

},



stats:{

flexDirection:"row",

justifyContent:"space-around",

},



statItem:{

alignItems:"center",

},



iconBox:{

width:55,

height:55,

borderRadius:28,

justifyContent:"center",

alignItems:"center",

},



number:{

fontSize:25,

fontWeight:"700",

color:Colors.text,

marginTop:10,

},



label:{

fontSize:14,

color:Colors.textSecondary,

marginTop:4,

},


});