import React from "react";

import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
} from "react-native";

import {
  MapPin,
  Store,
} from "lucide-react-native";

import { router } from "expo-router";


// =======================================================
// TYPE PRODUIT
// =======================================================

type Product = {
  id: string | number;

  nom: string;

  prix: number;

  prix_cdf?: number | null;

  monnaie?: string;

  image1?: string | null;

  shop_name?: string | null;

  city?: string | null;

  disponible?: boolean | null;
};


// =======================================================
// PROPS
// =======================================================

type Props = {
  product: Product;

  /**
   * horizontal = accueil
   * grid = produits similaires
   */
  variant?: "horizontal" | "grid";
};


// =======================================================
// COMPOSANT PRINCIPAL
// =======================================================

export default function ProductCard({
  product,
  variant = "horizontal",
}: Props) {


  // =====================================================
  // PROTECTION
  // =====================================================

  if (!product) {
    return null;
  }


  // =====================================================
  // OUVRIR LE PRODUIT
  // =====================================================

  function openProduct() {

    router.push({

      pathname: "/product/[id]",

      params: {
        id: String(product.id),
      },

    });

  }


  // =====================================================
  // AFFICHER LE PRIX
  // =====================================================

  function renderPrice() {

    const hasCDF =
      product.prix_cdf !== undefined &&
      product.prix_cdf !== null &&
      Number(product.prix_cdf) > 0;


    // -----------------------------------------------
    // USD + CDF
    // -----------------------------------------------

    if (hasCDF) {

      return (

        <View>

          <Text style={styles.price}>

            {product.prix} $

          </Text>


          <Text style={styles.priceCDF}>

            {product.prix_cdf} FC

          </Text>

        </View>

      );

    }


    // -----------------------------------------------
    // UNE SEULE MONNAIE
    // -----------------------------------------------

    return (

      <Text style={styles.price}>

        {product.prix}

        {product.monnaie === "CDF"
          ? " FC"
          : " $"}

      </Text>

    );

  }


  // =====================================================
  // IMAGE
  // =====================================================

  const imageSource =

    product.image1 &&
    product.image1.trim().length > 0

      ? {
          uri: product.image1,
        }

      : {
          uri:
            "https://via.placeholder.com/500x400?text=Market+RDC",
        };


  // =====================================================
  // STYLE CARTE
  // =====================================================

  const cardStyle =

    variant === "grid"

      ? styles.cardGrid

      : styles.cardHorizontal;


  // =====================================================
  // STYLE CONTENEUR IMAGE
  // =====================================================

  const imageContainerStyle =

    variant === "grid"

      ? styles.imageContainerGrid

      : styles.imageContainerHorizontal;


  // =====================================================
  // STYLE IMAGE
  // =====================================================

  const imageStyle =

    variant === "grid"

      ? styles.imageGrid

      : styles.imageHorizontal;


  // =====================================================
  // INTERFACE
  // =====================================================

  return (

    <TouchableOpacity

      activeOpacity={0.88}

      style={cardStyle}

      onPress={openProduct}

    >

      {/* =================================================
          IMAGE
          ================================================= */}

      <View style={imageContainerStyle}>

        <Image

          source={imageSource}

          style={imageStyle}

          resizeMode="cover"

        />


        {/* =================================================
            STATUT
            ================================================= */}

        <View

          style={[

            styles.status,

            {

              backgroundColor:

                product.disponible

                  ? "#DCFCE7"

                  : "#FEE2E2",

            },

          ]}

        >

          <Text

            style={[

              styles.statusText,

              {

                color:

                  product.disponible

                    ? "#16A34A"

                    : "#DC2626",

              },

            ]}

          >

            {product.disponible

              ? "Disponible"

              : "Rupture"}

          </Text>

        </View>

      </View>


      {/* =================================================
          CONTENU
          ================================================= */}

      <View style={styles.content}>


        {/* =================================================
            NOM
            ================================================= */}

        <Text

          numberOfLines={1}

          ellipsizeMode="tail"

          style={styles.name}

        >

          {product.nom}

        </Text>


        {/* =================================================
            PRIX
            ================================================= */}

        {renderPrice()}


        {/* =================================================
            BOUTIQUE
            ================================================= */}

        <View style={styles.infoRow}>

          <Store

            size={15}

            color="#22C55E"

          />


          <Text

            numberOfLines={1}

            ellipsizeMode="tail"

            style={styles.info}

          >

            {product.shop_name ||

              "Boutique"}

          </Text>

        </View>


        {/* =================================================
            VILLE
            ================================================= */}

        <View style={styles.infoRow}>

          <MapPin

            size={15}

            color="#208AEF"

          />


          <Text

            numberOfLines={1}

            ellipsizeMode="tail"

            style={styles.info}

          >

            {product.city ||

              "Ville"}

          </Text>

        </View>

      </View>

    </TouchableOpacity>

  );

}


// =======================================================
// STYLES
// =======================================================

const styles = StyleSheet.create({

  // =====================================================
  // CARTE ACCUEIL
  // =====================================================

  cardHorizontal: {

    width: 170,

    backgroundColor: "#FFFFFF",

    borderRadius: 18,

    marginRight: 14,

    marginBottom: 10,

    overflow: "hidden",

    elevation: 3,

    shadowColor: "#000",

    shadowOpacity: 0.08,

    shadowRadius: 6,

    shadowOffset: {

      width: 0,

      height: 3,

    },

  },


  // =====================================================
  // IMAGE ACCUEIL
  // =====================================================

  imageContainerHorizontal: {

    width: "100%",

    height: 130,

    backgroundColor: "#E5E7EB",

  },


  imageHorizontal: {

    width: "100%",

    height: "100%",

  },


  // =====================================================
  // CARTE PRODUITS SIMILAIRES
  // =====================================================

  cardGrid: {

    width: "48%",

    backgroundColor: "#FFFFFF",

    borderRadius: 18,

    marginBottom: 15,

    overflow: "hidden",

    elevation: 3,

    shadowColor: "#000",

    shadowOpacity: 0.08,

    shadowRadius: 6,

    shadowOffset: {

      width: 0,

      height: 3,

    },

  },


  // =====================================================
  // IMAGE PRODUITS SIMILAIRES
  // =====================================================

  imageContainerGrid: {

    width: "100%",

    height: 155,

    backgroundColor: "#E5E7EB",

  },


  imageGrid: {

    width: "100%",

    height: "100%",

  },


  // =====================================================
  // BADGE DISPONIBILITÉ
  // =====================================================

  status: {

    position: "absolute",

    top: 8,

    right: 8,

    paddingHorizontal: 8,

    paddingVertical: 4,

    borderRadius: 15,

  },


  statusText: {

    fontSize: 10,

    fontWeight: "800",

  },


  // =====================================================
  // CONTENU
  // =====================================================

  content: {

    padding: 10,

  },


  // =====================================================
  // NOM
  // =====================================================

  name: {

    fontSize: 14,

    fontWeight: "800",

    color: "#111827",

    marginBottom: 6,

  },


  // =====================================================
  // PRIX
  // =====================================================

  price: {

    fontSize: 17,

    fontWeight: "800",

    color: "#22C55E",

  },


  priceCDF: {

    fontSize: 15,

    fontWeight: "800",

    color: "#208AEF",

    marginTop: 2,

  },


  // =====================================================
  // INFORMATIONS
  // =====================================================

  infoRow: {

    flexDirection: "row",

    alignItems: "center",

    marginTop: 8,

    minWidth: 0,

  },


  info: {

    flex: 1,

    marginLeft: 5,

    fontSize: 12,

    color: "#64748B",

    fontWeight: "600",

  },

});