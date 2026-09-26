import React from "react";

import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Linking,
  Share,
  Alert,
} from "react-native";

import {
  MessageCircle,
  Phone,
  Share2,
} from "lucide-react-native";


type Props = {
  store: any;
};


export default function StoreContactCard({
  store,
}: Props) {



async function openWhatsApp(){

  if(!store?.whatsapp){

    Alert.alert(
      "Information",
      "Numéro WhatsApp indisponible."
    );

    return;

  }


  const phone =
  store.whatsapp.replace(/\D/g,"");


  const url =
  `https://wa.me/${phone}`;


  try{

    await Linking.openURL(url);

  }
  catch(error){

    console.log(error);

  }

}




async function callStore(){

  if(!store?.whatsapp){

    Alert.alert(
      "Information",
      "Numéro indisponible."
    );

    return;

  }


  try{

    await Linking.openURL(
      `tel:${store.whatsapp}`
    );

  }
  catch(error){

    console.log(error);

  }

}




async function shareStore(){

  try{

    await Share.share({

      message:
      `🏪 ${store?.nom_boutique || "Boutique"}

📍 ${store?.ville || "RDC"}

Découvrez cette boutique sur MarketSev.`

    });


  }
  catch(error){

    console.log(error);

  }

}





return (

<View style={styles.container}>


  <View style={styles.row}>


    <TouchableOpacity

      style={[
        styles.button,
        styles.whatsapp
      ]}

      onPress={openWhatsApp}

    >

      <MessageCircle

        size={28}

        color="#FFFFFF"

      />


      <Text style={styles.buttonText}>

        WhatsApp

      </Text>


    </TouchableOpacity>





    <TouchableOpacity

      style={[
        styles.button,
        styles.call
      ]}

      onPress={callStore}

    >

      <Phone

        size={28}

        color="#FFFFFF"

      />


      <Text style={styles.buttonText}>

        Appeler

      </Text>


    </TouchableOpacity>


  </View>






  <TouchableOpacity

    style={styles.share}

    onPress={shareStore}

  >

    <Share2

      size={24}

      color="#208AEF"

    />


    <Text style={styles.shareText}>

      Partager cette boutique

    </Text>


  </TouchableOpacity>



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

shadowOpacity:0.08,

shadowRadius:10,

elevation:3,

},



row:{

flexDirection:"row",

justifyContent:"space-between",

},



button:{

flex:1,

height:95,

borderRadius:18,

justifyContent:"center",

alignItems:"center",

},



whatsapp:{

backgroundColor:"#25D366",

marginRight:8,

},



call:{

backgroundColor:"#208AEF",

marginLeft:8,

},



buttonText:{

color:"#FFFFFF",

fontSize:16,

fontWeight:"700",

marginTop:8,

},



share:{

marginTop:18,

height:60,

borderRadius:16,

backgroundColor:"#EFF6FF",

borderWidth:1,

borderColor:"#BFDBFE",

flexDirection:"row",

justifyContent:"center",

alignItems:"center",

},



shareText:{

marginLeft:10,

fontSize:16,

fontWeight:"700",

color:"#208AEF",

},


});