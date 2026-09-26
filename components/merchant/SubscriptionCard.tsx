import React from "react";

import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from "react-native";

import {
  Star,
  ChevronRight,
} from "lucide-react-native";

import { Colors } from "../../constants/colors";
import { Spacing } from "../../constants/spacing";



interface SubscriptionCardProps {

onPress: () => void;

subscription?: {

plan: string;

status: string;

end_date: string;

} | null;

}



export default function SubscriptionCard({

onPress,

subscription,

}: SubscriptionCardProps) {



return (

<View style={styles.container}>


<View style={styles.header}>


<View style={styles.iconBox}>

<Star

size={28}

color="#F59E0B"

/>

</View>



<View>

<Text style={styles.title}>

Abonnement

</Text>


<Text style={styles.plan}>

Plan actuel : {subscription?.plan || "Aucun"}

Statut : {subscription?.status || "Non actif"}

Expiration : {subscription?.end_date || "-"}

</Text>

</View>


</View>






<Text style={styles.description}>

Développez votre boutique avec plus de visibilité

et profitez des futures fonctionnalités Premium

de MarketSev.

</Text>







<TouchableOpacity

style={styles.button}

onPress={onPress}

activeOpacity={0.8}

>


<Text style={styles.buttonText}>

Gérer mon abonnement

</Text>


<ChevronRight

size={20}

color={Colors.white}

/>


</TouchableOpacity>




</View>

);

}




const styles = StyleSheet.create({


container:{

backgroundColor:"#FEF3C7",

borderRadius:Spacing.borderRadiusLarge,

padding:Spacing.xl,

marginTop:Spacing.lg,

},



header:{

flexDirection:"row",

alignItems:"center",

},



iconBox:{

width:55,

height:55,

borderRadius:28,

backgroundColor:"#FFFFFF",

justifyContent:"center",

alignItems:"center",

},



title:{

fontSize:20,

fontWeight:"700",

color:Colors.text,

marginLeft:15,

},



plan:{

fontSize:14,

color:Colors.textSecondary,

marginLeft:15,

marginTop:3,

},



description:{

marginTop:18,

fontSize:14,

lineHeight:21,

color:Colors.textSecondary,

},



button:{

marginTop:20,

backgroundColor:Colors.primary,

height:50,

borderRadius:25,

flexDirection:"row",

alignItems:"center",

justifyContent:"center",

},



buttonText:{

color:Colors.white,

fontSize:15,

fontWeight:"700",

marginRight:8,

},


});