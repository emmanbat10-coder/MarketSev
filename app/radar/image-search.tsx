
import React, { useState } from "react";

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  ScrollView,
  StatusBar,
  useColorScheme,
} from "react-native";

import { router } from "expo-router";

import * as ImagePicker from "expo-image-picker";

import * as ImageManipulator from "expo-image-manipulator";

import * as FileSystem from "expo-file-system/legacy";

import { supabase } from "../../services/supabase";

import {
  ArrowLeft,
  Camera,
  ImagePlus,
  X,
  Search,
  Sparkles,
  ScanSearch,
  ImageIcon,
  RotateCcw,
} from "lucide-react-native";


export default function ImageSearchScreen() {
  const colorScheme = useColorScheme();
  const dark = colorScheme === "dark";

  const [imageUri, setImageUri] =
    useState<string | null>(null);

  const [analyzing, setAnalyzing] =
    useState(false);


  const background = dark
    ? "#07130D"
    : "#F7FBF8";

  const card = dark
    ? "#102019"
    : "#FFFFFF";

  const text = dark
    ? "#FFFFFF"
    : "#102018";

  const secondary = dark
    ? "#A7B8AE"
    : "#6B7B71";

  const border = dark
    ? "#1D3528"
    : "#E4ECE7";

  const green = "#22C55E";
  const blue = "#2563EB";


  /*
  ==========================================================
  GALERIE
  ==========================================================
  */

  const pickFromGallery =
    async () => {

      try {

        const permission =
          await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (!permission.granted) {

          Alert.alert(
            "Permission nécessaire",
            "Autorise MarketSev à accéder à tes photos pour utiliser la recherche par image."
          );

          return;
        }


        const result =
          await ImagePicker.launchImageLibraryAsync(
            {
              mediaTypes: ["images"],

              allowsEditing: true,

              aspect: [1, 1],

              quality: 0.8,
            }
          );


        if (
          result.canceled ||
          !result.assets?.length
        ) {

          return;
        }


        setImageUri(
          result.assets[0].uri
        );

      } catch (error) {

        console.error(
          "Erreur galerie :",
          error
        );

        Alert.alert(
          "Erreur",
          "Impossible d'ouvrir la galerie. Réessaie."
        );
      }
    };


  /*
  ==========================================================
  CAMERA
  ==========================================================
  */

  const takePhoto =
    async () => {

      try {

        const permission =
          await ImagePicker.getCameraPermissionsAsync();


        if (!permission.granted) {

          Alert.alert(
            "Accès à la caméra",
            "MarketSev n'a pas encore l'autorisation d'utiliser la caméra.",
            [
              {
                text: "Annuler",
                style: "cancel",
              },
              {
                text: "Paramètres",
                onPress: () => {
                  // Les paramètres peuvent être ouverts
                  // depuis le système Android.
                },
              },
            ]
          );

          return;
        }


        const result =
          await ImagePicker.launchCameraAsync(
            {
              mediaTypes: ["images"],

              allowsEditing: true,

              aspect: [1, 1],

              quality: 0.8,
            }
          );


        if (
          result.canceled ||
          !result.assets?.length
        ) {

          return;
        }


        setImageUri(
          result.assets[0].uri
        );

      } catch (error) {

        console.error(
          "Erreur caméra :",
          error
        );

        Alert.alert(
          "Erreur",
          "Impossible d'ouvrir la caméra. Réessaie."
        );
      }
    };


  /*
  ==========================================================
  SUPPRIMER IMAGE
  ==========================================================
  */

  const clearImage =
    () => {

      setImageUri(null);

    };


  /*
  ==========================================================
  RECHERCHE VISUELLE
  ==========================================================

  IMAGE
    ↓
  compression
    ↓
  base64
    ↓
  Supabase Edge Function
    ↓
  analyse visuelle
    ↓
  requête détectée
    ↓
  écran Recherche
  ==========================================================
  */

  const analyzeImage = async () => {
  if (!imageUri) {
    Alert.alert(
      "Choisis une image",
      "Ajoute d'abord une photo du produit que tu recherches."
    );

    return;
  }

  try {
    setAnalyzing(true);

    console.log(
      "================================"
    );

    console.log(
      "=== RECHERCHE VISUELLE ==="
    );

    console.log(
      "================================"
    );

    console.log(
      "IMAGE ORIGINALE :",
      imageUri
    );


    /*
    ========================================================
    1. COMPRESSER L'IMAGE
    ========================================================
    */

    const compressed =
      await ImageManipulator.manipulateAsync(
        imageUri,
        [
          {
            resize: {
              width: 1200,
            },
          },
        ],
        {
          compress: 0.6,
          format:
            ImageManipulator.SaveFormat.JPEG,
        }
      );


    console.log(
      "IMAGE COMPRESSÉE :",
      compressed.uri
    );

    console.log(
      "DIMENSIONS :",
      compressed.width,
      "x",
      compressed.height
    );


    /*
    ========================================================
    2. CONVERTIR EN BASE64
    ========================================================
    */

    const base64 =
      await FileSystem.readAsStringAsync(
        compressed.uri,
        {
          encoding:
            FileSystem.EncodingType.Base64,
        }
      );


    if (!base64) {
      throw new Error(
        "Impossible de lire l'image."
      );
    }


    console.log(
      "BASE64 CRÉÉ"
    );


    /*
    ========================================================
    3. CRÉER LA DATA URL
    ========================================================
    */

    const imageData =
      `data:image/jpeg;base64,${base64}`;


    console.log(
      "IMAGE PRÊTE À ÊTRE ENVOYÉE"
    );


    /*
    ========================================================
    4. APPELER SUPABASE
    ========================================================
    */

    console.log(
      "APPEL DE ANALYZE-PRODUCT-IMAGE..."
    );


    const {
      data,
      error,
    } =
      await supabase.functions.invoke(
        "analyze-product-image",
        {
          body: {
            image:
              imageData,
          },
        }
      );


    console.log(
      "RÉPONSE FONCTION :",
      data
    );


    console.log(
      "ERREUR FONCTION :",
      error
    );


    /*
    ========================================================
    5. VÉRIFIER LA RÉPONSE
    ========================================================
    */

    if (error) {
      throw new Error(
        error.message ||
          "Impossible de contacter le moteur visuel."
      );
    }


    if (!data?.success) {
      throw new Error(
        data?.error ||
          "Le produit n'a pas pu être identifié."
      );
    }


    const query =
      String(
        data?.query ||
          ""
      ).trim();


    if (!query) {
      throw new Error(
        "Aucun produit n'a été identifié."
      );
    }


    console.log(
      "PRODUIT IDENTIFIÉ :",
      query
    );


    console.log(
      "CATÉGORIE :",
      data?.category
    );


    console.log(
      "TERMES :",
      data?.terms
    );


    /*
    ========================================================
    6. POUR L'INSTANT : AFFICHER CE QUE L'IA A TROUVÉ
    ========================================================
    
    Nous ne faisons PAS encore la recherche MarketSev.
    On vérifie d'abord que l'analyse visuelle fonctionne.
    ========================================================
    */

    Alert.alert(
      "Produit identifié",
      `Recherche détectée :\n\n${query}`
    );


  } catch (error) {

    console.error(
      "ERREUR RECHERCHE VISUELLE :",
      error
    );


    Alert.alert(
      "Recherche impossible",
      error instanceof Error
        ? error.message
        : "Impossible d'analyser cette image."
    );

  } finally {

    setAnalyzing(
      false
    );

  }
};


  /*
  ==========================================================
  INTERFACE
  ==========================================================
  */

  return (

    <View
      style={[
        styles.container,
        {
          backgroundColor:
            background,
        },
      ]}
    >

      <StatusBar
        barStyle={
          dark
            ? "light-content"
            : "dark-content"
        }

        backgroundColor={
          background
        }
      />


      <ScrollView
        showsVerticalScrollIndicator={
          false
        }

        contentContainerStyle={
          styles.content
        }
      >

        {/* HEADER */}

        <View
          style={
            styles.header
          }
        >

          <TouchableOpacity
            activeOpacity={
              0.8
            }

            onPress={() =>
              router.back()
            }

            style={[
              styles.backButton,
              {
                backgroundColor:
                  card,

                borderColor:
                  border,
              },
            ]}
          >

            <ArrowLeft
              size={21}
              color={text}
            />

          </TouchableOpacity>


          <View
            style={
              styles.headerCenter
            }
          >

            <Text
              style={[
                styles.headerTitle,
                {
                  color:
                    text,
                },
              ]}
            >
              Recherche par image
            </Text>


            <Text
              style={[
                styles.headerSubtitle,
                {
                  color:
                    secondary,
                },
              ]}
            >
              Trouve un produit à partir d'une photo
            </Text>

          </View>


          <View
            style={
              styles.headerPlaceholder
            }
          />

        </View>


        {/* INTRO */}

        <View
          style={
            styles.intro
          }
        >

          <View
            style={[
              styles.introIcon,
              {
                backgroundColor:
                  dark
                    ? "rgba(34,197,94,0.12)"
                    : "#ECFDF3",
              },
            ]}
          >

            <Sparkles
              size={25}
              color={green}
            />

          </View>


          <Text
            style={[
              styles.introTitle,
              {
                color:
                  text,
              },
            ]}
          >
            Qu'est-ce que tu cherches ?
          </Text>


          <Text
            style={[
              styles.introText,
              {
                color:
                  secondary,
              },
            ]}
          >
            Prends une photo ou choisis une image.
            MarketSev va essayer d'identifier le
            produit puis rechercher les produits
            correspondants.
          </Text>

        </View>


        {/* IMAGE */}

        <View
          style={[
            styles.imageCard,
            {
              backgroundColor:
                card,

              borderColor:
                border,
            },
          ]}
        >

          {imageUri ? (

            <View
              style={
                styles.previewContainer
              }
            >

              <Image
                source={{
                  uri:
                    imageUri,
                }}

                style={
                  styles.preview
                }

                resizeMode="cover"
              />


              <TouchableOpacity
                activeOpacity={
                  0.8
                }

                onPress={
                  clearImage
                }

                style={
                  styles.removeButton
                }
              >

                <X
                  size={20}
                  color="#FFFFFF"
                />

              </TouchableOpacity>

            </View>

          ) : (

            <View
              style={
                styles.emptyImage
              }
            >

              <View
                style={[
                  styles.emptyIcon,
                  {
                    backgroundColor:
                      dark
                        ? "rgba(34,197,94,0.10)"
                        : "#ECFDF3",
                  },
                ]}
              >

                <ScanSearch
                  size={42}
                  color={green}
                />

              </View>


              <Text
                style={[
                  styles.emptyTitle,
                  {
                    color:
                      text,
                  },
                ]}
              >
                Ajoute une photo
              </Text>


              <Text
                style={[
                  styles.emptyText,
                  {
                    color:
                      secondary,
                  },
                ]}
              >
                Photo d'un produit, vêtement,
                téléphone, meuble ou autre objet
                que tu recherches.
              </Text>

            </View>

          )}

        </View>


        {/* BOUTONS IMAGE */}

        <View
          style={
            styles.actionRow
          }
        >

          {/* APPAREIL PHOTO */}

          <TouchableOpacity
            activeOpacity={
              0.8
            }

            onPress={
              takePhoto
            }

            style={[
              styles.actionButton,
              {
                backgroundColor:
                  card,

                borderColor:
                  border,
              },
            ]}
          >

            <View
              style={[
                styles.actionIcon,
                {
                  backgroundColor:
                    dark
                      ? "rgba(34,197,94,0.12)"
                      : "#ECFDF3",
                },
              ]}
            >

              <Camera
                size={21}
                color={green}
              />

            </View>


            <Text
              style={[
                styles.actionText,
                {
                  color:
                    text,
                },
              ]}
            >
              Appareil photo
            </Text>

          </TouchableOpacity>


          {/* GALERIE */}

          <TouchableOpacity
            activeOpacity={
              0.8
            }

            onPress={
              pickFromGallery
            }

            style={[
              styles.actionButton,
              {
                backgroundColor:
                  card,

                borderColor:
                  border,
              },
            ]}
          >

            <View
              style={[
                styles.actionIcon,
                {
                  backgroundColor:
                    dark
                      ? "rgba(37,99,235,0.12)"
                      : "#EFF6FF",
                },
              ]}
            >

              <ImageIcon
                size={21}
                color={blue}
              />

            </View>


            <Text
              style={[
                styles.actionText,
                {
                  color:
                    text,
                },
              ]}
            >
              Galerie
            </Text>

          </TouchableOpacity>

        </View>


        {/* CHANGER L'IMAGE */}

        {imageUri && (

          <TouchableOpacity
            activeOpacity={
              0.75
            }

            onPress={
              pickFromGallery
            }

            disabled={
              analyzing
            }

            style={
              styles.changeButton
            }
          >

            <RotateCcw
              size={17}
              color={green}
            />


            <Text
              style={[
                styles.changeText,
                {
                  color:
                    green,
                },
              ]}
            >
              Changer l'image
            </Text>

          </TouchableOpacity>

        )}


        {/* RECHERCHER */}

        <TouchableOpacity
          activeOpacity={
            0.85
          }

          onPress={
            analyzeImage
          }

          disabled={
            !imageUri ||
            analyzing
          }

          style={[
            styles.analyzeButton,
            {
              backgroundColor:
                imageUri
                  ? green
                  : "#A7B8AE",

              opacity:
                analyzing
                  ? 0.7
                  : 1,
            },
          ]}
        >

          {analyzing ? (

            <>

              <ActivityIndicator
                size="small"
                color="#FFFFFF"
              />

              <Text
                style={
                  styles.analyzeText
                }
              >
                Identification en cours...
              </Text>

            </>

          ) : (

            <>

              <ScanSearch
                size={21}
                color="#FFFFFF"
              />

              <Text
                style={
                  styles.analyzeText
                }
              >
                Rechercher ce produit
              </Text>

            </>

          )}

        </TouchableOpacity>


        {/* INFO */}

        <View
          style={[
            styles.infoCard,
            {
              backgroundColor:
                dark
                  ? "rgba(37,99,235,0.08)"
                  : "#EFF6FF",

              borderColor:
                dark
                  ? "rgba(37,99,235,0.18)"
                  : "#DBEAFE",
            },
          ]}
        >

          <Search
            size={19}
            color={blue}
          />


          <Text
            style={[
              styles.infoText,
              {
                color:
                  dark
                    ? "#B9CCFF"
                    : "#365A9C",
              },
            ]}
          >
            MarketSev identifie les éléments visibles
            sur la photo, puis utilise la recherche
            intelligente pour trouver les produits
            disponibles dans les boutiques actives.
          </Text>

        </View>


        <View
          style={{
            height: 30,
          }}
        />

      </ScrollView>

    </View>
  );
}


const styles =
  StyleSheet.create({

    container: {
      flex: 1,
    },

    content: {
      paddingHorizontal: 18,
      paddingTop: 16,
      paddingBottom: 40,
    },

    header: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 25,
    },

    backButton: {
      width: 44,
      height: 44,
      borderRadius: 14,
      borderWidth: 1,
      justifyContent: "center",
      alignItems: "center",
    },

    headerCenter: {
      flex: 1,
      alignItems: "center",
      paddingHorizontal: 10,
    },

    headerTitle: {
      fontSize: 18,
      fontWeight: "800",
    },

    headerSubtitle: {
      fontSize: 11,
      marginTop: 3,
      textAlign: "center",
    },

    headerPlaceholder: {
      width: 44,
    },

    intro: {
      alignItems: "center",
      marginBottom: 20,
    },

    introIcon: {
      width: 52,
      height: 52,
      borderRadius: 17,
      justifyContent: "center",
      alignItems: "center",
      marginBottom: 12,
    },

    introTitle: {
      fontSize: 23,
      fontWeight: "800",
      textAlign: "center",
      marginBottom: 8,
    },

    introText: {
      fontSize: 13,
      lineHeight: 19,
      textAlign: "center",
      maxWidth: 340,
    },

    imageCard: {
      width: "100%",
      aspectRatio: 1,
      maxHeight: 390,
      borderRadius: 24,
      borderWidth: 1,
      overflow: "hidden",
      marginBottom: 14,
    },

    previewContainer: {
      flex: 1,
      position: "relative",
    },

    preview: {
      width: "100%",
      height: "100%",
    },

    removeButton: {
      position: "absolute",
      top: 12,
      right: 12,
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor:
        "rgba(0,0,0,0.65)",
      justifyContent: "center",
      alignItems: "center",
    },

    emptyImage: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      paddingHorizontal: 30,
    },

    emptyIcon: {
      width: 88,
      height: 88,
      borderRadius: 28,
      justifyContent: "center",
      alignItems: "center",
      marginBottom: 18,
    },

    emptyTitle: {
      fontSize: 18,
      fontWeight: "800",
      marginBottom: 8,
    },

    emptyText: {
      fontSize: 12,
      lineHeight: 18,
      textAlign: "center",
    },

    actionRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      gap: 10,
    },

    actionButton: {
      flex: 1,
      minHeight: 70,
      borderRadius: 17,
      borderWidth: 1,
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 12,
    },

    actionIcon: {
      width: 42,
      height: 42,
      borderRadius: 13,
      justifyContent: "center",
      alignItems: "center",
      marginRight: 9,
    },

    actionText: {
      fontSize: 12,
      fontWeight: "800",
      flex: 1,
    },

    changeButton: {
      height: 42,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 7,
      marginTop: 4,
    },

    changeText: {
      fontSize: 13,
      fontWeight: "700",
    },

    analyzeButton: {
      height: 56,
      borderRadius: 17,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 9,
      marginTop: 8,
    },

    analyzeText: {
      color: "#FFFFFF",
      fontSize: 15,
      fontWeight: "800",
    },

    infoCard: {
      flexDirection: "row",
      alignItems: "flex-start",
      borderRadius: 17,
      borderWidth: 1,
      padding: 14,
      marginTop: 14,
      gap: 10,
    },

    infoText: {
      flex: 1,
      fontSize: 11,
      lineHeight: 17,
    },

  });

