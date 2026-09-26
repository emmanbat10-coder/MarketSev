import React, { useEffect, useState } from "react";

import {
View,
Text,
StyleSheet,
ScrollView,
TextInput,
TouchableOpacity,
Image,
Alert,
ActivityIndicator,
} from "react-native";

import * as ImagePicker from "expo-image-picker";

import { supabase } from "../../services/supabase";

export default function AddProduct() {

const [images,setImages] = useState<string[]>([]);

const [name,setName] = useState("");
const [description,setDescription] = useState("");

const [priceUSD,setPriceUSD] = useState("");
const [priceCDF,setPriceCDF] = useState("");

const [currency,setCurrency] = useState("USD");

const [category,setCategory] = useState("");
const [categories,setCategories] = useState<any[]>([]);

const [shopName,setShopName] = useState("");

const [city,setCity] = useState("");
const [commune,setCommune] = useState("");
const [quartier,setQuartier] = useState("");
const [avenue,setAvenue] = useState("");
const [buildingName,setBuildingName] = useState("");
const [storeNumber,setStoreNumber] = useState("");

const [merchantPhone,setMerchantPhone] = useState("");
const [whatsapp,setWhatsapp] = useState("");

const [loading,setLoading] = useState(false);

useEffect(()=>{

loadCategories();

},[]);



async function loadCategories(){

const {data,error} = await supabase

.from("categories")

.select("*")

.order("name");

if(error){

console.log(error);

return;

}

setCategories(data || []);

}



function createSearchText(){

return [

name,

description,

category,

shopName,

city,

commune,

quartier,

avenue,

buildingName,

storeNumber,

].join(" ")

.toLowerCase()

.normalize("NFD")

.replace(/[\u0300-\u036f]/g,"")

.trim();

}



async function pickImage(){

if(images.length >= 5){

Alert.alert(

"Limite atteinte",

"Vous pouvez ajouter au maximum 5 photos."

);

return;

}

const result = await ImagePicker.launchImageLibraryAsync({

mediaTypes:ImagePicker.MediaTypeOptions.Images,

allowsMultipleSelection:false,

quality:0.8,

});

if(!result.canceled){

setImages([

...images,

result.assets[0].uri

]);

}

}
async function uploadImages(){

const urls:string[] = [];

for(const img of images){

const response = await fetch(img);

const blob = await response.blob();

const fileName =

`product-${Date.now()}-${Math.floor(Math.random()*100000)}.jpg`;

const { error } = await supabase.storage

.from("produits")

.upload(fileName,blob,{

contentType:"image/jpeg",


});

if(error){

console.log(error);

continue;

}

const publicUrl = supabase.storage

.from("produits")

.getPublicUrl(fileName)

.data.publicUrl;

urls.push(publicUrl);

}

return urls;

}



async function saveProduct(){

if(

!name ||

!category ||

(!priceUSD && !priceCDF)

){

Alert.alert(

"Erreur",

"Le nom, la catégorie et au moins un prix sont obligatoires."

);

return;

}

try{

setLoading(true);

const {

data:auth

} = await supabase.auth.getUser();

if(!auth.user){

Alert.alert(

"Erreur",

"Utilisateur non connecté."

);

return;

}

const imageUrls = await uploadImages();

const searchText = createSearchText();

const { error } = await supabase

.from("products")

.insert({

nom:name,

description:description,

prix:priceUSD ? Number(priceUSD) : null,

prix_cdf:priceCDF ? Number(priceCDF) : null,

monnaie:currency,

categorie:category,

shop_name:shopName,

city:city,

commune:commune,

quartier:quartier,

avenue:avenue,

building_name:buildingName,

store_number:storeNumber,

merchant_phone:merchantPhone,

whatsapp:whatsapp,

search_text:searchText,

user_id:auth.user.id,

disponible:true,

promotion:false,

image1:imageUrls[0] || null,

image2:imageUrls[1] || null,

image3:imageUrls[2] || null,

image4:imageUrls[3] || null,

image5:imageUrls[4] || null,

});

if(error){

console.log(error);

Alert.alert(

"Erreur Supabase",

error.message

);

return;

}
Alert.alert(

"Succès",

"Produit publié avec succès."

);

setImages([]);

setName("");

setDescription("");

setPriceUSD("");

setPriceCDF("");

setCurrency("USD");

setCategory("");

setShopName("");

setCity("");

setCommune("");

setQuartier("");

setAvenue("");

setBuildingName("");

setStoreNumber("");

setMerchantPhone("");

setWhatsapp("");

}

catch(e){

console.log(e);

Alert.alert(

"Erreur",

"Impossible d'ajouter le produit."

);

}

finally{

setLoading(false);

}

}



return(

<ScrollView

style={styles.container}

showsVerticalScrollIndicator={false}

>

<Text style={styles.title}>

Ajouter un produit

</Text>



<TouchableOpacity

style={styles.button}

onPress={pickImage}

>

<Text style={styles.buttonText}>

📷 Ajouter une photo ({images.length}/5)

</Text>

</TouchableOpacity>



<View style={styles.images}>

{

images.map((img,index)=>(

<Image

key={index}

source={{uri:img}}

style={styles.image}

/>

))

}

</View>



<TextInput

style={styles.input}

placeholder="Nom du produit"

value={name}

onChangeText={setName}

/>



<TextInput

style={[styles.input,styles.area]}

placeholder="Description"

multiline

value={description}

onChangeText={setDescription}

/>



<TextInput

style={styles.input}

placeholder="Nom de la boutique"

value={shopName}

onChangeText={setShopName}

/>



<TextInput

style={styles.input}

placeholder="Ville"

value={city}

onChangeText={setCity}

/>



<TextInput

style={styles.input}

placeholder="Commune"

value={commune}

onChangeText={setCommune}

/>



<TextInput

style={styles.input}

placeholder="Quartier"

value={quartier}

onChangeText={setQuartier}

/>



<TextInput

style={styles.input}

placeholder="Avenue"

value={avenue}

onChangeText={setAvenue}

/>
<TextInput

style={styles.input}

placeholder="Nom du bâtiment"

value={buildingName}

onChangeText={setBuildingName}

/>



<TextInput

style={styles.input}

placeholder="Numéro du magasin"

value={storeNumber}

onChangeText={setStoreNumber}

/>



<TextInput

style={styles.input}

placeholder="Téléphone du commerçant"

keyboardType="phone-pad"

value={merchantPhone}

onChangeText={setMerchantPhone}

/>



<TextInput

style={styles.input}

placeholder="WhatsApp"

keyboardType="phone-pad"

value={whatsapp}

onChangeText={setWhatsapp}

/>



<Text style={styles.label}>

Prix

</Text>



<TextInput

style={styles.input}

placeholder="Prix en USD"

keyboardType="numeric"

value={priceUSD}

onChangeText={setPriceUSD}

/>



<TextInput

style={styles.input}

placeholder="Prix en CDF"

keyboardType="numeric"

value={priceCDF}

onChangeText={setPriceCDF}

/>



<Text style={styles.label}>

Devise principale

</Text>



<View style={styles.row}>


<TouchableOpacity

style={[

styles.catButton,

currency==="USD" && styles.selected

]}

onPress={()=>setCurrency("USD")}

>

<Text>

USD $

</Text>

</TouchableOpacity>



<TouchableOpacity

style={[

styles.catButton,

currency==="CDF" && styles.selected

]}

onPress={()=>setCurrency("CDF")}

>

<Text>

CDF FC

</Text>

</TouchableOpacity>


</View>




<Text style={styles.label}>

Catégorie

</Text>



<View style={styles.categories}>


{

categories.map((cat)=>(


<TouchableOpacity

key={cat.id}

style={[

styles.catButton,

category===cat.name && styles.selected

]}

onPress={()=>setCategory(cat.name)}

>


<Text>

{cat.name}

</Text>


</TouchableOpacity>


))


}


</View>



<TouchableOpacity

style={styles.save}

onPress={saveProduct}

disabled={loading}

>


{

loading

?

<ActivityIndicator

color="#FFFFFF"

/>

:

<Text style={styles.buttonText}>

☁️ Publier le produit

</Text>


}


</TouchableOpacity>
</ScrollView>

);

}



const styles = StyleSheet.create({


container:{

flex:1,

backgroundColor:"#F8FAFC",

padding:20,

},



title:{

fontSize:26,

fontWeight:"bold",

color:"#22C55E",

marginBottom:20,

},



button:{

backgroundColor:"#22C55E",

padding:15,

borderRadius:12,

alignItems:"center",

marginBottom:15,

},



buttonText:{

color:"#FFFFFF",

fontWeight:"bold",

fontSize:16,

},



images:{

flexDirection:"row",

flexWrap:"wrap",

marginBottom:15,

},



image:{

width:90,

height:90,

borderRadius:12,

margin:5,

},



input:{

backgroundColor:"#FFFFFF",

padding:14,

borderRadius:12,

marginBottom:12,

fontSize:16,

borderWidth:1,

borderColor:"#E2E8F0",

},



area:{

height:100,

textAlignVertical:"top",

},



label:{

fontSize:16,

fontWeight:"bold",

color:"#111827",

marginBottom:10,

marginTop:10,

},



row:{

flexDirection:"row",

gap:10,

marginBottom:15,

},



categories:{

flexDirection:"row",

flexWrap:"wrap",

gap:10,

marginBottom:25,

},



catButton:{

backgroundColor:"#E5E7EB",

paddingVertical:10,

paddingHorizontal:15,

borderRadius:10,

},



selected:{

backgroundColor:"#22C55E",

},



save:{

backgroundColor:"#208AEF",

padding:16,

borderRadius:12,

alignItems:"center",

marginBottom:40,

},



});