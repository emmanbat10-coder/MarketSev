import React from "react";
import {
  TextInput,
  StyleSheet,
} from "react-native";

export default function AppInput(props:any){

  return(

    <TextInput
      {...props}
      style={[
        styles.input,
        props.style
      ]}
    />

  );

}

const styles=StyleSheet.create({

input:{
backgroundColor:"#fff",
borderWidth:1,
borderColor:"#ddd",
padding:15,
borderRadius:14,
marginBottom:12,
fontSize:16,
},

});