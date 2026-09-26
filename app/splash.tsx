import React, { useEffect, useRef } from "react";

import {
  View,
  Text,
  StyleSheet,
  Image,
  Animated,
} from "react-native";


import { router } from "expo-router";



export default function Splash(){


  const logoAnim = useRef(
    new Animated.Value(0)
  ).current;


  const textAnim = useRef(
    new Animated.Value(0)
  ).current;



  useEffect(()=>{


    Animated.sequence([


      Animated.timing(

        logoAnim,

        {
          toValue:1,

          duration:1200,

          useNativeDriver:true,

        }

      ),



      Animated.timing(

        textAnim,

        {
          toValue:1,

          duration:1000,

          useNativeDriver:true,

        }

      )


    ]).start();



    setTimeout(()=>{


      router.replace("/(tabs)/home");


    },3500);



  },[]);





return(


<View style={styles.container}>


<Animated.Image


source={require("../assets/image/logo.png")}


style={[

styles.logo,

{

opacity:logoAnim,

transform:[

{

scale:logoAnim.interpolate({

inputRange:[0,1],

outputRange:[0.5,1],

})

}

]

}

]}


/>





<Animated.Text


style={[

styles.name,

{

opacity:textAnim,

transform:[

{

translateY:textAnim.interpolate({

inputRange:[0,1],

outputRange:[30,0],

})

}

]

}

]}


>


MarketSev


</Animated.Text>





<Text style={styles.slogan}>

Votre march� en ligne

</Text>



</View>


);


}





const styles = StyleSheet.create({



container:{


flex:1,


backgroundColor:"#FFFFFF",


justifyContent:"center",


alignItems:"center",


},




logo:{


width:130,


height:130,


borderRadius:30,


},




name:{


marginTop:20,


fontSize:35,


fontWeight:"bold",


color:"#22C55E",


},




slogan:{


marginTop:8,


fontSize:16,


color:"#64748B",


},



});