import React, {
  useEffect,
  useState,
} from "react";

import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  Image,
} from "react-native";

import * as ImagePicker from "expo-image-picker";

import {
  ArrowLeft,
  Save,
  ImagePlus,
} from "lucide-react-native";

import {
  router,
} from "expo-router";

import {
  supabase,
} from "../../services/supabase";



export default function EditProfile(){


  const [loading,setLoading] = useState(true);


  const [userId,setUserId] = useState("");



  const [storeId,setStoreId] = useState<number | null>(null);



  const [image,setImage] = useState<string>("");

  const [newImage,setNewImage] = useState<any>(null);



  const [name,setName] = useState("");

  const [city,setCity] = useState("");

  const [commune,setCommune] = useState("");

  const [quartier,setQuartier] = useState("");

  const [avenue,setAvenue] = useState("");

  const [numeroMagasin,setNumeroMagasin] = useState("");

  const [whatsapp,setWhatsapp] = useState("");




  useEffect(()=>{

    loadStore();

  },[]);




  async function loadStore(){


    try{


      const {

        data:{session}

      } = await supabase.auth.getSession();




      if(!session){

        setLoading(false);

        return;

      }



      setUserId(session.user.id);
      console.log("USER CONNECTE :", session.user.id);



      const {data,error}= await supabase

      .from("stores")

      .select("*")

      .eq(

        "user_id",

        session.user.id

      )

      .maybeSingle();




      if(error){

        console.log(
          "Erreur chargement boutique:",
          error
        );

      }




      if(data){


        setStoreId(
          Number(data.id)
        );


        setImage(
          data.image || ""
        );


        setName(
          data.nom_boutique || ""
        );


        setCity(
          data.ville || ""
        );


        setCommune(
          data.commune || ""
        );


        setQuartier(
          data.quartier || ""
        );


        setAvenue(
          data.avenue || ""
        );


        setNumeroMagasin(
          data.numero_magasin || ""
        );


        setWhatsapp(
          data.whatsapp || ""
        );


      }


    }

    catch(error){

      console.log(error);

    }


    setLoading(false);


  }
    async function pickImage(){


    const result = await ImagePicker.launchImageLibraryAsync({

      mediaTypes:
      ImagePicker.MediaTypeOptions.Images,

      quality:0.8,

    });



    if(!result.canceled){


      setNewImage(
        result.assets[0]
      );


      setImage(
        result.assets[0].uri
      );


    }


  }







  async function uploadImage(){


    if(!newImage){

      return image;

    }



    const fileName =

      `boutiques/${Date.now()}.jpg`;





    const response = await fetch(

      newImage.uri

    );



    const blob = await response.blob();





    const {error}= await supabase.storage

    .from("boutiques")

    .upload(

      fileName,

      blob,

      {

        contentType:"image/jpeg",

        upsert:true,

      }

    );





    if(error){


      console.log(

        "Erreur upload image:",

        error

      );


      return image;


    }





    const {data}= supabase.storage

    .from("boutiques")

    .getPublicUrl(

      fileName

    );





    return data.publicUrl;



  }







  async function saveProfile(){


    if(!storeId){


      Alert.alert(

        "Erreur",

        "Aucune boutique trouvée"

      );


      return;


    }




    try{


      let imageUrl = image;



      if(newImage){


        imageUrl = await uploadImage();


      }





      const { data, error } = await supabase
  .from("stores")
  .update({
    nom_boutique: name,

    ville: city,

    commune,

    quartier,

    avenue,
    
    numero_magasin: numeroMagasin,
    whatsapp,
    image: imageUrl,
  })
  .eq("id", storeId)
  .select();

console.log("UPDATE :", data);
console.log("ERREUR :", error);





      if(error){


        Alert.alert(

          "Erreur",

          error.message

        );


        console.log(error);


        return;


      }




      Alert.alert(

        "Succès",

        "Boutique mise à jour"

      );


      router.back();



    }

    catch(error){


      console.log(error);


    }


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

      contentContainerStyle={styles.container}

      showsVerticalScrollIndicator={false}

    >




      <TouchableOpacity

        style={styles.back}

        onPress={()=>router.back()}

      >

        <ArrowLeft

          size={25}

          color="#111827"

        />

      </TouchableOpacity>







      <Text style={styles.title}>

        Modifier la boutique

      </Text>








      <TouchableOpacity

        style={styles.imageBox}

        onPress={pickImage}

      >


        {

          image ?


          (

            <Image

              source={{

                uri:image

              }}

              style={styles.image}

            />

          )


          :


          (

            <>


              <ImagePlus

                size={45}

                color="#22C55E"

              />


              <Text style={styles.imageText}>

                Ajouter une image

              </Text>


            </>


          )


        }



      </TouchableOpacity>







      <Text style={styles.label}>

        Nom de la boutique

      </Text>



      <TextInput

        style={styles.input}

        value={name}

        onChangeText={setName}

        placeholder="Nom boutique"

      />







      <Text style={styles.label}>

        Ville

      </Text>



      <TextInput

        style={styles.input}

        value={city}

        onChangeText={setCity}

        placeholder="Ville"

      />







      <Text style={styles.label}>

        Commune

      </Text>



      <TextInput

        style={styles.input}

        value={commune}

        onChangeText={setCommune}

        placeholder="Commune"

      />
            <Text style={styles.label}>

        Quartier

      </Text>



      <TextInput

        style={styles.input}

        value={quartier}

        onChangeText={setQuartier}

        placeholder="Quartier"

      />







      <Text style={styles.label}>

        Avenue

      </Text>



      <TextInput

        style={styles.input}

        value={avenue}

        onChangeText={setAvenue}

        placeholder="Avenue"

      />







      <Text style={styles.label}>

        Numéro du magasin

      </Text>



      <TextInput

        style={styles.input}

        value={numeroMagasin}

        onChangeText={setNumeroMagasin}

        placeholder="Numéro magasin"

      />







      <Text style={styles.label}>

        WhatsApp

      </Text>



      <TextInput

        style={styles.input}

        value={whatsapp}

        onChangeText={setWhatsapp}

        placeholder="Numéro WhatsApp"

        keyboardType="phone-pad"

      />








      <TouchableOpacity

        style={styles.button}

        onPress={saveProfile}

      >


        <Save

          size={22}

          color="#FFFFFF"

        />


        <Text style={styles.buttonText}>

          Enregistrer

        </Text>


      </TouchableOpacity>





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


  back:{

    width:45,

    height:45,

    borderRadius:25,

    backgroundColor:"#FFFFFF",

    justifyContent:"center",

    alignItems:"center",

    marginBottom:20,

  },


  title:{

    fontSize:24,

    fontWeight:"bold",

    color:"#111827",

    marginBottom:25,

  },


  imageBox:{

    height:180,

    width:"100%",

    backgroundColor:"#FFFFFF",

    borderRadius:20,

    justifyContent:"center",

    alignItems:"center",

    marginBottom:25,

    overflow:"hidden",

    borderWidth:1,

    borderColor:"#E2E8F0",

  },


  image:{

    width:"100%",

    height:"100%",

  },


  imageText:{

    marginTop:10,

    color:"#64748B",

    fontSize:15,

    fontWeight:"600",

  },


  label:{

    fontSize:15,

    fontWeight:"600",

    color:"#334155",

    marginBottom:8,

  },


  input:{

    height:55,

    backgroundColor:"#FFFFFF",

    borderRadius:15,

    paddingHorizontal:15,

    marginBottom:20,

    borderWidth:1,

    borderColor:"#E2E8F0",

  },


  button:{

    height:55,

    backgroundColor:"#22C55E",

    borderRadius:15,

    flexDirection:"row",

    justifyContent:"center",

    alignItems:"center",

    marginTop:10,

    marginBottom:30,

  },


  buttonText:{

    color:"#FFFFFF",

    fontSize:16,

    fontWeight:"bold",

    marginLeft:10,

  },


});