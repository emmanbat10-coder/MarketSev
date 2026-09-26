import React, { useEffect, useState } from "react";

import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
} from "react-native";

import { router } from "expo-router";

import { supabase } from "../../services/supabase";


export default function Products() {

  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);


  useEffect(() => {
    loadProducts();
  }, []);



  async function loadProducts() {

    try {

      setLoading(true);


      const { data: auth } =
        await supabase.auth.getUser();


      if (!auth.user) {

        Alert.alert(
          "Erreur",
          "Utilisateur non connecté"
        );

        return;
      }



      const { data, error } =
        await supabase
          .from("products")
          .select("*")
          .eq(
            "merchant_id",
            auth.user.id
          )
          .order(
            "created_at",
            {
              ascending: false
            }
          );



      console.log(
  "Utilisateur connecté :",
  auth.user.id
);

console.log(
  "Produits trouvés :",
  data
);



      if (error) {

        Alert.alert(
          "Erreur produits",
          error.message
        );

        return;
      }



      setProducts(data || []);



    } catch (error) {

      console.log(error);


    } finally {

      setLoading(false);

    }

  }




  async function deleteProduct(id: string) {


    Alert.alert(

      "Confirmation",

      "Voulez-vous supprimer ce produit ?",

      [

        {
          text:"Annuler",
          style:"cancel"
        },


        {

          text:"Supprimer",

          style:"destructive",


          onPress: async()=>{


            const { error } =

              await supabase
                .from("products")
                .delete()
                .eq(
                  "id",
                  id
                );



            if(error){

              Alert.alert(
                "Erreur suppression",
                error.message
              );

              return;
            }



            setProducts((prev)=>
              prev.filter(
                item => item.id !== id
              )
            );


            Alert.alert(
              "Succès",
              "Produit supprimé"
            );


          }

        }

      ]

    );

  }




  function editProduct(id:string){

    router.push({

      pathname:"/merchant/edit-product/[id]",

      params:{
        id:String(id)
      }

    });

  }




  function viewProduct(id:string){

    router.push(
      `/product/${id}`
    );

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

    <View style={styles.container}>


      <Text style={styles.title}>
        Mes produits
      </Text>



      <FlatList

        data={products}

        keyExtractor={(item)=>
          String(item.id)
        }



        refreshing={loading}

        onRefresh={loadProducts}



        ListEmptyComponent={

          <Text style={styles.empty}>
            Aucun produit publié
          </Text>

        }



        renderItem={({item})=>(


          <View style={styles.card}>


            {
              item.image1 ?


              <Image

                source={{
                  uri:item.image1
                }}

                style={styles.image}

              />


              :


              <View style={styles.noImage}>

                <Text>
                  📷
                </Text>

              </View>

            }




            <View style={styles.info}>


              <Text style={styles.name}>

                {item.nom}

              </Text>



              <Text>

                Prix : {item.prix} {item.currency}

              </Text>



              <Text>

                Catégorie : {item.categorie}

              </Text>



              <Text
                style={{
                  color:item.disponible
                    ? "#22C55E"
                    : "#E53935"
                }}
              >

                {
                  item.disponible
                  ?
                  "Disponible"
                  :
                  "Indisponible"
                }

              </Text>




              <View style={styles.actions}>


                <TouchableOpacity

                  style={styles.viewButton}

                  onPress={()=>
                    viewProduct(String(item.id))
                  }

                >

                  <Text style={styles.buttonText}>
                    👁 Voir
                  </Text>


                </TouchableOpacity>



                <TouchableOpacity

                  style={styles.editButton}

                  onPress={()=>
                    editProduct(String(item.id))
                  }

                >

                  <Text style={styles.buttonText}>
                    ✏️ Modifier
                  </Text>


                </TouchableOpacity>



                <TouchableOpacity

                  style={styles.deleteButton}

                  onPress={()=>
                    deleteProduct(String(item.id))
                  }

                >

                  <Text style={styles.buttonText}>
                    🗑️
                  </Text>


                </TouchableOpacity>



              </View>


            </View>


          </View>


        )}

      />


    </View>

  );

}




const styles = StyleSheet.create({


container:{
  flex:1,
  backgroundColor:"#F5F9FF",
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
  color:"#1565C0",
  marginBottom:20,
},


empty:{
  textAlign:"center",
  marginTop:50,
  fontSize:18,
  color:"#666",
},


card:{
  backgroundColor:"#fff",
  borderRadius:12,
  padding:15,
  marginBottom:15,
  flexDirection:"row",
},


image:{
  width:90,
  height:90,
  borderRadius:10,
  marginRight:15,
},


noImage:{
  width:90,
  height:90,
  borderRadius:10,
  backgroundColor:"#ddd",
  justifyContent:"center",
  alignItems:"center",
  marginRight:15,
},


info:{
  flex:1,
},


name:{
  fontSize:18,
  fontWeight:"bold",
  marginBottom:8,
},


actions:{
  flexDirection:"row",
  marginTop:12,
  gap:6,
},


viewButton:{
  backgroundColor:"#22C55E",
  padding:8,
  borderRadius:8,
},


editButton:{
  backgroundColor:"#1565C0",
  padding:8,
  borderRadius:8,
},


deleteButton:{
  backgroundColor:"#E53935",
  padding:8,
  borderRadius:8,
},


buttonText:{
  color:"#fff",
  fontWeight:"bold",
  fontSize:12,
},


});