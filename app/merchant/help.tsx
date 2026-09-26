import React, {
  useMemo,
  useState,
} from "react";

import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Linking,
  Alert,
} from "react-native";

import {
  router,
} from "expo-router";

import {
  ArrowLeft,
  Search,
  ChevronDown,
  ChevronUp,
  Store,
  Package,
  CreditCard,
  User,
  Smartphone,
  MessageCircle,
  Mail,
  ShieldCheck,
  FileText,
  HelpCircle,
  CircleCheck,
} from "lucide-react-native";

import {
  Colors,
} from "../../constants/colors";

import {
  Spacing,
} from "../../constants/spacing";


// =======================================================
// COORDONNÉES DU SUPPORT MARKETSEV
// =======================================================

const SUPPORT_WHATSAPP_GROUP =
  "https://chat.whatsapp.com/GAfyDJnXzVaH3mson6xAys?s=cl&p=a&ilr=1";

const SUPPORT_EMAIL =
  "marketrdc7@gmail.com";


// =======================================================
// TYPE FAQ
// =======================================================

interface FAQ {
  id: string;
  question: string;
  answer: string;
  icon: React.ReactNode;
}


// =======================================================
// ÉCRAN CENTRE D'AIDE
// =======================================================

export default function Help() {

  const [search, setSearch] =
    useState("");

  const [openFAQ, setOpenFAQ] =
    useState<string | null>(null);


  // =====================================================
  // QUESTIONS FRÉQUENTES
  // =====================================================

  const faqs: FAQ[] = [

    {
      id: "store",

      question:
        "Comment créer ma boutique ?",

      answer:
        "Pour créer votre boutique, connectez-vous à votre compte puis ouvrez votre profil. Appuyez sur « Créer ma boutique » et remplissez les informations demandées. Une fois la boutique créée, vous pourrez commencer à ajouter vos produits.",

      icon: (
        <Store
          size={21}
          color={Colors.primary}
        />
      ),
    },

    {
      id: "product",

      question:
        "Comment ajouter un produit ?",

      answer:
        "Depuis votre espace commerçant, ouvrez « Ajouter un produit ». Ajoutez les photos, le nom, la catégorie, le prix et les autres informations du produit, puis validez. Votre produit pourra ensuite apparaître sur MarketSev.",

      icon: (
        <Package
          size={21}
          color={Colors.primary}
        />
      ),
    },

    {
      id: "subscription",

      question:
        "Comment fonctionne l'abonnement ?",

      answer:
        "L'abonnement permet aux commerçants de maintenir leur boutique active sur MarketSev. Vous pouvez consulter les informations de votre abonnement depuis la section « Abonnement » de votre espace commerçant.",

      icon: (
        <CreditCard
          size={21}
          color={Colors.primary}
        />
      ),
    },

    {
      id: "account",

      question:
        "Je n'arrive pas à accéder à mon compte",

      answer:
        "Vérifiez que vous utilisez l'adresse email et le mot de passe associés à votre compte. Si le problème continue, contactez le support MarketSev afin que nous puissions vous aider.",

      icon: (
        <User
          size={21}
          color={Colors.primary}
        />
      ),
    },

    {
      id: "photos",

      question:
        "Pourquoi la photo de mon produit ne s'affiche pas ?",

      answer:
        "Vérifiez votre connexion Internet et assurez-vous que la photo a bien été sélectionnée avant d'enregistrer le produit. Si le problème persiste, essayez à nouveau après avoir redémarré l'application.",

      icon: (
        <Smartphone
          size={21}
          color={Colors.primary}
        />
      ),
    },

    {
      id: "technical",

      question:
        "J'ai un problème technique",

      answer:
        "Commencez par fermer puis rouvrir l'application. Vérifiez également votre connexion Internet. Si le problème continue, contactez le support MarketSev en indiquant clairement ce qui ne fonctionne pas.",

      icon: (
        <HelpCircle
          size={21}
          color={Colors.primary}
        />
      ),
    },

  ];


  // =====================================================
  // RECHERCHE FAQ
  // =====================================================

  const filteredFAQs =
    useMemo(() => {

      const text =
        search
          .trim()
          .toLowerCase();


      if (!text) {
        return faqs;
      }


      return faqs.filter(
        (item) => {

          return (
            item.question
              .toLowerCase()
              .includes(text) ||

            item.answer
              .toLowerCase()
              .includes(text)
          );

        }
      );

    }, [search]);


  // =====================================================
  // OUVRIR / FERMER FAQ
  // =====================================================

  function toggleFAQ(
    id: string
  ) {

    if (
      openFAQ === id
    ) {

      setOpenFAQ(null);

    } else {

      setOpenFAQ(id);

    }

  }


  // =====================================================
  // CONTACTER LE GROUPE WHATSAPP
  // =====================================================

  async function contactWhatsApp() {

    try {

      const supported =
        await Linking.canOpenURL(
          SUPPORT_WHATSAPP_GROUP
        );


      if (!supported) {

        Alert.alert(
          "WhatsApp",
          "Impossible d'ouvrir le groupe WhatsApp sur cet appareil."
        );

        return;
      }


      await Linking.openURL(
        SUPPORT_WHATSAPP_GROUP
      );

    } catch (error) {

      console.log(
        "Erreur ouverture groupe WhatsApp :",
        error
      );

      Alert.alert(
        "Erreur",
        "Impossible d'ouvrir le groupe WhatsApp."
      );

    }

  }


  // =====================================================
  // ENVOYER UN EMAIL
  // =====================================================

  async function contactEmail() {

    try {

      const subject =
        "Demande d'aide - MarketSev";


      const body =
        "Bonjour MarketSev,%0D%0A%0D%0AJ'ai besoin d'aide concernant l'application MarketSev.%0D%0A%0D%0AProblème rencontré :%0D%0A%0D%0AMerci.";


      const emailUrl =
        `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
          subject
        )}&body=${body}`;


      const supported =
        await Linking.canOpenURL(
          emailUrl
        );


      if (!supported) {

        Alert.alert(
          "Email",
          "Aucune application email n'est disponible sur cet appareil."
        );

        return;
      }


      await Linking.openURL(
        emailUrl
      );

    } catch (error) {

      console.log(
        "Erreur ouverture email :",
        error
      );

      Alert.alert(
        "Erreur",
        "Impossible d'ouvrir l'application email."
      );

    }

  }


  // =====================================================
  // CONDITIONS
  // =====================================================

  function openTerms() {

    console.log(
      "Ouverture des conditions"
    );

  }


  // =====================================================
  // CONFIDENTIALITÉ
  // =====================================================

  function openPrivacy() {

    console.log(
      "Ouverture de la confidentialité"
    );

  }


  // =====================================================
  // INTERFACE
  // =====================================================

  return (

    <View
      style={
        styles.screen
      }
    >

      {/* =================================================
          HEADER
          ================================================= */}

      <View
        style={
          styles.header
        }
      >

        <TouchableOpacity
          style={
            styles.backButton
          }
          onPress={() =>
            router.back()
          }
          activeOpacity={0.8}
        >

          <ArrowLeft
            size={23}
            color="#0F172A"
          />

        </TouchableOpacity>


        <View
          style={
            styles.headerTextContainer
          }
        >

          <Text
            style={
              styles.headerTitle
            }
          >
            Centre d'aide
          </Text>

          <Text
            style={
              styles.headerSubtitle
            }
          >
            MarketSev
          </Text>

        </View>


        <View
          style={
            styles.headerIcon
          }
        >

          <HelpCircle
            size={24}
            color={
              Colors.primary
            }
          />

        </View>

      </View>


      <ScrollView

        showsVerticalScrollIndicator={
          false
        }

        contentContainerStyle={
          styles.content
        }

      >

        {/* =================================================
            HERO
            ================================================= */}

        <View
          style={
            styles.hero
          }
        >

          <View
            style={
              styles.heroIcon
            }
          >

            <HelpCircle
              size={32}
              color="#FFFFFF"
            />

          </View>


          <Text
            style={
              styles.heroTitle
            }
          >
            Comment pouvons-nous vous aider ?
          </Text>


          <Text
            style={
              styles.heroText
            }
          >
            Retrouvez rapidement les réponses aux
            questions les plus fréquentes concernant
            votre boutique MarketSev.
          </Text>

        </View>


        {/* =================================================
            RECHERCHE
            ================================================= */}

        <View
          style={
            styles.searchContainer
          }
        >

          <Search
            size={21}
            color="#64748B"
          />

          <TextInput

            value={
              search
            }

            onChangeText={
              setSearch
            }

            placeholder={
              "Rechercher une question..."
            }

            placeholderTextColor="#94A3B8"

            style={
              styles.searchInput
            }

            returnKeyType="search"

          />

        </View>


        {/* =================================================
            TITRE FAQ
            ================================================= */}

        <View
          style={
            styles.sectionHeader
          }
        >

          <View>

            <Text
              style={
                styles.sectionTitle
              }
            >
              Questions fréquentes
            </Text>

            <Text
              style={
                styles.sectionSubtitle
              }
            >
              Les réponses aux questions les plus courantes
            </Text>

          </View>

        </View>


        {/* =================================================
            FAQ
            ================================================= */}

        <View
          style={
            styles.faqContainer
          }
        >

          {filteredFAQs.length === 0 ? (

            <View
              style={
                styles.emptyContainer
              }
            >

              <Search
                size={36}
                color="#94A3B8"
              />

              <Text
                style={
                  styles.emptyTitle
                }
              >
                Aucune question trouvée
              </Text>

              <Text
                style={
                  styles.emptyText
                }
              >
                Essayez avec d'autres mots-clés.
              </Text>

            </View>

          ) : (

            filteredFAQs.map(
              (item) => {

                const isOpen =
                  openFAQ === item.id;


                return (

                  <TouchableOpacity

                    key={
                      item.id
                    }

                    style={[
                      styles.faqItem,
                      isOpen &&
                        styles.faqItemOpen,
                    ]}

                    onPress={() =>
                      toggleFAQ(
                        item.id
                      )
                    }

                    activeOpacity={
                      0.8
                    }

                  >

                    <View
                      style={
                        styles.faqTop
                      }
                    >

                      <View
                        style={
                          styles.faqIcon
                        }
                      >

                        {item.icon}

                      </View>


                      <Text
                        style={
                          styles.faqQuestion
                        }
                      >
                        {
                          item.question
                        }
                      </Text>


                      <View
                        style={
                          styles.arrowContainer
                        }
                      >

                        {isOpen ? (

                          <ChevronUp
                            size={20}
                            color="#64748B"
                          />

                        ) : (

                          <ChevronDown
                            size={20}
                            color="#64748B"
                          />

                        )}

                      </View>

                    </View>


                    {isOpen && (

                      <View
                        style={
                          styles.answerContainer
                        }
                      >

                        <View
                          style={
                            styles.answerLine
                          }
                        />

                        <Text
                          style={
                            styles.answerText
                          }
                        >
                          {
                            item.answer
                          }
                        </Text>

                      </View>

                    )}

                  </TouchableOpacity>

                );

              }
            )

          )}

        </View>


        {/* =================================================
            BESOIN D'AIDE
            ================================================= */}

        <View
          style={
            styles.supportCard
          }
        >

          <View
            style={
              styles.supportIcon
            }
          >

            <CircleCheck
              size={27}
              color={
                Colors.primary
              }
            />

          </View>


          <Text
            style={
              styles.supportTitle
            }
          >
            Vous avez encore besoin d'aide ?
          </Text>


          <Text
            style={
              styles.supportText
            }
          >
            Notre équipe MarketSev est disponible
            pour vous accompagner et répondre à
            vos questions.
          </Text>


          {/* WHATSAPP */}

          <TouchableOpacity

            style={[
              styles.contactButton,
              styles.whatsappButton,
            ]}

            onPress={
              contactWhatsApp
            }

            activeOpacity={
              0.8
            }

          >

            <MessageCircle
              size={21}
              color="#FFFFFF"
            />

            <Text
              style={
                styles.contactButtonText
              }
            >
              Rejoindre le groupe WhatsApp
            </Text>

          </TouchableOpacity>


          {/* EMAIL */}

          <TouchableOpacity

            style={[
              styles.contactButton,
              styles.emailButton,
            ]}

            onPress={
              contactEmail
            }

            activeOpacity={
              0.8
            }

          >

            <Mail
              size={21}
              color={
                Colors.primary
              }
            />

            <Text
              style={
                styles.emailButtonText
              }
            >
              Envoyer un email
            </Text>

          </TouchableOpacity>

        </View>


        {/* =================================================
            INFORMATIONS
            ================================================= */}

        <View
          style={
            styles.infoCard
          }
        >

          <View
            style={
              styles.infoHeader
            }
          >

            <ShieldCheck
              size={22}
              color={
                Colors.primary
              }
            />

            <Text
              style={
                styles.infoTitle
              }
            >
              Informations utiles
            </Text>

          </View>


          <TouchableOpacity
            style={
              styles.infoRow
            }
            onPress={
              openTerms
            }
            activeOpacity={
              0.7
            }
          >

            <FileText
              size={20}
              color="#64748B"
            />

            <Text
              style={
                styles.infoText
              }
            >
              Conditions d'utilisation
            </Text>

          </TouchableOpacity>


          <TouchableOpacity
            style={
              styles.infoRow
            }
            onPress={
              openPrivacy
            }
            activeOpacity={
              0.7
            }
          >

            <ShieldCheck
              size={20}
              color="#64748B"
            />

            <Text
              style={
                styles.infoText
              }
            >
              Politique de confidentialité
            </Text>

          </TouchableOpacity>

        </View>


        {/* =================================================
            FOOTER
            ================================================= */}

        <View
          style={
            styles.footer
          }
        >

          <Text
            style={
              styles.footerTitle
            }
          >
            MarketSev
          </Text>

          <Text
            style={
              styles.footerText
            }
          >
            Votre marché en ligne en RDC 🇨🇩
          </Text>

          <Text
            style={
              styles.version
            }
          >
            Version 1.0.0
          </Text>

        </View>


      </ScrollView>

    </View>

  );

}


// =======================================================
// STYLES
// =======================================================

const styles =
  StyleSheet.create({

    screen: {
      flex: 1,
      backgroundColor:
        "#F8FAFC",
    },

    header: {
      height: 76,
      backgroundColor:
        "#FFFFFF",
      flexDirection:
        "row",
      alignItems:
        "center",
      paddingHorizontal:
        16,
      borderBottomWidth:
        1,
      borderBottomColor:
        "#E2E8F0",
    },

    backButton: {
      width: 44,
      height: 44,
      borderRadius: 14,
      backgroundColor:
        "#F1F5F9",
      justifyContent:
        "center",
      alignItems:
        "center",
    },

    headerTextContainer: {
      flex: 1,
      marginLeft: 13,
    },

    headerTitle: {
      fontSize: 19,
      fontWeight:
        "800",
      color:
        "#0F172A",
    },

    headerSubtitle: {
      fontSize: 12,
      color:
        "#64748B",
      marginTop: 2,
    },

    headerIcon: {
      width: 44,
      height: 44,
      borderRadius: 14,
      backgroundColor:
        "#F0FDF4",
      justifyContent:
        "center",
      alignItems:
        "center",
    },

    content: {
      padding:
        Spacing.screen,
      paddingBottom: 45,
    },

    hero: {
      backgroundColor:
        Colors.primary,
      borderRadius: 22,
      padding: 22,
      marginBottom: 18,
      overflow:
        "hidden",
    },

    heroIcon: {
      width: 58,
      height: 58,
      borderRadius: 18,
      backgroundColor:
        "rgba(255,255,255,0.18)",
      justifyContent:
        "center",
      alignItems:
        "center",
      marginBottom: 16,
    },

    heroTitle: {
      fontSize: 23,
      fontWeight:
        "800",
      color:
        "#FFFFFF",
      marginBottom: 9,
    },

    heroText: {
      fontSize: 14,
      lineHeight: 21,
      color:
        "rgba(255,255,255,0.9)",
    },

    searchContainer: {
      height: 54,
      backgroundColor:
        "#FFFFFF",
      borderRadius: 16,
      flexDirection:
        "row",
      alignItems:
        "center",
      paddingHorizontal: 16,
      marginBottom: 26,
      borderWidth: 1,
      borderColor:
        "#E2E8F0",
    },

    searchInput: {
      flex: 1,
      fontSize: 15,
      color:
        "#0F172A",
      marginLeft: 10,
    },

    sectionHeader: {
      marginBottom: 13,
    },

    sectionTitle: {
      fontSize: 19,
      fontWeight:
        "800",
      color:
        "#0F172A",
    },

    sectionSubtitle: {
      fontSize: 13,
      color:
        "#64748B",
      marginTop: 4,
    },

    faqContainer: {
      gap: 10,
    },

    faqItem: {
      backgroundColor:
        "#FFFFFF",
      borderRadius: 17,
      padding: 15,
      borderWidth: 1,
      borderColor:
        "#E2E8F0",
    },

    faqItemOpen: {
      borderColor:
        "#BBF7D0",
    },

    faqTop: {
      flexDirection:
        "row",
      alignItems:
        "center",
    },

    faqIcon: {
      width: 43,
      height: 43,
      borderRadius: 13,
      backgroundColor:
        "#F0FDF4",
      justifyContent:
        "center",
      alignItems:
        "center",
      marginRight: 11,
    },

    faqQuestion: {
      flex: 1,
      fontSize: 15,
      fontWeight:
        "700",
      color:
        "#1E293B",
      lineHeight: 21,
    },

    arrowContainer: {
      marginLeft: 8,
    },

    answerContainer: {
      flexDirection:
        "row",
      marginTop: 13,
    },

    answerLine: {
      width: 3,
      borderRadius: 3,
      backgroundColor:
        Colors.primary,
      marginRight: 12,
    },

    answerText: {
      flex: 1,
      fontSize: 14,
      lineHeight: 21,
      color:
        "#64748B",
    },

    emptyContainer: {
      backgroundColor:
        "#FFFFFF",
      borderRadius: 17,
      padding: 30,
      justifyContent:
        "center",
      alignItems:
        "center",
      borderWidth: 1,
      borderColor:
        "#E2E8F0",
    },

    emptyTitle: {
      fontSize: 16,
      fontWeight:
        "700",
      color:
        "#1E293B",
      marginTop: 12,
    },

    emptyText: {
      fontSize: 13,
      color:
        "#64748B",
      marginTop: 5,
    },

    supportCard: {
      backgroundColor:
        "#FFFFFF",
      borderRadius: 20,
      padding: 20,
      marginTop: 25,
      borderWidth: 1,
      borderColor:
        "#E2E8F0",
    },

    supportIcon: {
      width: 50,
      height: 50,
      borderRadius: 16,
      backgroundColor:
        "#F0FDF4",
      justifyContent:
        "center",
      alignItems:
        "center",
      marginBottom: 13,
    },

    supportTitle: {
      fontSize: 18,
      fontWeight:
        "800",
      color:
        "#0F172A",
      marginBottom: 7,
    },

    supportText: {
      fontSize: 13,
      lineHeight: 20,
      color:
        "#64748B",
      marginBottom: 17,
    },

    contactButton: {
      minHeight: 52,
      borderRadius: 15,
      flexDirection:
        "row",
      justifyContent:
        "center",
      alignItems:
        "center",
      marginTop: 9,
      paddingHorizontal: 12,
    },

    whatsappButton: {
      backgroundColor:
        "#22C55E",
    },

    emailButton: {
      backgroundColor:
        "#F0FDF4",
      borderWidth: 1,
      borderColor:
        "#BBF7D0",
    },

    contactButtonText: {
      color:
        "#FFFFFF",
      fontSize: 15,
      fontWeight:
        "700",
      marginLeft: 9,
      textAlign:
        "center",
    },

    emailButtonText: {
      color:
        Colors.primary,
      fontSize: 15,
      fontWeight:
        "700",
      marginLeft: 9,
      textAlign:
        "center",
    },

    infoCard: {
      backgroundColor:
        "#FFFFFF",
      borderRadius: 20,
      padding: 18,
      marginTop: 15,
      borderWidth: 1,
      borderColor:
        "#E2E8F0",
    },

    infoHeader: {
      flexDirection:
        "row",
      alignItems:
        "center",
      marginBottom: 7,
    },

    infoTitle: {
      fontSize: 16,
      fontWeight:
        "800",
      color:
        "#0F172A",
      marginLeft: 9,
    },

    infoRow: {
      flexDirection:
        "row",
      alignItems:
        "center",
      paddingVertical: 13,
      borderTopWidth: 1,
      borderTopColor:
        "#F1F5F9",
    },

    infoText: {
      fontSize: 14,
      color:
        "#475569",
      marginLeft: 11,
    },

    footer: {
      alignItems:
        "center",
      paddingTop: 30,
      paddingBottom: 10,
    },

    footerTitle: {
      fontSize: 17,
      fontWeight:
        "800",
      color:
        "#0F172A",
    },

    footerText: {
      fontSize: 13,
      color:
        "#64748B",
      marginTop: 4,
    },

    version: {
      fontSize: 11,
      color:
        "#94A3B8",
      marginTop: 8,
    },

  });