import React, { useEffect, useState } from "react";
import StoreStats from "../../components/store/StoreStats";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from "react-native";

import { supabase } from "../../services/supabase";

import StoreHeader from "../../components/store/StoreHeader";
import StoreContactCard from "../../components/store/StoreContactCard";
import StoreAboutCard from "../../components/store/StoreAboutCard";
import StoreProducts from "../../components/store/StoreProducts";



export default function MyStore(){


const [loading,setLoading] = useState(true);

const [store,setStore] = useState<any>(null);

const [products,setProducts] = useState<any[]>([]);





useEffect(()=>{

loadData();

},[]);





async function loadData(){


try{


const {

data:{
session

}

}

=

await supabase.auth.getSession();





if(!session){

setLoading(false);

return;

}





const {

data:storeData,

error:storeError

}

=

await supabase

.from("stores")

.select("*")

.eq(
"user_id",
session.user.id
)

.single();





if(storeError){

console.log(storeError);

}





setStore(storeData);







const {

data:productsData,

error:productsError

}

=

await supabase

.from("products")

.select("*")

.eq(
"merchant_id",
session.user.id
)

.order(
"created_at",
{
ascending:false
}

);





if(productsError){

console.log(productsError);

}



setProducts(productsData || []);





}

catch(error){

console.log(error);

}

finally{

setLoading(false);

}


}





if(loading){


return(

<View style={styles.center}>

<ActivityIndicator

size="large"

color="#22C55E"

/>

</View>

);


}





return(

<ScrollView

style={styles.container}

showsVerticalScrollIndicator={false}

>


<StoreHeader

store={store}

/>


<StoreStats

productsCount={products.length}

favoritesCount={0}

/>
<StoreContactCard

store={store}

/>



<StoreAboutCard

store={store}

/>



<StoreProducts

products={products}

/>



</ScrollView>

);

}





const styles = StyleSheet.create({

container:{

flex:1,

backgroundColor:"#F8FAFC",

padding:20,

},


center:{

flex:1,

justifyContent:"center",

alignItems:"center",

},

});