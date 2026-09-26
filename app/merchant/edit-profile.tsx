
import React, {
  useEffect,
  useState,
} from "react";

import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";

import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";

import { router } from "expo-router";

import { supabase } from "../../services/supabase";

import {
  Camera,
  Save,
  ArrowLeft,
} from "lucide-react-native";

export default function EditProfile() {

  // =====================================================
  // ÉTATS
  // =====================================================

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [uploadingImage, setUploadingImage] =
    useState(false);

  const [storeId, setStoreId] =
    useState("");

  const [image, setImage] =
    useState("");

  const [selectedImageUri, setSelectedImageUri] =
    useState("");

  const [nomBoutique, setNomBoutique] =
    useState("");

  const [description, setDescription] =
    useState("");

  const [ville, setVille] =
    useState("");

  const [commune, setCommune] =
    useState("");

  const [quartier, setQuartier] =
    useState("");

  const [avenue, setAvenue] =
    useState("");

  const [meuble, setMeuble] =
    useState("");

  const [numeroMagasin, setNumeroMagasin] =
    useState("");

  const [whatsapp, setWhatsapp] =
    useState("");

  const [horaires, setHoraires] =
    useState("");


  // =====================================================
  // CHARGEMENT INITIAL
  // =====================================================

  useEffect(() => {

    loadStore();

  }, []);


  // =====================================================
  // CHARGER LA BOUTIQUE
  // =====================================================

  async function loadStore() {

    try {

      setLoading(true);

      const {
        data: {
          session,
        },
      } =
        await supabase.auth.getSession();


      // -------------------------------------------------
      // SESSION
      // -------------------------------------------------

      if (!session) {

        Alert.alert(
          "Connexion requise",
          "Vous devez être connecté."
        );

        router.back();

        return;
      }


      console.log(
        "UTILISATEUR CONNECTÉ :",
        session.user.id
      );


      // -------------------------------------------------
      // RECHERCHER LA BOUTIQUE
      // -------------------------------------------------

      const {
        data,
        error,
      } =
        await supabase
          .from("stores")
          .select("*")
          .eq(
            "user_id",
            session.user.id
          )
          .single();


      if (error) {

        console.log(
          "ERREUR CHARGEMENT BOUTIQUE :",
          error
        );

        Alert.alert(
          "Erreur",
          "Impossible de charger votre boutique."
        );

        return;
      }


      if (!data) {

        Alert.alert(
          "Boutique introuvable",
          "Aucune boutique n'a été trouvée."
        );

        return;
      }


      console.log(
        "BOUTIQUE CHARGÉE :",
        data
      );


      // -------------------------------------------------
      // REMPLIR LES CHAMPS
      // -------------------------------------------------

      setStoreId(
        String(data.id)
      );

      setImage(
        data.image || ""
      );

      setNomBoutique(
        data.nom_boutique || ""
      );

      setDescription(
        data.description || ""
      );

      setVille(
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

      setMeuble(
        data.meuble || ""
      );

      setNumeroMagasin(
        data.numero_magasin || ""
      );

      setWhatsapp(
        data.whatsapp || ""
      );

      setHoraires(
        data.horaires || ""
      );

    }

    catch (error) {

      console.log(
        "ERREUR LOAD STORE :",
        error
      );

      Alert.alert(
        "Erreur",
        "Une erreur est survenue."
      );

    }

    finally {

      setLoading(false);

    }

  }


  // =====================================================
  // CHOISIR UNE IMAGE
  // =====================================================

  async function pickImage() {

    try {

      const permission =
        await ImagePicker
          .requestMediaLibraryPermissionsAsync();


      if (!permission.granted) {

        Alert.alert(
          "Permission nécessaire",
          "Autorisez l'accès à vos photos pour choisir le logo de votre boutique."
        );

        return;
      }


      const result =
        await ImagePicker
          .launchImageLibraryAsync({

            mediaTypes: [
              "images",
            ],

            allowsEditing: true,

            aspect: [
              1,
              1,
            ],

            quality: 0.8,

          });


      if (result.canceled) {

        return;
      }


      const uri =
        result.assets?.[0]?.uri;


      if (!uri) {

        Alert.alert(
          "Erreur",
          "Impossible de récupérer l'image sélectionnée."
        );

        return;
      }


      console.log(
        "IMAGE SÉLECTIONNÉE :",
        uri
      );


      setSelectedImageUri(
        uri
      );

    }

    catch (error) {

      console.log(
        "ERREUR CHOIX IMAGE :",
        error
      );

      Alert.alert(
        "Erreur",
        "Impossible de sélectionner cette image."
      );

    }

  }


  // =====================================================
  // COMPRESSER + UPLOAD LOGO
  // =====================================================

  async function uploadStoreImage(
    uri: string
  ): Promise<string | null> {

    try {

      if (!storeId) {

        Alert.alert(
          "Erreur",
          "ID de la boutique introuvable."
        );

        return null;
      }


      setUploadingImage(true);


      console.log(
        "================================"
      );

      console.log(
        "DÉBUT COMPRESSION LOGO"
      );

      console.log(
        "IMAGE ORIGINALE :",
        uri
      );


      // =================================================
      // COMPRESSION
      // =================================================

      const compressedImage =
        await ImageManipulator
          .manipulateAsync(

            uri,

            [
              {
                resize: {
                  width: 800,
                },
              },
            ],

            {
              compress: 0.6,

              format:
                ImageManipulator
                  .SaveFormat
                  .JPEG,
            }

          );


      console.log(
        "IMAGE COMPRESSÉE :",
        compressedImage.uri
      );


      // =================================================
      // LIRE L'IMAGE COMPRESSÉE
      // =================================================

      const response =
        await fetch(
          compressedImage.uri
        );


      if (!response.ok) {

        throw new Error(
          "Impossible de lire l'image compressée."
        );

      }


      const arrayBuffer =
        await response.arrayBuffer();


      console.log(
        "TAILLE IMAGE COMPRESSÉE :",
        arrayBuffer.byteLength
      );


      if (
        arrayBuffer.byteLength === 0
      ) {

        throw new Error(
          "L'image compressée est vide."
        );

      }


      // =================================================
      // NOM FICHIER
      // =================================================

      const fileName =
        `store_${storeId}_${Date.now()}.jpg`;


      const filePath =
        `stores/${fileName}`;


      console.log(
        "BUCKET :",
        "boutiques"
      );


      console.log(
        "CHEMIN STORAGE :",
        filePath
      );


      // =================================================
      // UPLOAD SUPABASE
      // =================================================

      console.log(
        "ENVOI VERS SUPABASE..."
      );


      const {
        data: uploadData,
        error: uploadError,
      } =
        await supabase
          .storage
          .from("boutiques")
          .upload(

            filePath,

            arrayBuffer,

            {

              contentType:
                "image/jpeg",

              upsert: true,

            }

          );


      console.log(
        "RÉSULTAT UPLOAD :",
        uploadData
      );


      if (uploadError) {

        console.log(
          "ERREUR STORAGE :",
          uploadError
        );


        Alert.alert(
          "Erreur",
          uploadError.message
        );


        return null;

      }


      console.log(
        "UPLOAD RÉUSSI"
      );


      // =================================================
      // URL PUBLIQUE
      // =================================================

      const {
        data: publicUrlData,
      } =
        supabase
          .storage
          .from("boutiques")
          .getPublicUrl(
            filePath
          );


      const publicUrl =
        publicUrlData?.publicUrl;


      if (!publicUrl) {

        Alert.alert(
          "Erreur",
          "Impossible de récupérer l'URL du logo."
        );

        return null;

      }


      console.log(
        "URL PUBLIQUE :",
        publicUrl
      );


      console.log(
        "LOGO COMPRESSÉ ENREGISTRÉ"
      );


      console.log(
        "================================"
      );


      return publicUrl;

    }

    catch (error: any) {

      console.log(
        "ERREUR COMPRESSION/UPLOAD :",
        error
      );


      Alert.alert(
        "Erreur",
        error?.message ||
          "Impossible d'envoyer le logo."
      );


      return null;

    }

    finally {

      setUploadingImage(
        false
      );

    }

  }


  // =====================================================
  // ENREGISTRER LA BOUTIQUE
  // =====================================================

  async function saveStore() {

    try {

      if (!storeId) {

        Alert.alert(
          "Erreur",
          "Boutique introuvable."
        );

        return;
      }


      setSaving(true);


      console.log(
        "================================"
      );

      console.log(
        "SAUVEGARDE BOUTIQUE"
      );


      // =================================================
      // SESSION
      // =================================================

      const {
        data: {
          session,
        },
      } =
        await supabase.auth.getSession();


      if (!session) {

        Alert.alert(
          "Connexion requise",
          "Votre session a expiré. Veuillez vous reconnecter."
        );

        return;
      }


      const merchantId =
        session.user.id;


      // =================================================
      // IMAGE ACTUELLE
      // =================================================

      let imageUrl =
        image || "";


      // =================================================
      // NOUVELLE IMAGE
      // =================================================

      if (selectedImageUri) {

        console.log(
          "NOUVELLE IMAGE DÉTECTÉE"
        );


        const uploadedUrl =
          await uploadStoreImage(
            selectedImageUri
          );


        if (!uploadedUrl) {

          console.log(
            "UPLOAD ÉCHOUÉ"
          );

          return;
        }


        imageUrl =
          uploadedUrl;

      }


      // =================================================
      // NETTOYAGE
      // =================================================

      const cleanNomBoutique =
        nomBoutique.trim();

      const cleanDescription =
        description.trim();

      const cleanVille =
        ville.trim();

      const cleanCommune =
        commune.trim();

      const cleanQuartier =
        quartier.trim();

      const cleanAvenue =
        avenue.trim();

      const cleanMeuble =
        meuble.trim();

      const cleanNumeroMagasin =
        numeroMagasin.trim();

      const cleanWhatsapp =
        whatsapp.trim();

      const cleanHoraires =
        horaires.trim();


      // =================================================
      // VALIDATION VILLE
      // =================================================

      if (
        cleanVille.toLowerCase() !==
        "bukavu"
      ) {

        Alert.alert(
          "Ville non autorisée",
          "Pour le moment, MarketSev est disponible uniquement à Bukavu."
        );

        return;
      }


      // =================================================
      // VALIDATION NOM
      // =================================================

      if (!cleanNomBoutique) {

        Alert.alert(
          "Champ obligatoire",
          "Veuillez renseigner le nom de votre boutique."
        );

        return;
      }


      // =================================================
      // UPDATE BOUTIQUE
      // =================================================

      const {
        data: updatedStore,
        error: storeUpdateError,
      } =
        await supabase
          .from("stores")
          .update({

            nom_boutique:
              cleanNomBoutique,

            description:
              cleanDescription,

            ville:
              cleanVille,

            commune:
              cleanCommune,

            quartier:
              cleanQuartier,

            avenue:
              cleanAvenue,

            meuble:
              cleanMeuble,

            numero_magasin:
              cleanNumeroMagasin,

            whatsapp:
              cleanWhatsapp,

            horaires:
              cleanHoraires,

            image:
              imageUrl,

          })
          .eq(
            "id",
            storeId
          )
          .select()
          .single();


      if (storeUpdateError) {

        console.log(
          "ERREUR UPDATE BOUTIQUE :",
          storeUpdateError
        );


        Alert.alert(
          "Erreur",
          storeUpdateError.message
        );


        return;
      }


      if (!updatedStore) {

        Alert.alert(
          "Erreur",
          "La boutique n'a pas été retournée après la modification."
        );

        return;
      }


      console.log(
        "BOUTIQUE MODIFIÉE AVEC SUCCÈS"
      );


      // =================================================
      // SYNCHRONISER LES PRODUITS
      // =================================================

      console.log(
        "MISE À JOUR DES PRODUITS..."
      );


      const {
        error: productsUpdateError,
      } =
        await supabase
          .from("products")
          .update({

            store_id:
              storeId,

            shop_name:
              cleanNomBoutique,

            whatsapp:
              cleanWhatsapp,

            merchant_phone:
              cleanWhatsapp,

            city:
              cleanVille,

            commune:
              cleanCommune,

            quartier:
              cleanQuartier,

            avenue:
              cleanAvenue,

            building_name:
              cleanMeuble,

            store_number:
              cleanNumeroMagasin,

          })
          .eq(
            "merchant_id",
            merchantId
          );


      if (productsUpdateError) {

        console.log(
          "ERREUR UPDATE PRODUITS :",
          productsUpdateError
        );


        Alert.alert(
          "Boutique modifiée",
          "La boutique a été modifiée, mais certains produits n'ont pas pu être synchronisés."
        );


        return;
      }


      console.log(
        "PRODUITS MIS À JOUR"
      );


      // =================================================
      // ÉTAT LOCAL
      // =================================================

      setImage(
        updatedStore.image ||
          imageUrl
      );

      setSelectedImageUri(
        ""
      );


      // =================================================
      // SUCCÈS
      // =================================================

      Alert.alert(
        "Succès",
        "Votre boutique et vos produits ont été modifiés avec succès.",
        [
          {
            text: "OK",

            onPress: () => {

              router.back();

            },

          },
        ]
      );

    }

    catch (error: any) {

      console.log(
        "ERREUR SAUVEGARDE :",
        error
      );


      Alert.alert(
        "Erreur",
        error?.message ||
          "Impossible de modifier la boutique."
      );

    }

    finally {

      setSaving(false);

    }

  }


  // =====================================================
  // IMAGE À AFFICHER
  // =====================================================

  const displayedImage =
    selectedImageUri ||
    image;


  // =====================================================
  // ÉCRAN DE CHARGEMENT
  // =====================================================

  if (loading) {

    return (

      <View
        style={styles.loading}
      >

        <ActivityIndicator
          size="large"
          color="#22C55E"
        />

      </View>

    );

  }


  // =====================================================
  // INTERFACE
  // =====================================================

  return (

    <KeyboardAvoidingView

      style={styles.keyboardContainer}

      behavior={
        Platform.OS === "ios"
          ? "padding"
          : "height"
      }

      keyboardVerticalOffset={
        Platform.OS === "ios"
          ? 0
          : 20
      }

    >

      <ScrollView

        style={styles.container}

        contentContainerStyle={
          styles.contentContainer
        }

        showsVerticalScrollIndicator={
          false
        }

        keyboardShouldPersistTaps="handled"

        keyboardDismissMode="none"

      >

        {/* =================================================
            RETOUR
            ================================================= */}

        <TouchableOpacity

          style={styles.backButton}

          onPress={() =>
            router.back()
          }

          activeOpacity={0.7}

        >

          <ArrowLeft
            size={22}
            color="#0F172A"
          />

          <Text
            style={styles.backText}
          >
            Retour
          </Text>

        </TouchableOpacity>


        {/* =================================================
            TITRE
            ================================================= */}

        <Text
          style={styles.title}
        >
          Modifier ma boutique
        </Text>


        {/* =================================================
            INFORMATIONS BOUTIQUE
            ================================================= */}

        <View
          style={styles.card}
        >

          <Text
            style={styles.sectionTitle}
          >
            🏪 Informations boutique
          </Text>


          {/* =================================================
              LOGO
              ================================================= */}

          <TouchableOpacity

            style={styles.imageBox}

            onPress={pickImage}

            disabled={
              saving ||
              uploadingImage
            }

            activeOpacity={0.8}

          >

            {displayedImage ? (

              <Image

                source={{
                  uri:
                    displayedImage,
                }}

                style={styles.logo}

              />

            ) : (

              <View
                style={styles.emptyLogo}
              >

                <Camera
                  size={40}
                  color="#22C55E"
                />

              </View>

            )}


            {/* CAMERA */}

            <View
              style={styles.cameraButton}
            >

              <Camera
                size={18}
                color="#FFFFFF"
              />

            </View>


            <Text
              style={styles.changeText}
            >

              {uploadingImage
                ? "Compression..."
                : "Changer le logo"}

            </Text>

          </TouchableOpacity>


          {/* =================================================
              NOM
              ================================================= */}

          <TextInput

            style={styles.input}

            placeholder="Nom de la boutique"

            placeholderTextColor="#94A3B8"

            value={nomBoutique}

            onChangeText={
              setNomBoutique
            }

            editable={
              !saving &&
              !uploadingImage
            }

            returnKeyType="next"

          />


          {/* =================================================
              DESCRIPTION
              ================================================= */}

          <TextInput

            style={[
              styles.input,
              styles.textArea,
            ]}

            placeholder="Description de la boutique"

            placeholderTextColor="#94A3B8"

            multiline

            value={description}

            onChangeText={
              setDescription
            }

            editable={
              !saving &&
              !uploadingImage
            }

            textAlignVertical="top"

          />

        </View>


        {/* =================================================
            ADRESSE
            ================================================= */}

        <View
          style={styles.card}
        >

          <Text
            style={styles.sectionTitle}
          >
            📍 Adresse de la boutique
          </Text>


          <TextInput
            style={styles.input}
            placeholder="Ville"
            placeholderTextColor="#94A3B8"
            value={ville}
            onChangeText={setVille}
            editable={
              !saving &&
              !uploadingImage
            }
            returnKeyType="next"
            autoCorrect={false}
          />


          <TextInput
            style={styles.input}
            placeholder="Commune"
            placeholderTextColor="#94A3B8"
            value={commune}
            onChangeText={setCommune}
            editable={
              !saving &&
              !uploadingImage
            }
            returnKeyType="next"
            autoCorrect={false}
          />


          <TextInput
            style={styles.input}
            placeholder="Quartier"
            placeholderTextColor="#94A3B8"
            value={quartier}
            onChangeText={setQuartier}
            editable={
              !saving &&
              !uploadingImage
            }
            returnKeyType="next"
            autoCorrect={false}
          />


          <TextInput
            style={styles.input}
            placeholder="Avenue"
            placeholderTextColor="#94A3B8"
            value={avenue}
            onChangeText={setAvenue}
            editable={
              !saving &&
              !uploadingImage
            }
            returnKeyType="next"
            autoCorrect={false}
          />


          <TextInput
            style={styles.input}
            placeholder="Meuble / Immeuble"
            placeholderTextColor="#94A3B8"
            value={meuble}
            onChangeText={setMeuble}
            editable={
              !saving &&
              !uploadingImage
            }
            returnKeyType="next"
            autoCorrect={false}
          />


          <TextInput
            style={styles.input}
            placeholder="Numéro du magasin"
            placeholderTextColor="#94A3B8"
            value={numeroMagasin}
            onChangeText={
              setNumeroMagasin
            }
            editable={
              !saving &&
              !uploadingImage
            }
            returnKeyType="next"
            autoCorrect={false}
          />

        </View>


        {/* =================================================
            CONTACT
            ================================================= */}

        <View
          style={styles.card}
        >

          <Text
            style={styles.sectionTitle}
          >
            📞 Contact & horaires
          </Text>


          <TextInput

            style={styles.input}

            placeholder="Numéro WhatsApp"

            placeholderTextColor="#94A3B8"

            keyboardType="phone-pad"

            value={whatsapp}

            onChangeText={
              setWhatsapp
            }

            editable={
              !saving &&
              !uploadingImage
            }

            returnKeyType="next"

          />


          <TextInput

            style={[
              styles.input,
              styles.textArea,
            ]}

            placeholder="Horaires d'ouverture"

            placeholderTextColor="#94A3B8"

            multiline

            value={horaires}

            onChangeText={
              setHoraires
            }

            editable={
              !saving &&
              !uploadingImage
            }

            textAlignVertical="top"

          />

        </View>


        {/* =================================================
            ENREGISTRER
            ================================================= */}

        <TouchableOpacity

          style={[
            styles.saveButton,

            (saving ||
              uploadingImage) &&
              styles.saveButtonDisabled,

          ]}

          onPress={
            saveStore
          }

          disabled={
            saving ||
            uploadingImage
          }

          activeOpacity={0.8}

        >

          {saving ||
          uploadingImage ? (

            <ActivityIndicator
              color="#FFFFFF"
            />

          ) : (

            <>

              <Save
                size={22}
                color="#FFFFFF"
              />

              <Text
                style={styles.saveText}
              >
                Enregistrer les modifications
              </Text>

            </>

          )}

        </TouchableOpacity>

      </ScrollView>

    </KeyboardAvoidingView>

  );

}


// =======================================================
// STYLES
// =======================================================

const styles =
  StyleSheet.create({

    // ---------------------------------------------------
    // KEYBOARD CONTAINER
    // ---------------------------------------------------

    keyboardContainer: {

      flex: 1,

      backgroundColor:
        "#F8FAFC",

    },


    // ---------------------------------------------------
    // LOADING
    // ---------------------------------------------------

    loading: {

      flex: 1,

      justifyContent:
        "center",

      alignItems:
        "center",

      backgroundColor:
        "#F8FAFC",

    },


    // ---------------------------------------------------
    // CONTAINER
    // ---------------------------------------------------

    container: {

      flex: 1,

      backgroundColor:
        "#F8FAFC",

      paddingHorizontal: 20,

    },


    // ---------------------------------------------------
    // CONTENU
    // ---------------------------------------------------

    contentContainer: {

      paddingTop: 20,

      paddingBottom: 140,

    },


    // ---------------------------------------------------
    // RETOUR
    // ---------------------------------------------------

    backButton: {

      flexDirection:
        "row",

      alignItems:
        "center",

      marginBottom: 15,

    },


    backText: {

      marginLeft: 8,

      fontSize: 16,

      fontWeight:
        "600",

      color:
        "#0F172A",

    },


    // ---------------------------------------------------
    // TITRE
    // ---------------------------------------------------

    title: {

      fontSize: 26,

      fontWeight:
        "800",

      color:
        "#0F172A",

      marginBottom: 20,

    },


    // ---------------------------------------------------
    // CARTE
    // ---------------------------------------------------

    card: {

      backgroundColor:
        "#FFFFFF",

      borderRadius: 22,

      padding: 18,

      marginBottom: 18,

    },


    // ---------------------------------------------------
    // TITRE SECTION
    // ---------------------------------------------------

    sectionTitle: {

      fontSize: 18,

      fontWeight:
        "800",

      color:
        "#0F172A",

      marginBottom: 15,

    },


    // ---------------------------------------------------
    // IMAGE
    // ---------------------------------------------------

    imageBox: {

      alignItems:
        "center",

      marginBottom: 20,

      position:
        "relative",

    },


    logo: {

      width: 120,

      height: 120,

      borderRadius: 60,

      backgroundColor:
        "#DCFCE7",

    },


    emptyLogo: {

      width: 120,

      height: 120,

      borderRadius: 60,

      backgroundColor:
        "#DCFCE7",

      justifyContent:
        "center",

      alignItems:
        "center",

    },


    cameraButton: {

      position:
        "absolute",

      right:
        "35%",

      bottom: 35,

      width: 36,

      height: 36,

      borderRadius: 18,

      backgroundColor:
        "#22C55E",

      justifyContent:
        "center",

      alignItems:
        "center",

      borderWidth: 3,

      borderColor:
        "#FFFFFF",

    },


    changeText: {

      marginTop: 10,

      color:
        "#22C55E",

      fontWeight:
        "700",

    },


    // ---------------------------------------------------
    // INPUT
    // ---------------------------------------------------

    input: {

      height: 52,

      backgroundColor:
        "#F8FAFC",

      borderRadius: 15,

      paddingHorizontal: 15,

      marginBottom: 12,

      fontSize: 15,

      color:
        "#0F172A",

      borderWidth: 1,

      borderColor:
        "#E2E8F0",

    },


    textArea: {

      height: 100,

      paddingTop: 15,

      textAlignVertical:
        "top",

    },


    // ---------------------------------------------------
    // BOUTON ENREGISTRER
    // ---------------------------------------------------

    saveButton: {

      height: 58,

      backgroundColor:
        "#22C55E",

      borderRadius: 18,

      justifyContent:
        "center",

      alignItems:
        "center",

      flexDirection:
        "row",

      marginBottom: 30,

    },


    saveButtonDisabled: {

      opacity: 0.7,

    },


    saveText: {

      color:
        "#FFFFFF",

      fontSize: 16,

      fontWeight:
        "800",

      marginLeft: 10,

    },

  });

