import React, {
  useState,
} from "react";

import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Image,
  ScrollView,
  Alert,
  ActivityIndicator,
} from "react-native";

import * as ImagePicker from "expo-image-picker";

import {
  Store,
  Phone,
  MapPin,
  User,
  Camera,
  Mail,
  Lock,
  Clock,
  FileText,
} from "lucide-react-native";

import {
  useRouter,
} from "expo-router";

import {
  supabase,
} from "../../services/supabase";



export default function MerchantRegister(){


  const router = useRouter();



  const [shopName,setShopName] = useState("");

  const [ownerName,setOwnerName] = useState("");

  const [phone,setPhone] = useState("");

  const [whatsapp,setWhatsapp] = useState("");

  const [email,setEmail] = useState("");

  const [password,setPassword] = useState("");

  const [city,setCity] = useState("");

  const [commune,setCommune] = useState("");

  const [quartier,setQuartier] = useState("");

  const [avenue,setAvenue] = useState("");

  const [shopNumber,setShopNumber] = useState("");



  const [description,setDescription] = useState("");

  const [horaires,setHoraires] = useState("");

  const [meuble,setMeuble] = useState("");



  const [shopImage,setShopImage] = useState<string | null>(null);

  const [loading,setLoading] = useState(false);

  async function pickImage(){

  const permission =

    await ImagePicker.requestMediaLibraryPermissionsAsync();



  if(!permission.granted){

    Alert.alert(

      "Permission refusée",

      "Autorisez l'accès aux images"

    );

    return;

  }



  const result =

    await ImagePicker.launchImageLibraryAsync({

      mediaTypes:["images"],

      quality:0.8,

    });



  if(!result.canceled){

    setShopImage(

      result.assets[0].uri

    );

  }

}





async function uploadImage(){

  if(!shopImage){

    return null;

  }



  try{


    const response = await fetch(shopImage);


    const blob = await response.blob();



    const fileName =

      `boutique-${Date.now()}.jpg`;



    const {

      error

    } = await supabase.storage

    .from("boutiques")

    .upload(

      fileName,

      blob,

      {

        contentType:"image/jpeg",

      }

    );



    if(error){

      console.log(

        "Erreur upload image:",

        error

      );

      return null;

    }



    const {

      data

    } = supabase.storage

    .from("boutiques")

    .getPublicUrl(fileName);



    return data.publicUrl;



  }

  catch(error){


    console.log(

      "Erreur image:",

      error

    );


    return null;


  }

}
function formatRDCPhone(number:string){

  let value = number.replace(/\s/g,"");



  if(value.startsWith("+243")){

    return value;

  }



  if(value.startsWith("243")){

    return "+" + value;

  }



  if(value.startsWith("0")){

    return "+243" + value.substring(1);

  }



  return value;

}





async function registerMerchant(){

console.log({
  email,
  password,
  shopName,
  ownerName,
  phone,
  whatsapp,
  city,
});

  if(

    !email ||

    !password ||

    !shopName ||

    !ownerName ||

    !phone ||

    !whatsapp ||

    !city

  ){

    Alert.alert(

      "Erreur",

      "Veuillez remplir les champs obligatoires"

    );

    return;

  }



  try{


    setLoading(true);



    const {

      data,

      error:authError

    } = await supabase.auth.signUp({

      email,

      password,

    });



    if(authError){


      Alert.alert(

        "Erreur",

        authError.message

      );


      return;

    }



    const user = data.user;



    if(!user){


      Alert.alert(

        "Erreur",

        "Impossible de créer le compte"

      );


      return;

    }



    const formattedPhone =

      formatRDCPhone(phone);



    const formattedWhatsapp =

      formatRDCPhone(whatsapp);



    const imageUrl =

      await uploadImage();

          // Création de la boutique

    const {

      data:storeData,

      error:storeError

    } = await supabase

    .from("stores")

    .insert({

      auth_user_id:user.id,

      nom_boutique:shopName,

      ville:city,

      commune:commune,

      quartier:quartier,

      avenue:avenue,

      numero_magasin:shopNumber,

      whatsapp:formattedWhatsapp,

      image:imageUrl,

      meuble:meuble,

      description:description,

      horaires:horaires,

      email:email,

    })

    .select()

    .single();




    if(storeError){


      console.log(

        "ERREUR BOUTIQUE :",

        storeError

      );


      Alert.alert(

        "Erreur boutique",

        storeError.message

      );


      return;

    }



    const storeId = storeData.id;

        // Création de l'abonnement automatique

    const startDate = new Date();


    const endDate = new Date();


    endDate.setDate(

      endDate.getDate() + 30

    );



    const {

      error:subscriptionError

    } = await supabase

    .from("subscriptions")

    .insert({

      store_id:storeId,

      plan:"Standard",

      amount:5,

      currency:"USD",

      start_date:

        startDate.toISOString().split("T")[0],


      end_date:

        endDate.toISOString().split("T")[0],


      status:"active",


      payment_method:null,

    });



    if(subscriptionError){

      console.log(

        "ERREUR ABONNEMENT :",

        subscriptionError

      );

    }



    Alert.alert(

      "Succès",

      "Votre boutique a été créée avec succès"

    );



    router.replace(

      "/(tabs)/profile"

    );



  }

  catch(error){


    console.log(

      "ERREUR CREATION :",

      error

    );


    Alert.alert(

      "Erreur",

      "Une erreur est survenue"

    );


  }

  finally{


    setLoading(false);


  }


}
return(

<ScrollView

  showsVerticalScrollIndicator={false}

  contentContainerStyle={styles.container}

>



<Image

  source={require("../../assets/image/logo.png")}

  style={styles.logo}

/>



<Text style={styles.title}>

  Créer ma boutique

</Text>



<Text style={styles.subtitle}>

  Vendez vos produits partout en RDC avec MarketSev

</Text>




<TouchableOpacity

  style={styles.imageBox}

  onPress={pickImage}

>



{

shopImage ?


(

<Image

source={{

uri:shopImage

}}

style={styles.shopImage}

/>


)


:


(


<>


<Camera

size={35}

color="#22C55E"

/>



<Text style={styles.imageText}>

Ajouter une photo de boutique

</Text>


</>


)


}

<Store
size={20}
color="#22C55E"
/>

<TextInput
placeholder="Nom de la boutique *"
placeholderTextColor="#94A3B8"
value={shopName}
onChangeText={setShopName}
style={styles.input}
/>


</TouchableOpacity>
<View style={styles.inputBox}>

<User

size={20}

color="#22C55E"

/>


<TextInput

placeholder="Nom du responsable *"

placeholderTextColor="#94A3B8"

value={ownerName}

onChangeText={setOwnerName}

style={styles.input}

/>


</View>




<View style={styles.inputBox}>

<Mail

size={20}

color="#22C55E"

/>


<TextInput

placeholder="Email *"

placeholderTextColor="#94A3B8"

keyboardType="email-address"

autoCapitalize="none"

value={email}

onChangeText={setEmail}

style={styles.input}

/>


</View>




<View style={styles.inputBox}>

<Lock

size={20}

color="#22C55E"

/>


<TextInput

placeholder="Mot de passe *"

placeholderTextColor="#94A3B8"

secureTextEntry

value={password}

onChangeText={setPassword}

style={styles.input}

/>


</View>




<View style={styles.inputBox}>

<Phone

size={20}

color="#22C55E"

/>


<TextInput

placeholder="Téléphone *"

placeholderTextColor="#94A3B8"

keyboardType="phone-pad"

value={phone}

onChangeText={setPhone}

style={styles.input}

/>


</View>




<View style={styles.inputBox}>

<Phone

size={20}

color="#22C55E"

/>


<TextInput

placeholder="WhatsApp *"

placeholderTextColor="#94A3B8"

keyboardType="phone-pad"

value={whatsapp}

onChangeText={setWhatsapp}

style={styles.input}

/>


</View>




<Text style={styles.addressTitle}>

Adresse de la boutique

</Text>
<View style={styles.inputBox}>

<MapPin

size={20}

color="#22C55E"

/>


<TextInput

placeholder="Ville *"

placeholderTextColor="#94A3B8"

value={city}

onChangeText={setCity}

style={styles.input}

/>


</View>




<View style={styles.inputBox}>

<MapPin

size={20}

color="#22C55E"

/>


<TextInput

placeholder="Commune"

placeholderTextColor="#94A3B8"

value={commune}

onChangeText={setCommune}

style={styles.input}

/>


</View>




<View style={styles.inputBox}>

<MapPin

size={20}

color="#22C55E"

/>


<TextInput

placeholder="Quartier"

placeholderTextColor="#94A3B8"

value={quartier}

onChangeText={setQuartier}

style={styles.input}

/>


</View>




<View style={styles.inputBox}>

<MapPin

size={20}

color="#22C55E"

/>


<TextInput

placeholder="Avenue"

placeholderTextColor="#94A3B8"

value={avenue}

onChangeText={setAvenue}

style={styles.input}

/>


</View>




<View style={styles.inputBox}>

<Store

size={20}

color="#22C55E"

/>


<TextInput

placeholder="Numéro du magasin"

placeholderTextColor="#94A3B8"

value={shopNumber}

onChangeText={setShopNumber}

style={styles.input}

/>


</View>




<View style={styles.inputBox}>

<FileText

size={20}

color="#22C55E"

/>


<TextInput

placeholder="Description de la boutique"

placeholderTextColor="#94A3B8"

value={description}

onChangeText={setDescription}

style={styles.input}

/>


</View>




<View style={styles.inputBox}>

<Clock

size={20}

color="#22C55E"

/>


<TextInput

placeholder="Horaires"

placeholderTextColor="#94A3B8"

value={horaires}

onChangeText={setHoraires}

style={styles.input}

/>


</View>




<TouchableOpacity

style={styles.button}

onPress={registerMerchant}

disabled={loading}

>



{

loading ?

(

<ActivityIndicator

color="#FFFFFF"

/>

)

:

(

<Text style={styles.buttonText}>

Créer ma boutique

</Text>

)

}



</TouchableOpacity>



</ScrollView>

);

}
const styles = StyleSheet.create({

container:{

  flexGrow:1,

  backgroundColor:"#F8FAFC",

  padding:20,

  alignItems:"center",

},



logo:{

  width:90,

  height:90,

  borderRadius:20,

  marginTop:30,

  marginBottom:15,

},



title:{

  fontSize:26,

  fontWeight:"bold",

  color:"#22C55E",

  textAlign:"center",

},



subtitle:{

  fontSize:14,

  color:"#64748B",

  textAlign:"center",

  marginTop:8,

  marginBottom:25,

},



imageBox:{

  width:"100%",

  height:160,

  backgroundColor:"#FFFFFF",

  borderRadius:18,

  alignItems:"center",

  justifyContent:"center",

  marginBottom:20,

  borderWidth:1,

  borderColor:"#D1FAE5",

  overflow:"hidden",

},



shopImage:{

  width:"100%",

  height:"100%",

},



imageText:{

  marginTop:10,

  color:"#22C55E",

  fontWeight:"bold",

},



inputBox:{

  width:"100%",

  height:55,

  backgroundColor:"#FFFFFF",

  borderRadius:15,

  flexDirection:"row",

  alignItems:"center",

  paddingHorizontal:15,

  marginBottom:15,

  borderWidth:1,

  borderColor:"#E2E8F0",

},



input:{

  flex:1,

  marginLeft:10,

  fontSize:14,

  color:"#111827",

},



addressTitle:{

  alignSelf:"flex-start",

  fontSize:18,

  fontWeight:"bold",

  color:"#111827",

  marginTop:10,

  marginBottom:15,

},



button:{

  width:"100%",

  height:55,

  backgroundColor:"#22C55E",

  borderRadius:15,

  alignItems:"center",

  justifyContent:"center",

  marginTop:20,

  marginBottom:40,

},



buttonText:{

  color:"#FFFFFF",

  fontSize:16,

  fontWeight:"bold",

},


});