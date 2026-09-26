import React, {
  useState,
  useEffect,
} from "react";

import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Image,
  ScrollView,
  Alert,
  ActivityIndicator,
} from "react-native";

import * as ImagePicker from "expo-image-picker";

import {
  Image as ImageIcon,
  Package,
  DollarSign,
  FileText,
} from "lucide-react-native";

import {
  useRouter,
} from "expo-router";

import {
  supabase,
} from "../../services/supabase";

import {
  checkStoreSubscription,
} from "../../lib/subscription";


export default function AddProduct() {

  const router = useRouter();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [priceCDF, setPriceCDF] = useState("");
  const [category, setCategory] = useState("");

  const [imageUri, setImageUri] =
    useState<string | null>(null);

  const [currency, setCurrency] =
    useState("USD");

  const [available, setAvailable] =
    useState(true);

  const [categories, setCategories] =
    useState<any[]>([]);

  const [showCategories, setShowCategories] =
    useState(false);

  const [otherCategory, setOtherCategory] =
    useState(false);

  const [customCategory, setCustomCategory] =
    useState("");

  const [saving, setSaving] =
    useState(false);

  const [compressing, setCompressing] =
    useState(false);


  /*
  ==========================================================
  CHARGER LES CATÉGORIES
  ==========================================================
  */

  useEffect(() => {

    loadCategories();

  }, []);


  /*
  ==========================================================
  RÉCUPÉRER UNE IMAGE APRÈS RECRÉATION ANDROID
  ==========================================================
  */

  useEffect(() => {

    let mounted = true;

    async function recoverPendingImage() {

      try {

        const pendingResult =
          await ImagePicker.getPendingResultAsync();


        if (!mounted || !pendingResult) {
          return;
        }


        console.log(
          "Résultat ImagePicker récupéré après recréation Android :",
          pendingResult
        );


        if (
          "assets" in pendingResult &&
          !pendingResult.canceled &&
          pendingResult.assets &&
          pendingResult.assets.length > 0
        ) {

          const uri =
            pendingResult.assets[0].uri;


          if (uri) {

            setImageUri(uri);

          }

        } else if (
          "code" in pendingResult
        ) {

          console.log(
            "Erreur ImagePicker récupérée :",
            pendingResult
          );

        }

      } catch (error) {

        console.log(
          "Erreur récupération résultat ImagePicker :",
          error
        );

      } finally {

        if (mounted) {

          setCompressing(false);

        }

      }
    }


    recoverPendingImage();


    return () => {

      mounted = false;

    };

  }, []);


  /*
  ==========================================================
  VÉRIFIER L'ABONNEMENT
  ==========================================================
  */

  async function verifySubscription() {

    try {

      const {
        data: {
          session,
        },
      } = await supabase.auth.getSession();


      console.log(
        "Utilisateur connecté :",
        session?.user.id
      );


      if (!session) {

        Alert.alert(
          "Erreur",
          "Vous devez être connecté"
        );

        return false;
      }


      const {
        data: store,
        error,
      } = await supabase
        .from("stores")
        .select("id")
        .eq(
          "user_id",
          session.user.id
        )
        .maybeSingle();


      console.log(
        "Boutique trouvée :",
        store
      );


      if (error) {

        console.log(
          "Erreur recherche boutique :",
          error.message
        );

      }


      if (!store) {

        Alert.alert(
          "Erreur",
          "Boutique introuvable"
        );

        return false;
      }


      const active =
        await checkStoreSubscription(
          store.id
        );


      if (!active) {

        Alert.alert(
          "Abonnement expiré",
          "Votre abonnement n'est plus actif. Veuillez renouveler pour ajouter des produits."
        );

        return false;
      }


      return true;

    } catch (error) {

      console.log(
        "Erreur vérification abonnement :",
        error
      );

      Alert.alert(
        "Erreur",
        "Impossible de vérifier votre abonnement."
      );

      return false;
    }
  }


  /*
  ==========================================================
  CHARGER LES CATÉGORIES
  ==========================================================
  */

  async function loadCategories() {

    try {

      const {
        data,
        error,
      } = await supabase
        .from("categories")
        .select("name")
        .order("name");


      if (error) {

        console.log(
          "Erreur catégories :",
          error.message
        );

        return;
      }


      setCategories(
        data || []
      );

    } catch (error) {

      console.log(
        "Erreur chargement catégories :",
        error
      );
    }
  }


  /*
  ==========================================================
  TRAITER LE RÉSULTAT IMAGE
  ==========================================================
  */

  function handleImageResult(
    result:
      | ImagePicker.ImagePickerResult
      | ImagePicker.ImagePickerErrorResult
      | null
  ) {

    if (!result) {
      return;
    }


    if (
      "code" in result
    ) {

      console.log(
        "Erreur ImagePicker :",
        result
      );

      Alert.alert(
        "Erreur",
        "Impossible de récupérer l'image sélectionnée."
      );

      return;
    }


    if (
      result.canceled ||
      !result.assets ||
      result.assets.length === 0
    ) {

      return;
    }


    const asset =
      result.assets[0];


    if (!asset?.uri) {

      Alert.alert(
        "Erreur",
        "L'image sélectionnée est invalide."
      );

      return;
    }


    console.log(
      "Image sélectionnée :",
      asset.uri
    );


    console.log(
      "Dimensions :",
      asset.width,
      "x",
      asset.height
    );


    setImageUri(
      asset.uri
    );

  }


  /*
  ==========================================================
  CHOISIR UNE IMAGE
  ==========================================================
  */

  async function pickImage() {

    if (
      saving ||
      compressing
    ) {

      return;
    }


    try {

      setCompressing(true);


      /*
      --------------------------------------------------------
      PERMISSION
      --------------------------------------------------------
      */

      const permission =
        await ImagePicker
          .requestMediaLibraryPermissionsAsync();


      if (!permission.granted) {

        setCompressing(false);

        Alert.alert(
          "Permission refusée",
          "Autorisez l'accès aux images pour ajouter une photo du produit."
        );

        return;
      }


      /*
      --------------------------------------------------------
      GALERIE
      --------------------------------------------------------
      */

      const result =
        await ImagePicker
          .launchImageLibraryAsync({

            mediaTypes: [
              "images",
            ],

            allowsEditing:
              false,

            allowsMultipleSelection:
              false,

            quality:
              0.5,

            exif:
              false,

          });


      /*
      --------------------------------------------------------
      RÉSULTAT
      --------------------------------------------------------
      */

      handleImageResult(
        result
      );


    } catch (error) {

      console.log(
        "Erreur sélection image :",
        error
      );

      Alert.alert(
        "Erreur",
        "Impossible de sélectionner cette image."
      );

    } finally {

      setCompressing(false);

    }
  }


  /*
  ==========================================================
  ENVOYER L'IMAGE À SUPABASE
  ==========================================================
  */

  async function uploadImage(
    uri: string
  ) {

    try {

      console.log(
        "Début upload image..."
      );


      const response =
        await fetch(uri);


      const arrayBuffer =
        await response.arrayBuffer();


      console.log(
        "Taille image avant upload :",
        arrayBuffer.byteLength,
        "bytes"
      );


      const fileName =
        `product-${Date.now()}.jpg`;


      const {
        error,
      } = await supabase.storage
        .from("products")
        .upload(

          fileName,

          arrayBuffer,

          {
            contentType:
              "image/jpeg",

            upsert:
              false,

            cacheControl:
              "31536000",

          }

        );


      if (error) {

        console.log(
          "Erreur upload image :",
          error.message
        );

        return null;
      }


      const {
        data,
      } = supabase.storage
        .from("products")
        .getPublicUrl(
          fileName
        );


      console.log(
        "Image uploadée :",
        data.publicUrl
      );


      return data.publicUrl;


    } catch (error) {

      console.log(
        "Erreur image :",
        error
      );

      return null;
    }
  }


  /*
  ==========================================================
  ENREGISTRER LE PRODUIT
  ==========================================================
  */

  async function saveProduct() {

    if (saving) {
      return;
    }


    /*
    ========================================================
    VÉRIFICATION ABONNEMENT
    ========================================================
    */

    const canAdd =
      await verifySubscription();


    if (!canAdd) {
      return;
    }


    /*
    ========================================================
    VALIDATION
    ========================================================
    */

    if (!imageUri) {

      Alert.alert(
        "Image obligatoire",
        "Veuillez ajouter une photo du produit avant de le publier."
      );

      return;
    }


    if (!name.trim()) {

      Alert.alert(
        "Nom du produit obligatoire",
        "Veuillez saisir le nom du produit."
      );

      return;
    }


    if (!price.trim()) {

      Alert.alert(
        "Prix USD obligatoire",
        "Veuillez saisir le prix du produit en USD."
      );

      return;
    }


    if (!priceCDF.trim()) {

      Alert.alert(
        "Prix FC obligatoire",
        "Veuillez saisir le prix du produit en FC (CDF)."
      );

      return;
    }


    if (!category) {

      Alert.alert(
        "Catégorie obligatoire",
        "Veuillez choisir une catégorie."
      );

      return;
    }


    try {

      setSaving(true);


      /*
      ======================================================
      UTILISATEUR
      ======================================================
      */

      const {
        data: {
          user,
        },
      } = await supabase.auth.getUser();


      if (!user) {

        Alert.alert(
          "Erreur",
          "Vous devez être connecté."
        );

        return;
      }


      /*
      ======================================================
      BOUTIQUE
      ======================================================
      */

      const {
        data: store,
        error: storeError,
      } = await supabase
        .from("stores")
        .select("*")
        .eq(
          "user_id",
          user.id
        )
        .maybeSingle();


      console.log(
        "BOUTIQUE TROUVÉE :",
        store
      );


      if (storeError) {

        console.log(
          "ERREUR STORE :",
          storeError.message
        );

        Alert.alert(
          "Erreur",
          "Impossible de récupérer votre boutique."
        );

        return;
      }


      if (!store) {

        Alert.alert(
          "Erreur",
          "Boutique introuvable. Veuillez créer votre boutique."
        );

        return;
      }


      /*
      ======================================================
      CATÉGORIE
      ======================================================
      */

      let finalCategory =
        category;


      if (otherCategory) {

        if (!customCategory.trim()) {

          Alert.alert(
            "Erreur",
            "Écrivez votre catégorie."
          );

          return;
        }


        finalCategory =
          customCategory.trim();
      }


      /*
      ======================================================
      IMAGE
      ======================================================
      */

      let imageUrl:
        string | null = null;


      if (imageUri) {

        imageUrl =
          await uploadImage(
            imageUri
          );


        if (!imageUrl) {

          Alert.alert(
            "Erreur",
            "Impossible d'envoyer l'image du produit."
          );

          return;
        }
      }


      /*
      ======================================================
      TEXTE DE RECHERCHE
      ======================================================
      */

      const searchText = [

        name,

        description,

        finalCategory,

        store.nom_boutique,

        store.ville,

        store.commune,

        store.quartier,

        store.avenue,

        store.numero_magasin,

        store.whatsapp,

      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();


      /*
      ======================================================
      INSERTION PRODUIT
      ======================================================
      */

      const {
        error,
      } = await supabase
        .from("products")
        .insert({

          merchant_id:
            user.id,

          store_id:
            store.id,

          nom:
            name.trim(),

          description:
            description.trim(),

          prix:
            Number(price),

          prix_cdf:
            Number(priceCDF),

          monnaie:
            currency,

          categorie:
            finalCategory,

          image1:
            imageUrl,

          disponible:
            available,

          shop_name:
            store.nom_boutique,

          city:
            store.ville,

          commune:
            store.commune,

          quartier:
            store.quartier,

          avenue:
            store.avenue,

          store_number:
            store.numero_magasin,

          merchant_phone:
            store.whatsapp,

          whatsapp:
            store.whatsapp,

          search_text:
            searchText,

          status:
            "active",

        });


      if (error) {

        console.log(
          "ERREUR INSERT PRODUCT :",
          error
        );

        Alert.alert(
          "Erreur",
          error.message
        );

        return;
      }


      /*
      ======================================================
      SUCCÈS
      ======================================================
      */

      Alert.alert(
        "Produit publié",
        "Votre produit a été publié avec succès.",
        [
          {
            text: "OK",
            onPress: () => {
              router.back();
            },
          },
        ]
      );


    } catch (error) {

      console.log(
        "ERREUR PRODUIT :",
        error
      );

      Alert.alert(
        "Erreur",
        "Une erreur est survenue."
      );

    } finally {

      setSaving(false);

    }
  }


  /*
  ==========================================================
  INTERFACE
  ==========================================================
  */

  return (

    <ScrollView

      showsVerticalScrollIndicator={
        false
      }

      contentContainerStyle={
        styles.container
      }

    >

      <Text
        style={
          styles.title
        }
      >
        Ajouter un produit
      </Text>


      <Text
        style={
          styles.subtitle
        }
      >
        Publiez votre produit sur MarketSev
      </Text>


      {/* ==================================================
          IMAGE
      ================================================== */}

      <TouchableOpacity

        style={
          styles.imageBox
        }

        onPress={
          pickImage
        }

        disabled={
          compressing ||
          saving
        }

      >

        {imageUri ? (

          <Image

            source={{
              uri:
                imageUri,
            }}

            style={
              styles.productImage
            }

            resizeMode="cover"

          />

        ) : (

          <>

            {compressing ? (

              <ActivityIndicator
                size="large"
                color="#22C55E"
              />

            ) : (

              <ImageIcon
                size={40}
                color="#22C55E"
                strokeWidth={2}
              />

            )}


            <Text
              style={
                styles.imageText
              }
            >
              {compressing
                ? "Préparation de l'image..."
                : "Ajouter une photo du produit *"
              }
            </Text>

          </>

        )}

      </TouchableOpacity>


      {imageUri && !compressing && (

        <TouchableOpacity
          onPress={pickImage}
          disabled={saving}
          style={styles.changeImageButton}
        >

          <ImageIcon
            size={18}
            color="#22C55E"
          />

          <Text
            style={
              styles.changeImageText
            }
          >
            Changer l'image
          </Text>

        </TouchableOpacity>

      )}


      {/* ==================================================
          NOM
      ================================================== */}

      <View
        style={
          styles.inputBox
        }
      >

        <Package
          size={20}
          color="#22C55E"
        />

        <TextInput

          placeholder="Nom du produit *"

          placeholderTextColor="#94A3B8"

          value={
            name
          }

          onChangeText={
            setName
          }

          style={
            styles.input
          }

        />

      </View>


      {/* ==================================================
          DESCRIPTION
      ================================================== */}

      <View
        style={
          styles.inputBox
        }
      >

        <FileText
          size={20}
          color="#22C55E"
        />

        <TextInput

          placeholder="Description du produit"

          placeholderTextColor="#94A3B8"

          value={
            description
          }

          onChangeText={
            setDescription
          }

          multiline

          style={
            styles.input
          }

        />

      </View>


      {/* ==================================================
          PRIX USD
      ================================================== */}

      <View
        style={
          styles.inputBox
        }
      >

        <DollarSign
          size={20}
          color="#22C55E"
        />

        <TextInput

          placeholder="Prix en USD *"

          placeholderTextColor="#94A3B8"

          keyboardType="numeric"

          value={
            price
          }

          onChangeText={
            setPrice
          }

          style={
            styles.input
          }

        />

      </View>


      {/* ==================================================
          PRIX CDF
      ================================================== */}

      <View
        style={
          styles.inputBox
        }
      >

        <DollarSign
          size={20}
          color="#22C55E"
        />

        <TextInput

          placeholder="Prix en FC *"

          placeholderTextColor="#94A3B8"

          keyboardType="numeric"

          value={
            priceCDF
          }

          onChangeText={
            setPriceCDF
          }

          style={
            styles.input
          }

        />

      </View>


      {/* ==================================================
          CATÉGORIE
      ================================================== */}

      <TouchableOpacity

        style={
          styles.categoryButton
        }

        onPress={() =>
          setShowCategories(
            !showCategories
          )
        }

      >

        <Text
          style={
            category
              ? styles.categorySelected
              : styles.categoryPlaceholder
          }
        >
          {category
            ? category
            : "Choisir une catégorie *"
          }
        </Text>

      </TouchableOpacity>


      {showCategories && (

        <View
          style={
            styles.categoryList
          }
        >

          {categories.map(
            (
              item,
              index
            ) => (

              <TouchableOpacity

                key={
                  index
                }

                style={
                  styles.categoryItem
                }

                onPress={() => {

                  setCategory(
                    item.name
                  );

                  setOtherCategory(
                    false
                  );

                  setShowCategories(
                    false
                  );

                }}

              >

                <Text
                  style={
                    styles.categoryItemText
                  }
                >
                  {item.name}
                </Text>

              </TouchableOpacity>

            )
          )}


          <TouchableOpacity

            style={
              styles.categoryItem
            }

            onPress={() => {

              setOtherCategory(
                true
              );

              setCategory("");

              setShowCategories(
                false
              );

            }}

          >

            <Text
              style={
                styles.otherText
              }
            >
              + Autre catégorie
            </Text>

          </TouchableOpacity>

        </View>

      )}


      {otherCategory && (

        <View
          style={
            styles.customCategoryBox
          }
        >

          <TextInput

            placeholder="Écrire votre catégorie"

            placeholderTextColor="#94A3B8"

            value={
              customCategory
            }

            onChangeText={
              setCustomCategory
            }

            style={
              styles.customCategoryInput
            }

          />

        </View>

      )}


      {/* ==================================================
          MONNAIE
      ================================================== */}

      <Text
        style={
          styles.currencyTitle
        }
      >
        Choisir la monnaie
      </Text>


      <View
        style={
          styles.currencyBox
        }
      >

        {[
          "USD",
          "CDF",
          "BOTH",
        ].map(
          (
            item
          ) => (

            <TouchableOpacity

              key={
                item
              }

              style={[

                styles.currencyButton,

                currency === item &&
                  styles.activeCurrency,

              ]}

              onPress={() =>
                setCurrency(
                  item
                )
              }

            >

              <Text
                style={[
                  styles.currencyButtonText,
                  currency === item &&
                    styles.activeCurrencyText,
                ]}
              >

                {item === "USD"
                  ? "USD $"
                  : item === "CDF"
                    ? "CDF FC"
                    : "Les deux"
                }

              </Text>

            </TouchableOpacity>

          )
        )}

      </View>


      {/* ==================================================
          BOUTON
      ================================================== */}

      <TouchableOpacity

        style={[
          styles.button,

          (saving ||
            compressing) &&
            styles.buttonDisabled,

        ]}

        onPress={
          saveProduct
        }

        disabled={
          saving ||
          compressing
        }

      >

        {saving ? (

          <>

            <ActivityIndicator
              size="small"
              color="#FFFFFF"
            />

            <Text
              style={
                styles.buttonText
              }
            >
              Publication...
            </Text>

          </>

        ) : (

          <Text
            style={
              styles.buttonText
            }
          >
            Publier le produit
          </Text>

        )}

      </TouchableOpacity>

    </ScrollView>

  );
}


/*
============================================================
STYLES
============================================================
*/

const styles =
  StyleSheet.create({

    container: {

      flexGrow: 1,

      backgroundColor:
        "#F8FAFC",

      padding: 20,

    },


    title: {

      fontSize: 26,

      fontWeight: "bold",

      color: "#22C55E",

      textAlign: "center",

      marginTop: 20,

    },


    subtitle: {

      fontSize: 14,

      color: "#64748B",

      textAlign: "center",

      marginTop: 8,

      marginBottom: 25,

    },


    imageBox: {

      width: "100%",

      height: 180,

      backgroundColor: "#FFFFFF",

      borderRadius: 18,

      borderWidth: 1,

      borderColor: "#D1FAE5",

      alignItems: "center",

      justifyContent: "center",

      marginBottom: 8,

      overflow: "hidden",

    },


    productImage: {

      width: "100%",

      height: "100%",

      borderRadius: 18,

    },


    imageText: {

      marginTop: 10,

      color: "#22C55E",

      fontWeight: "bold",

    },


    changeImageButton: {

      flexDirection: "row",

      alignItems: "center",

      justifyContent: "center",

      gap: 7,

      marginBottom: 15,

      paddingVertical: 4,

    },


    changeImageText: {

      color: "#22C55E",

      fontSize: 13,

      fontWeight: "700",

    },


    inputBox: {

      width: "100%",

      minHeight: 55,

      backgroundColor: "#FFFFFF",

      borderRadius: 15,

      flexDirection: "row",

      alignItems: "center",

      paddingHorizontal: 15,

      marginBottom: 15,

      borderWidth: 1,

      borderColor: "#E2E8F0",

    },


    input: {

      flex: 1,

      fontSize: 14,

      color: "#111827",

      paddingVertical: 12,

      marginLeft: 10,

    },


    categoryButton: {

      width: "100%",

      height: 55,

      backgroundColor: "#FFFFFF",

      borderRadius: 15,

      justifyContent: "center",

      paddingHorizontal: 15,

      marginBottom: 10,

      borderWidth: 1,

      borderColor: "#E2E8F0",

    },


    categoryPlaceholder: {

      color: "#94A3B8",

      fontSize: 14,

    },


    categorySelected: {

      color: "#111827",

      fontSize: 14,

      fontWeight: "600",

    },


    categoryList: {

      backgroundColor: "#FFFFFF",

      borderRadius: 15,

      padding: 10,

      marginBottom: 15,

      borderWidth: 1,

      borderColor: "#E2E8F0",

    },


    categoryItem: {

      paddingVertical: 13,

      paddingHorizontal: 8,

      borderBottomWidth: 1,

      borderBottomColor: "#F1F5F9",

    },


    categoryItemText: {

      color: "#1F2937",

      fontSize: 14,

    },


    otherText: {

      color: "#22C55E",

      fontWeight: "bold",

    },


    customCategoryBox: {

      backgroundColor: "#FFFFFF",

      borderRadius: 15,

      borderWidth: 1,

      borderColor: "#E2E8F0",

      marginBottom: 15,

    },


    customCategoryInput: {

      height: 55,

      paddingHorizontal: 15,

      color: "#111827",

      fontSize: 14,

    },


    currencyTitle: {

      fontSize: 16,

      fontWeight: "bold",

      color: "#111827",

      marginBottom: 10,

    },


    currencyBox: {

      flexDirection: "row",

      justifyContent: "space-between",

      marginBottom: 20,

    },


    currencyButton: {

      width: "31%",

      height: 50,

      backgroundColor: "#FFFFFF",

      borderRadius: 15,

      alignItems: "center",

      justifyContent: "center",

      borderWidth: 1,

      borderColor: "#E2E8F0",

    },


    activeCurrency: {

      backgroundColor: "#22C55E",

      borderColor: "#22C55E",

    },


    currencyButtonText: {

      color: "#1F2937",

      fontSize: 13,

      fontWeight: "600",

    },


    activeCurrencyText: {

      color: "#FFFFFF",

    },


    button: {

      height: 55,

      backgroundColor: "#22C55E",

      borderRadius: 15,

      alignItems: "center",

      justifyContent: "center",

      flexDirection: "row",

      marginBottom: 40,

    },


    buttonDisabled: {

      opacity: 0.7,

    },


    buttonText: {

      color: "#FFFFFF",

      fontSize: 16,

      fontWeight: "bold",

      marginLeft: 8,

    },

  });