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

  const [images, setImages] = useState<string[]>([]);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");

  const [currency, setCurrency] = useState("USD");

  const [category, setCategory] = useState("");
  const [categories, setCategories] = useState<any[]>([]);

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadCategories();
  }, []);

  async function loadCategories() {

    const { data, error } = await supabase
      .from("categories")
      .select("id,name")
      .order("name");

    console.log("categories =", data);
    console.log("erreur =", error);

    if (error) {
      Alert.alert(
        "Erreur catégories",
        error.message
      );
      return;
    }

    setCategories(data || []);
  }

  async function pickImage() {

    if (images.length >= 5) {
      Alert.alert(
        "Limite",
        "Maximum 5 images"
      );
      return;
    }

    const permission =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert(
        "Permission refusée",
        "Autorisez l'accès aux photos"
      );
      return;
    }

    const result =
      await ImagePicker.launchImageLibraryAsync({

        mediaTypes:
          ImagePicker.MediaTypeOptions.Images,

        quality: 0.5,

        allowsEditing: false,

      });

    if (!result.canceled) {

      console.log(
        "PHOTO :",
        result.assets[0].uri
      );

      setImages((prev) => [
        ...prev,
        result.assets[0].uri,
      ]);

    }

  }
  async function uploadImages() {

  let urls: string[] = [];

  for (const img of images) {

    const response = await fetch(img);

    const blob = await response.blob();

    const fileName =
      `product-${Date.now()}-${Math.floor(Math.random() * 100000)}.jpg`;

    const { error } = await supabase.storage
      .from("produits")
      .upload(fileName, blob, {
        contentType: "image/jpeg",
      });

    if (error) {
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



async function saveProduct() {

  if (!name || !price || !category) {

    Alert.alert(
      "Erreur",
      "Le nom, le prix et la catégorie sont obligatoires."
    );

    return;

  }

  try {

    setLoading(true);

    const { data: auth } =
      await supabase.auth.getUser();

    if (!auth.user) {

      Alert.alert(
        "Erreur",
        "Utilisateur non connecté."
      );

      return;

    }

    const imageUrls =
      await uploadImages();

    const { error } =
      await supabase
        .from("products")
        .insert({

          name: name,

          description: description,

          price: Number(price),

          currency: currency,

          category: category,

          user_id: auth.user.id,

          image1: imageUrls[0] || null,
          image2: imageUrls[1] || null,
          image3: imageUrls[2] || null,
          image4: imageUrls[3] || null,
          image5: imageUrls[4] || null,

          available: true,

          favorites: 0,

        });

    if (error) {

      console.log(error);

      Alert.alert(
        "Erreur Supabase",
        error.message
      );

      return;

    }

    Alert.alert(
      "Succès",
      "Produit ajouté avec succès."
    );

    setImages([]);
    setName("");
    setDescription("");
    setPrice("");
    setCategory("");

  }

  catch (e) {

    console.log(e);

    Alert.alert(
      "Erreur",
      "Impossible d'ajouter le produit."
    );

  }

  finally {

    setLoading(false);

  }

}return (

  <ScrollView style={styles.container}>

    <Text style={styles.title}>
      Ajouter un produit
    </Text>

    <TouchableOpacity
      style={styles.button}
      onPress={pickImage}
    >
      <Text style={styles.buttonText}>
        📷 Ajouter photo ({images.length}/5)
      </Text>
    </TouchableOpacity>

    <View style={styles.images}>

      {images.map((img, index) => (

        <Image
          key={index}
          source={{ uri: String(img) }}
          style={styles.image}
        />

      ))}

    </View>

    <TextInput
      style={styles.input}
      placeholder="Nom du produit"
      value={name}
      onChangeText={setName}
    />

    <TextInput
      style={[styles.input, styles.area]}
      placeholder="Description"
      multiline
      value={description}
      onChangeText={setDescription}
    />

    <TextInput
      style={styles.input}
      placeholder="Prix"
      keyboardType="numeric"
      value={price}
      onChangeText={setPrice}
    />

    <Text style={styles.label}>
      Catégorie
    </Text>

    <View style={styles.categories}>

      {categories.map((cat) => (

        <TouchableOpacity
          key={cat.id}
          style={[
            styles.catButton,
            category === cat.name && styles.selected
          ]}
          onPress={() => setCategory(cat.name)}
        >

          <Text
            style={{
              color: category === cat.name ? "#fff" : "#000",
              fontWeight: "bold",
            }}
          >
            {cat.name}
          </Text>

        </TouchableOpacity>

      ))}

    </View>

    <TouchableOpacity
      style={styles.save}
      onPress={saveProduct}
      disabled={loading}
    >

      {loading ? (
        <ActivityIndicator color="#fff" />
      ) : (
        <Text style={styles.buttonText}>
          ☁️ Publier
        </Text>
      )}

    </TouchableOpacity>

  </ScrollView>

);

}

const styles = StyleSheet.create({

  selected: {
    backgroundColor: "#1FAF5A",
  },

  container: {
    flex: 1,
    backgroundColor: "#F5F9FF",
    padding: 20,
  },

  title: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#1565C0",
    marginBottom: 20,
  },

  button: {
    backgroundColor: "#1FAF5A",
    padding: 15,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 15,
  },

  buttonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },

  images: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 20,
  },

  image: {
    width: 90,
    height: 90,
    borderRadius: 10,
    margin: 5,
  },

  input: {
    backgroundColor: "#fff",
    padding: 14,
    borderRadius: 10,
    marginBottom: 12,
    fontSize: 16,
  },

  area: {
    height: 100,
    textAlignVertical: "top",
  },

  label: {
    fontWeight: "bold",
    fontSize: 16,
    marginBottom: 10,
  },

  categories: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 20,
  },

  catButton: {
    backgroundColor: "#ddd",
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 10,
  },

  save: {
    backgroundColor: "#1565C0",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 10,
    marginBottom: 40,
  },

});