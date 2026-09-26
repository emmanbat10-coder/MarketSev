import React, { useEffect, useState } from "react";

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
  Camera,
  Package,
  DollarSign,
  FileText,
} from "lucide-react-native";

import { useLocalSearchParams, router } from "expo-router";

import { supabase } from "../../../services/supabase";



export default function EditProduct(){


  const { id } = useLocalSearchParams();



  const [loading,setLoading] = useState(true);


  const [name,setName] = useState("");

  const [description,setDescription] = useState("");

  const [price,setPrice] = useState("");

  const [priceCDF,setPriceCDF] = useState("");

  const [category,setCategory] = useState("");

  const [currency,setCurrency] = useState("USD");

  const [available,setAvailable] = useState(true);


  const [imageUri,setImageUri] = useState<string | null>(null);


  const [categories,setCategories] = useState<any[]>([]);

  const [showCategories,setShowCategories] = useState(false);

  const [otherCategory,setOtherCategory] = useState(false);

  const [customCategory,setCustomCategory] = useState("");



  useEffect(()=>{

    loadProduct();

    loadCategories();

  },[]);




  async function loadProduct(){

    if(!id) return;


    const {data,error}=

      await supabase

        .from("products")

        .select("*")

        .eq(

          "id",

          id

        )

        .single();
        
        console.log("Produit chargé :", data);



    if(error){

      Alert.alert(

        "Erreur",

        error.message

      );

      return;

    }



    setName(data.nom || "");

    setDescription(data.description || "");

    setPrice(String(data.prix || ""));

    setPriceCDF(

      data.prix_cdf

      ?

      String(data.prix_cdf)

      :

      ""

    );

    setCategory(data.categorie || "");

    setCurrency(data.monnaie || "USD");

    setAvailable(data.disponible ?? true);

    setImageUri(data.image1 || null);



    setLoading(false);

  }
    async function loadCategories(){


    const {data,error}=

      await supabase

        .from("categories")

        .select("name")

        .order("name");



    if(error){

      console.log(

        "Erreur catégories :",

        error.message

      );

      return;

    }



    setCategories(data || []);


  }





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


        mediaTypes:[

          "images"

        ],


        quality:0.7,


      });





    if(!result.canceled){


      setImageUri(

        result.assets[0].uri

      );


    }


  }





  async function uploadImage(uri:string){


    try{


      const response =

        await fetch(uri);



      const arrayBuffer =

        await response.arrayBuffer();




      const fileName =

        `${Date.now()}.jpg`;





      const {error}=

        await supabase.storage

          .from("products")

          .upload(

            fileName,

            arrayBuffer,

            {

              contentType:"image/jpeg"

            }

          );





      if(error){


        console.log(

          "Erreur upload image :",

          error.message

        );


        return null;


      }





      const {data}=

        supabase.storage

          .from("products")

          .getPublicUrl(

            fileName

          );





      return data.publicUrl;



    }catch(error){


      console.log(error);


      return null;


    }


  }
    async function updateProduct(){


  let finalCategory = category || customCategory;


  if(!name || !price || !finalCategory){


    Alert.alert(

      "Erreur",

      "Le nom, le prix et la catégorie sont obligatoires"

    );


    return;


  }




    if(otherCategory && customCategory){

  finalCategory = customCategory;

}





    let finalImage = imageUri;



    if(

      imageUri &&

      imageUri.startsWith("file")

    ){


      finalImage = await uploadImage(

        imageUri

      );


    }





    const {error}=

      await supabase

        .from("products")

        .update({



          nom:name,



          description:description,



          prix:Number(price),



          prix_cdf:

            priceCDF

            ?

            Number(priceCDF)

            :

            null,



          monnaie:currency,



          categorie:finalCategory,



          image1:finalImage,



          disponible:available



        })

        .eq(

          "id",

          id

        );





    if(error){


      Alert.alert(

        "Erreur modification",

        error.message

      );


      return;


    }





    Alert.alert(

      "Succès",

      "Produit modifié avec succès"

    );



    router.back();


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
    return(

    <ScrollView

      showsVerticalScrollIndicator={false}

      contentContainerStyle={styles.container}

    >



      <Text style={styles.title}>

        Modifier le produit

      </Text>





      <TouchableOpacity

        style={styles.imageBox}

        onPress={pickImage}

      >


        {

          imageUri ?


          <Image

            source={{

              uri:imageUri

            }}

            style={styles.productImage}

          />


          :


          <>

            <Camera

              size={35}

              color="#22C55E"

            />


            <Text style={styles.imageText}>

              Changer la photo

            </Text>


          </>


        }


      </TouchableOpacity>





      <View style={styles.inputBox}>


        <Package

          size={20}

          color="#22C55E"

        />


        <TextInput

          placeholder="Nom du produit"

          placeholderTextColor="#94A3B8"

          value={name}

          onChangeText={setName}

          style={styles.input}

        />


      </View>





      <View style={styles.inputBox}>


        <FileText

          size={20}

          color="#22C55E"

        />


        <TextInput

          placeholder="Description"

          placeholderTextColor="#94A3B8"

          value={description}

          onChangeText={setDescription}

          multiline

          style={styles.input}

        />


      </View>





      <View style={styles.inputBox}>


        <DollarSign

          size={20}

          color="#22C55E"

        />


        <TextInput

          placeholder="Prix USD"

          placeholderTextColor="#94A3B8"

          keyboardType="numeric"

          value={price}

          onChangeText={setPrice}

          style={styles.input}

        />


      </View>





      <View style={styles.inputBox}>


        <DollarSign

          size={20}

          color="#22C55E"

        />


        <TextInput

          placeholder="Prix FC"

          placeholderTextColor="#94A3B8"

          keyboardType="numeric"

          value={priceCDF}

          onChangeText={setPriceCDF}

          style={styles.input}

        />


      </View>





      <TouchableOpacity

        style={styles.categoryButton}

        onPress={()=>setShowCategories(!showCategories)}

      >

        <Text>

          {

            category

            ?

            category

            :

            "Choisir une catégorie"

          }

        </Text>


      </TouchableOpacity>





      {

        showCategories &&


        <View style={styles.categoryList}>


          {

            categories.map((item,index)=>(


              <TouchableOpacity

                key={index}

                style={styles.categoryItem}

                onPress={()=>{


                  setCategory(item.name);

                  setOtherCategory(false);

                  setShowCategories(false);


                }}

              >


                <Text>

                  {item.name}

                </Text>


              </TouchableOpacity>


            ))

          }





          <TouchableOpacity

            style={styles.categoryItem}

            onPress={()=>{


              setOtherCategory(true);

              setCategory("");

              setShowCategories(false);


            }}

          >


            <Text style={styles.otherText}>

              + Autre

            </Text>


          </TouchableOpacity>


        </View>


      }
            {
        otherCategory &&


        <View style={styles.inputBox}>


          <TextInput

            placeholder="Écrire votre catégorie"

            placeholderTextColor="#94A3B8"

            value={customCategory}

            onChangeText={setCustomCategory}

            style={styles.input}

          />


        </View>


      }




      <Text style={styles.currencyTitle}>

        Choisir la monnaie

      </Text>





      <View style={styles.currencyBox}>


        <TouchableOpacity

          style={[

            styles.currencyButton,

            currency==="USD"

            && styles.activeCurrency

          ]}

          onPress={()=>setCurrency("USD")}

        >

          <Text>

            USD $

          </Text>


        </TouchableOpacity>





        <TouchableOpacity

          style={[

            styles.currencyButton,

            currency==="CDF"

            && styles.activeCurrency

          ]}

          onPress={()=>setCurrency("CDF")}

        >

          <Text>

            CDF FC

          </Text>


        </TouchableOpacity>





        <TouchableOpacity

          style={[

            styles.currencyButton,

            currency==="BOTH"

            && styles.activeCurrency

          ]}

          onPress={()=>setCurrency("BOTH")}

        >

          <Text>

            Les deux

          </Text>


        </TouchableOpacity>


      </View>





      <TouchableOpacity

        style={styles.availabilityButton}

        onPress={()=>setAvailable(!available)}

      >

        <Text style={styles.availabilityText}>

          {

            available

            ?

            "🟢 Produit disponible"

            :

            "🔴 Produit indisponible"

          }

        </Text>


      </TouchableOpacity>





      <TouchableOpacity

        style={styles.button}

        onPress={updateProduct}

      >

        <Text style={styles.buttonText}>

          Enregistrer les modifications

        </Text>


      </TouchableOpacity>



    </ScrollView>

  );

}





const styles = StyleSheet.create({

  container:{
    flexGrow:1,
    backgroundColor:"#F8FAFC",
    padding:20,
  },


  loading:{
    flex:1,
    justifyContent:"center",
    alignItems:"center",
  },


  title:{
    fontSize:26,
    fontWeight:"bold",
    color:"#22C55E",
    textAlign:"center",
    marginBottom:25,
  },


  imageBox:{
    width:"100%",
    height:180,
    backgroundColor:"#FFFFFF",
    borderRadius:18,
    justifyContent:"center",
    alignItems:"center",
    marginBottom:20,
  },


  productImage:{
    width:"100%",
    height:"100%",
    borderRadius:18,
  },


  imageText:{
    marginTop:10,
    color:"#22C55E",
    fontWeight:"bold",
  },


  inputBox:{
    width:"100%",
    minHeight:55,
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
    fontSize:14,
    color:"#111827",
    paddingVertical:12,
  },


  categoryButton:{
    height:55,
    backgroundColor:"#FFFFFF",
    borderRadius:15,
    justifyContent:"center",
    paddingHorizontal:15,
    marginBottom:10,
  },


  categoryList:{
    backgroundColor:"#FFFFFF",
    borderRadius:15,
    padding:10,
    marginBottom:15,
  },


  categoryItem:{
    paddingVertical:12,
    borderBottomWidth:1,
    borderBottomColor:"#E5E7EB",
  },


  otherText:{
    color:"#22C55E",
    fontWeight:"bold",
  },


  currencyTitle:{
    fontSize:16,
    fontWeight:"bold",
    marginBottom:10,
  },


  currencyBox:{
    flexDirection:"row",
    justifyContent:"space-between",
    marginBottom:15,
  },


  currencyButton:{
    width:"31%",
    height:50,
    backgroundColor:"#FFFFFF",
    borderRadius:15,
    alignItems:"center",
    justifyContent:"center",
    borderWidth:1,
    borderColor:"#E2E8F0",
  },


  activeCurrency:{
    backgroundColor:"#22C55E",
    borderColor:"#22C55E",
  },


  availabilityButton:{
    height:50,
    backgroundColor:"#FFFFFF",
    borderRadius:15,
    justifyContent:"center",
    alignItems:"center",
    marginBottom:20,
  },


  availabilityText:{
    fontWeight:"bold",
  },


  button:{
    height:55,
    backgroundColor:"#22C55E",
    borderRadius:15,
    justifyContent:"center",
    alignItems:"center",
    marginBottom:40,
  },


  buttonText:{
    color:"#FFFFFF",
    fontWeight:"bold",
    fontSize:16,
  },


});