import React, { useEffect, useState } from "react";

import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
} from "react-native";

import {
  MapPin,
  Phone,
  Store,
  User,
  MessageCircle,
} from "lucide-react-native";

import { useLocalSearchParams } from "expo-router";

import { supabase } from "../../services/supabase";



export default function MerchantDetails(){


const { id } = useLocalSearchParams();



const [shop,setShop] = useState<any>(null);

const [loading,setLoading] = useState(true);





useEffect(()=>{

loadShop();

},[]);





async function loadShop(){


const {

data,

error

} = await supabase

.from("merchants")

.select("*")

.eq("id",id)

.single();




if(!error){

setShop(data);

}



setLoading(false);


}






if(loading){

return(

<View style={styles.loading}>

<ActivityIndicator

size="large"

color="#22C55E"

/>

</View>

);

}

if(!shop){

return(

<View style={styles.empty}>

<Store

size={50}

color="#22C55E"

/>


<Text style={styles.emptyText}>

Boutique introuvable

</Text>


</View>

);

}



return(

<ScrollView

showsVerticalScrollIndicator={false}

contentContainerStyle={styles.container}

>





{

shop.shop_image ?


<Image

source={{uri:shop.shop_image}}

style={styles.image}

/>


:


<View style={styles.imagePlaceholder}>


<Store

size={50}

color="#22C55E"

/>


</View>


}







<Text style={styles.title}>

{shop.shop_name}

</Text>





<Text style={styles.category}>

{shop.category || "Commerce"}

</Text>








<View style={styles.infoBox}>


<View style={styles.row}>


<User

size={20}

color="#22C55E"

/>



<Text style={styles.text}>

Responsable : {shop.owner_name}

</Text>


</View>







<View style={styles.row}>


<Phone

size={20}

color="#22C55E"

/>



<Text style={styles.text}>

{shop.phone}

</Text>


</View>

<View style={styles.row}>


<MapPin

size={20}

color="#22C55E"

/>



<Text style={styles.text}>

{shop.city}

{shop.commune ? `, ${shop.commune}` : ""}

{shop.quartier ? `, ${shop.quartier}` : ""}

{shop.avenue ? `, ${shop.avenue}` : ""}

</Text>


</View>





</View>







<View style={styles.buttons}>



<TouchableOpacity

style={styles.callButton}

onPress={()=>{

Alert.alert(

"Appel",

`Appeler ${shop.phone}`

);

}}

>


<Phone

size={20}

color="#FFFFFF"

/>



<Text style={styles.buttonText}>

Appeler

</Text>


</TouchableOpacity>







<TouchableOpacity

style={styles.whatsappButton}

onPress={()=>{

Alert.alert(

"WhatsApp",

`Contacter ${shop.whatsapp || shop.phone}`

);

}}

>


<MessageCircle

size={20}

color="#FFFFFF"

/>



<Text style={styles.buttonText}>

WhatsApp

</Text>


</TouchableOpacity>



</View>





</ScrollView>


);


}

const styles = StyleSheet.create({


loading:{

flex:1,

justifyContent:"center",

alignItems:"center",

},



container:{

flexGrow:1,

backgroundColor:"#F8FAFC",

padding:20,

},



image:{

width:"100%",

height:220,

borderRadius:20,

},



imagePlaceholder:{

width:"100%",

height:220,

borderRadius:20,

backgroundColor:"#DCFCE7",

alignItems:"center",

justifyContent:"center",

},



title:{

fontSize:26,

fontWeight:"bold",

color:"#111827",

marginTop:20,

},



category:{

fontSize:16,

color:"#22C55E",

fontWeight:"bold",

marginTop:5,

},



infoBox:{

backgroundColor:"#FFFFFF",

borderRadius:18,

padding:15,

marginTop:20,

borderWidth:1,

borderColor:"#E2E8F0",

},



row:{

flexDirection:"row",

alignItems:"center",

marginBottom:15,

},



text:{

marginLeft:10,

fontSize:15,

color:"#475569",

flex:1,

},



buttons:{

flexDirection:"row",

justifyContent:"space-between",

marginTop:25,

},



callButton:{

backgroundColor:"#22C55E",

height:50,

borderRadius:15,

flex:1,

marginRight:8,

flexDirection:"row",

alignItems:"center",

justifyContent:"center",

},



whatsappButton:{

backgroundColor:"#208AEF",

height:50,

borderRadius:15,

flex:1,

marginLeft:8,

flexDirection:"row",

alignItems:"center",

justifyContent:"center",

},



buttonText:{

color:"#FFFFFF",

fontWeight:"bold",

marginLeft:8,

},



empty:{

flex:1,

justifyContent:"center",

alignItems:"center",

},



emptyText:{

marginTop:15,

fontSize:16,

color:"#64748B",

},


});