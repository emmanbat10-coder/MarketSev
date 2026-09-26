import React, {
  useEffect,
  useState,
} from "react";


import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
} from "react-native";


import {
  useRouter,
} from "expo-router";


import {
  Store,
  User,
  LogIn,
  UserPlus,
  LogOut,
  Package,
  Heart,
  PackagePlus,
  ShoppingBag,
  Settings,
  Globe,
  CircleHelp,
  MapPin,
  Pencil,
} from "lucide-react-native";


import {
  supabase,
} from "./services/supabase";





export default function Profile(){



  const router = useRouter();



  const [loading,setLoading] = useState(true);



  const [session,setSession] = useState<any>(null);



  const [profile,setProfile] = useState<any>(null);



  const [store,setStore] = useState<any>(null);



  const [productsCount,setProductsCount] = useState(0);




  useEffect(()=>{


    loadData();



    const {

      data:{subscription},

    } = supabase.auth.onAuthStateChange(
  (_event, newSession) => {
    setSession(newSession);
    loadData();
  }
);



    return()=>{


      subscription.unsubscribe();


    };


  },[]);







  async function loadData(){


    try{


      setLoading(true);




      const {

        data:{session},

      } = await supabase.auth.getSession();




      setSession(session);





      if(!session){


        setProfile(null);

        setStore(null);

        setProductsCount(0);


        return;

      }







      const {

        data:profileData,

        error:profileError,

      } = await supabase

        .from("profiles")

        .select("*")

        .eq(

          "id",

          session.user.id

        )

        .maybeSingle();





      if(profileError){


        console.log(

          "Erreur profil :",

          profileError

        );


      }




      setProfile(profileData);







      const {

        data:storeData,

        error:storeError,

      } = await supabase

        .from("stores")

        .select("*")

        .eq(

          "user_id",

          session.user.id

        )

        .maybeSingle();





      if(storeError){


        console.log(

          "Erreur boutique :",

          storeError

        );


      }




      setStore(storeData);








      const {

        count,

      } = await supabase

        .from("products")

        .select(

          "*",

          {

            count:"exact",

            head:true,

          }

        )

        .eq(

          "merchant_id",

          session.user.id

        );





      setProductsCount(count || 0);




    }

    catch(error){


      console.log(

        "Erreur chargement :",

        error

      );


    }

    finally{


      setLoading(false);


    }


  }




  if(loading){


    return(

      <View style={styles.loadingContainer}>


        <ActivityIndicator

          size="large"

          color="#22C55E"

        />


      </View>

    );


  }






  if(!session){


    return(

      <ScrollView

        contentContainerStyle={styles.container}

        showsVerticalScrollIndicator={false}

      >



        <Image

          source={require("./assets/image/logo.png")}
          style={styles.logo}

        />





        <Text style={styles.title}>

          Bienvenue sur MarketSev

        </Text>





        <Text style={styles.subtitle}>

          Trouvez facilement les meilleurs produits et boutiques.

        </Text>







        <TouchableOpacity

          style={styles.loginButton}

          onPress={()=>router.push("/auth/login")}

        >



          <LogIn

            size={22}

            color="#FFFFFF"

          />



          <Text style={styles.loginText}>

            Se connecter

          </Text>



        </TouchableOpacity>







        <TouchableOpacity

          style={styles.clientButton}

          onPress={()=>router.push("/auth/register")}

        >



          <UserPlus

            size={22}

            color="#22C55E"

          />



          <Text style={styles.clientText}>

            Cr�er un compte client

          </Text>



        </TouchableOpacity>







        <TouchableOpacity

          style={styles.merchantButton}

          onPress={()=>router.push("/merchant/create-store")}

        >



          <Store

            size={22}

            color="#FFFFFF"

          />



          <Text style={styles.merchantText}>

            Cr�er un compte commer�ant

          </Text>



        </TouchableOpacity>





      </ScrollView>

    );


  }
  




  if(session && !store){

    return(

      <ScrollView>

        ...

      </ScrollView>

    );

  }





  if(session && !store){


    return(

      <ScrollView

        contentContainerStyle={styles.container}

        showsVerticalScrollIndicator={false}

      >





        <View style={styles.profileCard}>


          <View style={styles.avatar}>


            <User

              size={50}

              color="#22C55E"

            />


          </View>







          <Text style={styles.name}>


            {

              profile?.nom ||

              "Utilisateur MarketSev"

            }


          </Text>








          <Text style={styles.email}>


            {

              session.user.email

            }


          </Text>



        </View>









        <Text style={styles.sectionTitle}>

          Mon compte

        </Text>







        <TouchableOpacity

          style={styles.menuItem}

          onPress={()=>router.push("/merchant/create-store")}

        >



          <Store

            size={24}

            color="#22C55E"

          />



          <Text style={styles.menuText}>

            Cr�er ma boutique

          </Text>



        </TouchableOpacity>







        <TouchableOpacity

          style={styles.menuItem}

          onPress={()=>router.push("/profile/edit")}

        >



          <Pencil

            size={24}

            color="#208AEF"

          />



          <Text style={styles.menuText}>

            Modifier mon profil

          </Text>



        </TouchableOpacity>








        <Text style={styles.sectionTitle}>

          Param�tres

        </Text>







        <TouchableOpacity

          style={styles.menuItem}

          onPress={()=>router.push("/settings")}

        >



          <Settings

            size={24}

            color="#64748B"

          />



          <Text style={styles.menuText}>

            Param�tres

          </Text>



        </TouchableOpacity>








        <TouchableOpacity

          style={[

            styles.menuItem,

            styles.logout

          ]}

          onPress={async()=>{


            await supabase.auth.signOut();


            setSession(null);

            setProfile(null);

            setStore(null);


          }}

        >



          <LogOut

            size={24}

            color="#EF4444"

          />



          <Text style={styles.logoutText}>

            D�connexion

          </Text>



        </TouchableOpacity>






      </ScrollView>

    );


  }
  




  return(

    <ScrollView

      contentContainerStyle={styles.container}

      showsVerticalScrollIndicator={false}

    >






      <View style={styles.profileHeader}>


        {

          store?.image ?

          (

            <Image

              source={{

                uri:store.image

              }}

              style={styles.avatarImage}

            />

          )

          :

          (

            <View style={styles.avatar}>


              <User

                size={50}

                color="#22C55E"

              />


            </View>

          )


        }







        <Text style={styles.name}>


          {

            store?.nom_boutique ||

            "Ma boutique"

          }


        </Text>








        <View style={styles.locationRow}>


          <MapPin

            size={17}

            color="#64748B"

          />



          <Text style={styles.location}>


            {

              store?.ville ||

              "RDC"

            }


          </Text>



        </View>








        <TouchableOpacity

          style={styles.editButton}

          onPress={()=>router.push("/profile/edit")}

        >



          <Pencil

            size={18}

            color="#22C55E"

          />



          <Text style={styles.editText}>

            Modifier le profil

          </Text>



        </TouchableOpacity>





      </View>









      <View style={styles.card}>


        <Text style={styles.sectionTitle}>

          Tableau de bord

        </Text>







        <View style={styles.stats}>


          <View style={styles.statBox}>


            <Package

              size={24}

              color="#22C55E"

            />



            <Text style={styles.number}>

              {productsCount}

            </Text>



            <Text style={styles.label}>

              Produits

            </Text>



          </View>







          <View style={styles.statBox}>


            <Heart

              size={24}

              color="#EF4444"

            />



            <Text style={styles.number}>

              0

            </Text>



            <Text style={styles.label}>

              Favoris

            </Text>



          </View>





        </View>



      </View>




      <Text style={styles.sectionTitle}>

        Gestion boutique

      </Text>







      <TouchableOpacity

        style={styles.menuItem}

        onPress={()=>router.push("/merchant/add-product")}

      >



        <PackagePlus

          size={24}

          color="#22C55E"

        />



        <Text style={styles.menuText}>

          Ajouter un produit

        </Text>



      </TouchableOpacity>







      <TouchableOpacity

        style={styles.menuItem}

        onPress={()=>router.push("/merchant/products")}

      >



        <ShoppingBag

          size={24}

          color="#208AEF"

        />



        <Text style={styles.menuText}>

          Mes produits

        </Text>



      </TouchableOpacity>







      <TouchableOpacity

        style={styles.menuItem}

        onPress={()=>router.push("/store/"+store.id)}

      >



        <Store

          size={24}

          color="#22C55E"

        />



        <Text style={styles.menuText}>

          Ma boutique

        </Text>



      </TouchableOpacity>








      <Text style={styles.sectionTitle}>

        Param�tres

      </Text>







      <TouchableOpacity

        style={styles.menuItem}

        onPress={()=>router.push("/settings")}

      >



        <Settings

          size={24}

          color="#64748B"

        />



        <Text style={styles.menuText}>

          Param�tres

        </Text>



      </TouchableOpacity>







      <TouchableOpacity

        style={styles.menuItem}

        onPress={()=>router.push("/language")}

      >



        <Globe

          size={24}

          color="#208AEF"

        />



        <Text style={styles.menuText}>

          Langue

        </Text>



      </TouchableOpacity>







      <TouchableOpacity

        style={styles.menuItem}

        onPress={()=>router.push("/help")}

      >



        <CircleHelp

          size={24}

          color="#F59E0B"

        />



        <Text style={styles.menuText}>

          Aide et assistance

        </Text>



      </TouchableOpacity>








      <TouchableOpacity

        style={[

          styles.menuItem,

          styles.logout

        ]}

        onPress={async()=>{


          const {

            error

          } = await supabase.auth.signOut();





          if(error){


            Alert.alert(

              "Erreur",

              "D�connexion impossible."

            );


            return;

          }






          setSession(null);

          setProfile(null);

          setStore(null);

          setProductsCount(0);



        }}

      >



        <LogOut

          size={24}

          color="#EF4444"

        />



        <Text style={styles.logoutText}>

          D�connexion

        </Text>



      </TouchableOpacity>







      <View style={{height:40}} />





    </ScrollView>

  );


}

const styles = StyleSheet.create({


  container:{

    flexGrow:1,

    padding:20,

    backgroundColor:"#F8FAFC",

  },



  loadingContainer:{

    flex:1,

    justifyContent:"center",

    alignItems:"center",

    backgroundColor:"#F8FAFC",

  },



  logo:{

    width:120,

    height:120,

    marginTop:50,

    marginBottom:25,

    alignSelf:"center",

  },



  title:{

    fontSize:24,

    fontWeight:"700",

    color:"#0F172A",

    textAlign:"center",

  },



  subtitle:{

    marginTop:10,

    color:"#64748B",

    textAlign:"center",

    fontSize:15,

  },



  loginButton:{

    width:"100%",

    marginTop:35,

    padding:16,

    borderRadius:15,

    backgroundColor:"#208AEF",

    flexDirection:"row",

    justifyContent:"center",

    alignItems:"center",

  },



  loginText:{

    color:"#FFFFFF",

    fontSize:16,

    fontWeight:"700",

    marginLeft:10,

  },



  clientButton:{

    width:"100%",

    marginTop:15,

    padding:16,

    borderRadius:15,

    backgroundColor:"#FFFFFF",

    borderWidth:1,

    borderColor:"#22C55E",

    flexDirection:"row",

    justifyContent:"center",

    alignItems:"center",

  },



  clientText:{

    color:"#22C55E",

    fontSize:16,

    fontWeight:"700",

    marginLeft:10,

  },



  merchantButton:{

    width:"100%",

    marginTop:15,

    padding:16,

    borderRadius:15,

    backgroundColor:"#22C55E",

    flexDirection:"row",

    justifyContent:"center",

    alignItems:"center",

  },



  merchantText:{

    color:"#FFFFFF",

    fontSize:16,

    fontWeight:"700",

    marginLeft:10,

  },



  profileCard:{

    width:"100%",

    backgroundColor:"#FFFFFF",

    borderRadius:20,

    padding:25,

    alignItems:"center",

  },



  profileHeader:{

    width:"100%",

    backgroundColor:"#FFFFFF",

    borderRadius:20,

    padding:20,

    alignItems:"center",

  },



  avatar:{

    width:110,

    height:110,

    borderRadius:55,

    backgroundColor:"#DCFCE7",

    justifyContent:"center",

    alignItems:"center",

  },



  avatarImage:{

    width:110,

    height:110,

    borderRadius:55,

  },



  name:{

    marginTop:15,

    fontSize:22,

    fontWeight:"700",

    color:"#0F172A",

  },



  email:{

    marginTop:8,

    color:"#64748B",

  },



  locationRow:{

    flexDirection:"row",

    alignItems:"center",

    marginTop:8,

  },



  location:{

    marginLeft:5,

    color:"#64748B",

  },



  editButton:{

    marginTop:15,

    paddingHorizontal:18,

    paddingVertical:10,

    borderRadius:20,

    borderWidth:1,

    borderColor:"#22C55E",

    flexDirection:"row",

    alignItems:"center",

  },



  editText:{

    marginLeft:8,

    color:"#22C55E",

    fontWeight:"600",

  },



  card:{

    width:"100%",

    backgroundColor:"#FFFFFF",

    borderRadius:20,

    padding:15,

    marginTop:20,

  },



  sectionTitle:{

    width:"100%",

    fontSize:20,

    fontWeight:"700",

    color:"#0F172A",

    marginTop:20,

    marginBottom:12,

  },



  stats:{

    flexDirection:"row",

    justifyContent:"space-around",

  },



  statBox:{

    width:"40%",

    padding:15,

    borderRadius:15,

    backgroundColor:"#F8FAFC",

    alignItems:"center",

  },



  number:{

    fontSize:22,

    fontWeight:"700",

    marginTop:8,

    color:"#0F172A",

  },



  label:{

    marginTop:5,

    color:"#64748B",

  },



  menuItem:{

    width:"100%",

    backgroundColor:"#FFFFFF",

    padding:18,

    borderRadius:16,

    flexDirection:"row",

    alignItems:"center",

    marginBottom:12,

  },



  menuText:{

    marginLeft:15,

    fontSize:16,

    fontWeight:"600",

    color:"#0F172A",

  },



  logout:{

    borderWidth:1,

    borderColor:"#FCA5A5",

  },



  logoutText:{

    marginLeft:15,

    fontSize:16,

    fontWeight:"600",

    color:"#EF4444",

  },


});