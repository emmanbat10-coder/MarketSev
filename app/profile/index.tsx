import { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from "react-native";
import { router } from "expo-router";
import { supabase } from "../../services/supabase";
import { useTheme } from "../../lib/settings/ThemeContext";


export default function Profile() {

  const [profile, setProfile] = useState<any>(null);

  const { darkMode, toggleTheme } = useTheme();


  useEffect(() => {
    getProfile();
  }, []);



  async function getProfile() {

    const {
      data: { user },
    } = await supabase.auth.getUser();


    if (!user) {

      router.replace("/auth/login");
      return;

    }



    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();



    if (error) {

      Alert.alert(
        "Erreur",
        error.message
      );

      return;

    }


    setProfile(data);

  }




  async function logout() {

    await supabase.auth.signOut();

    router.replace("/auth/login");

  }




  function becomeMerchant() {


    if(profile.role === "merchant"){

      router.push("/merchant");

    } else {

      router.push("/merchant/create-store");

    }

  }




  if (!profile) {

    return (

      <View style={styles.container}>

        <Text>
          Chargement...
        </Text>

      </View>

    );

  }




  return (

    <View
      style={[
        styles.container,
        darkMode && styles.darkContainer,
      ]}
    >


      <Text style={styles.logo}>
        🛒 MarketSev
      </Text>



      <Text
        style={[
          styles.title,
          darkMode && styles.darkText,
        ]}
      >
        Mon profil
      </Text>




      <View
        style={[
          styles.card,
          darkMode && styles.darkCard,
        ]}
      >


        <Text
          style={[
            styles.text,
            darkMode && styles.darkText,
          ]}
        >
          👤 Nom : {profile.nom}
        </Text>



        <Text
          style={[
            styles.text,
            darkMode && styles.darkText,
          ]}
        >
          📧 Email : {profile.email}
        </Text>



        <Text
          style={[
            styles.text,
            darkMode && styles.darkText,
          ]}
        >
          📱 Téléphone : {profile.telephone}
        </Text>



        <Text
          style={[
            styles.text,
            darkMode && styles.darkText,
          ]}
        >
          🏷️ Rôle : {profile.role}
        </Text>


      </View>





      <TouchableOpacity
        style={[
          styles.option,
          darkMode && styles.darkCard,
        ]}
        onPress={toggleTheme}
      >

        <Text
          style={[
            styles.text,
            darkMode && styles.darkText,
          ]}
        >
          🌙 Mode sombre : {darkMode ? "Activé" : "Désactivé"}
        </Text>


      </TouchableOpacity>





      <TouchableOpacity
        style={[
          styles.option,
          darkMode && styles.darkCard,
        ]}
      >

        <Text
          style={[
            styles.text,
            darkMode && styles.darkText,
          ]}
        >
          🌍 Langue : Français
        </Text>


      </TouchableOpacity>





      <TouchableOpacity
        style={[
          styles.option,
          darkMode && styles.darkCard,
        ]}
        onPress={becomeMerchant}
      >

        <Text
          style={[
            styles.text,
            darkMode && styles.darkText,
          ]}
        >
          🏪 {
            profile.role === "merchant"
            ? "Mon espace commerçant"
            : "Devenir commerçant"
          }
        </Text>


      </TouchableOpacity>






      <TouchableOpacity
        style={styles.logout}
        onPress={logout}
      >

        <Text style={styles.logoutText}>
          🚪 Déconnexion
        </Text>

      </TouchableOpacity>



    </View>

  );

}





const styles = StyleSheet.create({

container:{
  flex:1,
  padding:25,
  justifyContent:"center",
  backgroundColor:"#F5F9FF",
},


darkContainer:{
  backgroundColor:"#121212",
},


logo:{
  textAlign:"center",
  fontSize:30,
  fontWeight:"bold",
  color:"#1FAF5A",
  marginBottom:20,
},


title:{
  textAlign:"center",
  fontSize:24,
  fontWeight:"bold",
  color:"#1565C0",
  marginBottom:20,
},


card:{
  backgroundColor:"#fff",
  padding:20,
  borderRadius:15,
  marginBottom:20,
},


darkCard:{
  backgroundColor:"#222",
},


text:{
  fontSize:16,
  marginBottom:12,
  color:"#222",
},


darkText:{
  color:"#fff",
},


option:{
  backgroundColor:"#fff",
  padding:15,
  borderRadius:12,
  marginBottom:10,
},


logout:{
  backgroundColor:"#1FAF5A",
  padding:15,
  borderRadius:12,
  marginTop:20,
},


logoutText:{
  color:"#fff",
  textAlign:"center",
  fontWeight:"bold",
},


});