import React, { useEffect, useState } from "react";

import {
  ActivityIndicator,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import * as MediaLibrary from "expo-media-library";

import { router } from "expo-router";


export default function MediaTestScreen() {

  const [loading, setLoading] =
    useState(true);

  const [permissionGranted, setPermissionGranted] =
    useState(false);

  const [photos, setPhotos] =
    useState<MediaLibrary.Asset[]>([]);

  const [selectedImage, setSelectedImage] =
    useState<string | null>(null);


  useEffect(() => {
    loadPhotos();
  }, []);


  async function loadPhotos() {

    try {

      setLoading(true);

      const permission =
        await MediaLibrary.requestPermissionsAsync();

      if (!permission.granted) {

        setPermissionGranted(false);

        return;
      }

      setPermissionGranted(true);

      const result =
        await MediaLibrary.getAssetsAsync({

          mediaType: "photo",

          first: 50,

          sortBy: [
            MediaLibrary.SortBy.creationTime,
          ],

        });

      setPhotos(
        result.assets || []
      );

    } catch (error) {

      console.log(
        "Erreur MediaLibrary :",
        error
      );

    } finally {

      setLoading(false);

    }
  }


  if (loading) {

    return (
      <View style={styles.center}>

        <ActivityIndicator
          size="large"
          color="#22C55E"
        />

        <Text style={styles.loadingText}>
          Chargement des images...
        </Text>

      </View>
    );

  }


  if (!permissionGranted) {

    return (
      <View style={styles.center}>

        <Text style={styles.title}>
          Autorisation nécessaire
        </Text>

        <Text style={styles.text}>
          MarketSev a besoin d'accéder aux images
          de votre appareil.
        </Text>

      </View>
    );

  }


  return (

    <View style={styles.container}>

      <TouchableOpacity
        style={styles.backButton}
        onPress={() => router.back()}
      >

        <Text style={styles.backText}>
          ← Retour
        </Text>

      </TouchableOpacity>


      <Text style={styles.title}>
        Choisir une image
      </Text>


      {selectedImage && (

        <View style={styles.previewBox}>

          <Text style={styles.previewTitle}>
            Image sélectionnée
          </Text>

          <Image
            source={{
              uri: selectedImage,
            }}
            style={styles.preview}
            resizeMode="contain"
          />

        </View>

      )}


      <FlatList
        data={photos}
        keyExtractor={(item) =>
          item.id
        }
        numColumns={3}
        contentContainerStyle={
          styles.grid
        }
        renderItem={({ item }) => (

          <TouchableOpacity
            style={styles.photoButton}
            activeOpacity={0.8}
            onPress={() =>
              setSelectedImage(
                item.uri
              )
            }
          >

            <Image
              source={{
                uri: item.uri,
              }}
              style={styles.photo}
              resizeMode="cover"
            />

          </TouchableOpacity>

        )}
      />

    </View>

  );
}


const styles =
  StyleSheet.create({

    container: {

      flex: 1,

      backgroundColor:
        "#F8FAFC",

      paddingTop:
        50,

    },

    center: {

      flex: 1,

      backgroundColor:
        "#F8FAFC",

      alignItems:
        "center",

      justifyContent:
        "center",

      padding:
        25,

    },

    loadingText: {

      marginTop:
        12,

      color:
        "#64748B",

    },

    backButton: {

      marginHorizontal:
        16,

      marginBottom:
        10,

    },

    backText: {

      fontSize:
        15,

      fontWeight:
        "700",

      color:
        "#22C55E",

    },

    title: {

      fontSize:
        23,

      fontWeight:
        "700",

      color:
        "#0F172A",

      textAlign:
        "center",

      marginBottom:
        15,

    },

    text: {

      fontSize:
        14,

      lineHeight:
        21,

      color:
        "#64748B",

      textAlign:
        "center",

    },

    previewBox: {

      marginHorizontal:
        16,

      marginBottom:
        15,

      padding:
        10,

      borderRadius:
        14,

      backgroundColor:
        "#FFFFFF",

      borderWidth:
        1,

      borderColor:
        "#BBF7D0",

    },

    previewTitle: {

      fontSize:
        12,

      fontWeight:
        "700",

      color:
        "#166534",

      marginBottom:
        8,

    },

    preview: {

      width:
        "100%",

      height:
        180,

    },

    grid: {

      paddingHorizontal:
        10,

      paddingBottom:
        30,

    },

    photoButton: {

      width:
        "33.33%",

      aspectRatio:
        1,

      padding:
        3,

    },

    photo: {

      width:
        "100%",

      height:
        "100%",

      borderRadius:
        8,

      backgroundColor:
        "#E2E8F0",

    },

  });