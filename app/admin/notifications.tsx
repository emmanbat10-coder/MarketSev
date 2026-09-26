
import React, { useEffect, useState } from "react";

import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";

import {
  Bell,
  Megaphone,
  AlertTriangle,
  Info,
  Sparkles,
  Send,
  ArrowLeft,
  CheckCircle,
} from "lucide-react-native";

import { router } from "expo-router";

import { supabase } from "../../services/supabase";

type NotificationType =
  | "announcement"
  | "warning"
  | "info"
  | "feature";

type NotificationHistory = {
  id: string;
  title: string;
  message: string;
  type: string;
  created_at: string;
};

export default function AdminNotifications() {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");

  const [type, setType] =
    useState<NotificationType>("announcement");

  const [sending, setSending] = useState(false);
  const [loadingHistory, setLoadingHistory] =
    useState(true);

  const [history, setHistory] =
    useState<NotificationHistory[]>([]);

  useEffect(() => {
    checkAdmin();
    loadHistory();
  }, []);

  /*
  ============================================================
  VÉRIFIER QUE L'UTILISATEUR EST ADMIN
  ============================================================
  */

  async function checkAdmin() {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.replace("/auth/login");
        return;
      }

      const { data: profile, error } =
        await supabase
          .from("profiles")
          .select("role")
          .eq("id", session.user.id)
          .maybeSingle();

      if (error) {
        console.log(
          "ERREUR VÉRIFICATION ADMIN :",
          error
        );

        Alert.alert(
          "Erreur",
          "Impossible de vérifier vos permissions."
        );

        router.back();
        return;
      }

      if (
        profile?.role !== "admin" &&
        profile?.role !== "super_admin"
      ) {
        Alert.alert(
          "Accès refusé",
          "Vous n'avez pas les permissions nécessaires."
        );

        router.back();
      }
    } catch (error) {
      console.log(
        "ERREUR ADMIN :",
        error
      );
    }
  }

  /*
  ============================================================
  CHARGER L'HISTORIQUE
  ============================================================
  */

  async function loadHistory() {
    try {
      setLoadingHistory(true);

      const { data, error } =
        await supabase
          .from("notifications")
          .select(
            "id, title, message, type, created_at"
          )
          .is("user_id", null)
          .order("created_at", {
            ascending: false,
          })
          .limit(20);

      if (error) {
        console.log(
          "ERREUR HISTORIQUE NOTIFICATIONS :",
          error
        );

        return;
      }

      setHistory(data || []);
    } catch (error) {
      console.log(
        "ERREUR CHARGEMENT HISTORIQUE :",
        error
      );
    } finally {
      setLoadingHistory(false);
    }
  }

  /*
  ============================================================
  ENVOYER LA NOTIFICATION
  ============================================================
  */

  async function sendNotification() {
    const cleanTitle = title.trim();
    const cleanMessage = message.trim();

    if (!cleanTitle) {
      Alert.alert(
        "Titre manquant",
        "Veuillez entrer le titre de la notification."
      );

      return;
    }

    if (!cleanMessage) {
      Alert.alert(
        "Message manquant",
        "Veuillez entrer le message de la notification."
      );

      return;
    }

    if (cleanTitle.length > 100) {
      Alert.alert(
        "Titre trop long",
        "Le titre ne doit pas dépasser 100 caractères."
      );

      return;
    }

    if (cleanMessage.length > 1000) {
      Alert.alert(
        "Message trop long",
        "Le message ne doit pas dépasser 1000 caractères."
      );

      return;
    }

    Alert.alert(
      "Envoyer la notification",
      "Cette notification sera envoyée à tous les utilisateurs de MarketSev.",
      [
        {
          text: "Annuler",
          style: "cancel",
        },
        {
          text: "Envoyer",
          onPress: async () => {
            await confirmSend(
              cleanTitle,
              cleanMessage
            );
          },
        },
      ]
    );
  }

  /*
  ============================================================
  CONFIRMER L'ENVOI
  ============================================================
  */

  async function confirmSend(
    cleanTitle: string,
    cleanMessage: string
  ) {
    try {
      setSending(true);

      /*
      user_id = null signifie :
      notification globale pour tout le monde
      */

      const { data, error } =
        await supabase
          .from("notifications")
          .insert({
            user_id: null,
            title: cleanTitle,
            message: cleanMessage,
            type,
            is_read: false,
          })
          .select()
          .single();

      if (error) {
        console.log(
          "ERREUR ENVOI NOTIFICATION :",
          error
        );

        Alert.alert(
          "Erreur",
          "La notification n'a pas pu être envoyée."
        );

        return;
      }

      console.log(
        "NOTIFICATION GLOBALE ENVOYÉE :",
        data
      );

      /*
      Nettoyer le formulaire
      */

      setTitle("");
      setMessage("");
      setType("announcement");

      /*
      Actualiser l'historique
      */

      await loadHistory();

      Alert.alert(
        "Notification envoyée",
        "La notification a été envoyée à tous les utilisateurs de MarketSev."
      );
    } catch (error) {
      console.log(
        "ERREUR ENVOI NOTIFICATION :",
        error
      );

      Alert.alert(
        "Erreur",
        "Une erreur inattendue s'est produite."
      );
    } finally {
      setSending(false);
    }
  }

  /*
  ============================================================
  TYPE DE NOTIFICATION
  ============================================================
  */

  function renderTypeIcon(
    notificationType: NotificationType,
    size = 22
  ) {
    if (notificationType === "announcement") {
      return (
        <Megaphone
          size={size}
          color="#208AEF"
        />
      );
    }

    if (notificationType === "warning") {
      return (
        <AlertTriangle
          size={size}
          color="#F59E0B"
        />
      );
    }

    if (notificationType === "feature") {
      return (
        <Sparkles
          size={size}
          color="#22C55E"
        />
      );
    }

    return (
      <Info
        size={size}
        color="#64748B"
      />
    );
  }

  /*
  ============================================================
  NOM DU TYPE
  ============================================================
  */

  function getTypeName(typeValue: string) {
    if (typeValue === "announcement") {
      return "Annonce";
    }

    if (typeValue === "warning") {
      return "Avertissement";
    }

    if (typeValue === "feature") {
      return "Nouvelle fonctionnalité";
    }

    return "Information";
  }

  /*
  ============================================================
  DATE
  ============================================================
  */

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString(
      "fr-FR",
      {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }
    );
  }

  /*
  ============================================================
  ÉCRAN
  ============================================================
  */

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={
          styles.content
        }
      >
        {/* HEADER */}

        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            activeOpacity={0.8}
          >
            <ArrowLeft
              size={22}
              color="#0F172A"
            />
          </TouchableOpacity>

          <View style={styles.headerText}>
            <Text style={styles.title}>
              Notifications
            </Text>

            <Text style={styles.subtitle}>
              Communication avec les utilisateurs
            </Text>
          </View>

          <View style={styles.headerIcon}>
            <Bell
              size={24}
              color="#22C55E"
            />
          </View>
        </View>

        {/* INFORMATION */}

        <View style={styles.infoCard}>
          <View style={styles.infoIcon}>
            <Megaphone
              size={23}
              color="#208AEF"
            />
          </View>

          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>
              Message global
            </Text>

            <Text style={styles.infoText}>
              Le message sera visible par tous
              les utilisateurs de MarketSev.
            </Text>
          </View>
        </View>

        {/* FORMULAIRE */}

        <Text style={styles.sectionTitle}>
          Nouvelle notification
        </Text>

        {/* TITRE */}

        <Text style={styles.label}>
          Titre
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Ex : Nouvelles fonctionnalités"
          placeholderTextColor="#94A3B8"
          value={title}
          onChangeText={setTitle}
          maxLength={100}
          editable={!sending}
        />

        <Text style={styles.counter}>
          {title.length}/100
        </Text>

        {/* TYPE */}

        <Text style={styles.label}>
          Type de notification
        </Text>

        <View style={styles.typeGrid}>
          {/* ANNONCE */}

          <TouchableOpacity
            style={[
              styles.typeCard,
              type === "announcement" &&
                styles.typeCardActiveBlue,
            ]}
            onPress={() =>
              setType("announcement")
            }
            disabled={sending}
            activeOpacity={0.8}
          >
            <View
              style={[
                styles.typeIcon,
                styles.blueBackground,
              ]}
            >
              <Megaphone
                size={22}
                color="#208AEF"
              />
            </View>

            <Text style={styles.typeTitle}>
              Annonce
            </Text>

            <Text style={styles.typeDescription}>
              Message général
            </Text>
          </TouchableOpacity>

          {/* AVERTISSEMENT */}

          <TouchableOpacity
            style={[
              styles.typeCard,
              type === "warning" &&
                styles.typeCardActiveOrange,
            ]}
            onPress={() =>
              setType("warning")
            }
            disabled={sending}
            activeOpacity={0.8}
          >
            <View
              style={[
                styles.typeIcon,
                styles.orangeBackground,
              ]}
            >
              <AlertTriangle
                size={22}
                color="#F59E0B"
              />
            </View>

            <Text style={styles.typeTitle}>
              Avertissement
            </Text>

            <Text style={styles.typeDescription}>
              Information importante
            </Text>
          </TouchableOpacity>

          {/* INFORMATION */}

          <TouchableOpacity
            style={[
              styles.typeCard,
              type === "info" &&
                styles.typeCardActiveGray,
            ]}
            onPress={() =>
              setType("info")
            }
            disabled={sending}
            activeOpacity={0.8}
          >
            <View
              style={[
                styles.typeIcon,
                styles.grayBackground,
              ]}
            >
              <Info
                size={22}
                color="#64748B"
              />
            </View>

            <Text style={styles.typeTitle}>
              Information
            </Text>

            <Text style={styles.typeDescription}>
              Information simple
            </Text>
          </TouchableOpacity>

          {/* FONCTIONNALITÉ */}

          <TouchableOpacity
            style={[
              styles.typeCard,
              type === "feature" &&
                styles.typeCardActiveGreen,
            ]}
            onPress={() =>
              setType("feature")
            }
            disabled={sending}
            activeOpacity={0.8}
          >
            <View
              style={[
                styles.typeIcon,
                styles.greenBackground,
              ]}
            >
              <Sparkles
                size={22}
                color="#22C55E"
              />
            </View>

            <Text style={styles.typeTitle}>
              Fonctionnalité
            </Text>

            <Text style={styles.typeDescription}>
              Nouveauté de l'application
            </Text>
          </TouchableOpacity>
        </View>

        {/* MESSAGE */}

        <Text style={styles.label}>
          Message
        </Text>

        <TextInput
          style={[
            styles.input,
            styles.messageInput,
          ]}
          placeholder="Écrivez votre message..."
          placeholderTextColor="#94A3B8"
          value={message}
          onChangeText={setMessage}
          multiline
          textAlignVertical="top"
          maxLength={1000}
          editable={!sending}
        />

        <Text style={styles.counter}>
          {message.length}/1000
        </Text>

        {/* APERÇU */}

        {(title.trim() ||
          message.trim()) && (
          <>
            <Text style={styles.sectionTitle}>
              Aperçu
            </Text>

            <View style={styles.previewCard}>
              <View style={styles.previewIcon}>
                {renderTypeIcon(type)}
              </View>

              <View
                style={styles.previewContent}
              >
                <View
                  style={styles.previewTitleRow}
                >
                  <Text
                    style={styles.previewTitle}
                    numberOfLines={2}
                  >
                    {title.trim() ||
                      "Titre de la notification"}
                  </Text>
                </View>

                <View
                  style={styles.previewBadge}
                >
                  <Megaphone
                    size={11}
                    color="#208AEF"
                  />

                  <Text
                    style={
                      styles.previewBadgeText
                    }
                  >
                    Message à tous
                  </Text>
                </View>

                <Text
                  style={styles.previewMessage}
                >
                  {message.trim() ||
                    "Votre message apparaîtra ici."}
                </Text>
              </View>
            </View>
          </>
        )}

        {/* BOUTON ENVOYER */}

        <TouchableOpacity
          style={[
            styles.sendButton,
            sending &&
              styles.sendButtonDisabled,
          ]}
          onPress={sendNotification}
          disabled={sending}
          activeOpacity={0.8}
        >
          {sending ? (
            <>
              <ActivityIndicator
                size="small"
                color="#FFFFFF"
              />

              <Text
                style={styles.sendButtonText}
              >
                Envoi en cours...
              </Text>
            </>
          ) : (
            <>
              <Send
                size={20}
                color="#FFFFFF"
              />

              <Text
                style={styles.sendButtonText}
              >
                Envoyer à tous les utilisateurs
              </Text>
            </>
          )}
        </TouchableOpacity>

        {/* HISTORIQUE */}

        <View style={styles.historyHeader}>
          <View>
            <Text style={styles.sectionTitle}>
              Historique
            </Text>

            <Text style={styles.historySubtitle}>
              Dernières notifications envoyées
            </Text>
          </View>

          <CheckCircle
            size={22}
            color="#22C55E"
          />
        </View>

        {loadingHistory ? (
          <View style={styles.historyLoading}>
            <ActivityIndicator
              size="small"
              color="#22C55E"
            />

            <Text style={styles.loadingText}>
              Chargement...
            </Text>
          </View>
        ) : history.length === 0 ? (
          <View style={styles.emptyHistory}>
            <Bell
              size={35}
              color="#CBD5E1"
            />

            <Text style={styles.emptyHistoryTitle}>
              Aucune notification envoyée
            </Text>

            <Text style={styles.emptyHistoryText}>
              Les notifications que vous
              enverrez apparaîtront ici.
            </Text>
          </View>
        ) : (
          history.map((item) => (
            <View
              key={item.id}
              style={styles.historyCard}
            >
              <View
                style={styles.historyIcon}
              >
                {renderTypeIcon(
                  item.type as NotificationType,
                  20
                )}
              </View>

              <View
                style={styles.historyContent}
              >
                <View
                  style={
                    styles.historyTitleRow
                  }
                >
                  <Text
                    style={styles.historyTitle}
                    numberOfLines={2}
                  >
                    {item.title}
                  </Text>
                </View>

                <View
                  style={styles.historyBadge}
                >
                  <Text
                    style={
                      styles.historyBadgeText
                    }
                  >
                    {getTypeName(item.type)}
                  </Text>
                </View>

                <Text
                  style={styles.historyMessage}
                  numberOfLines={3}
                >
                  {item.message}
                </Text>

                <Text
                  style={styles.historyDate}
                >
                  {formatDate(item.created_at)}
                </Text>
              </View>
            </View>
          ))
        )}

        <Text style={styles.footer}>
          MarketSev • Administration
        </Text>
      </ScrollView>
    </View>
  );
}

/*
============================================================
STYLES
============================================================
*/

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },

  content: {
    padding: 20,
    paddingBottom: 50,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },

  backButton: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },

  headerText: {
    flex: 1,
  },

  title: {
    fontSize: 27,
    fontWeight: "900",
    color: "#0F172A",
  },

  subtitle: {
    marginTop: 4,
    fontSize: 13,
    color: "#64748B",
  },

  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: "#DCFCE7",
    justifyContent: "center",
    alignItems: "center",
  },

  infoCard: {
    backgroundColor: "#EFF6FF",
    borderRadius: 18,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 25,
    borderWidth: 1,
    borderColor: "#DBEAFE",
  },

  infoIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
  },

  infoContent: {
    flex: 1,
    marginLeft: 12,
  },

  infoTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#1E3A8A",
  },

  infoText: {
    marginTop: 4,
    fontSize: 13,
    lineHeight: 19,
    color: "#475569",
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: "900",
    color: "#0F172A",
    marginBottom: 12,
  },

  label: {
    fontSize: 14,
    fontWeight: "800",
    color: "#334155",
    marginBottom: 8,
    marginTop: 8,
  },

  input: {
    minHeight: 52,
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingHorizontal: 15,
    fontSize: 15,
    color: "#0F172A",
  },

  messageInput: {
    minHeight: 140,
    paddingTop: 15,
    paddingBottom: 15,
  },

  counter: {
    textAlign: "right",
    marginTop: 5,
    marginBottom: 8,
    fontSize: 11,
    color: "#94A3B8",
  },

  typeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 10,
  },

  typeCard: {
    width: "48%",
    minHeight: 125,
    backgroundColor: "#FFFFFF",
    borderRadius: 17,
    padding: 13,
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
  },

  typeCardActiveBlue: {
    borderColor: "#208AEF",
    backgroundColor: "#F8FBFF",
  },

  typeCardActiveOrange: {
    borderColor: "#F59E0B",
    backgroundColor: "#FFFBEB",
  },

  typeCardActiveGray: {
    borderColor: "#64748B",
    backgroundColor: "#F8FAFC",
  },

  typeCardActiveGreen: {
    borderColor: "#22C55E",
    backgroundColor: "#F0FDF4",
  },

  typeIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },

  blueBackground: {
    backgroundColor: "#DBEAFE",
  },

  orangeBackground: {
    backgroundColor: "#FEF3C7",
  },

  grayBackground: {
    backgroundColor: "#F1F5F9",
  },

  greenBackground: {
    backgroundColor: "#DCFCE7",
  },

  typeTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0F172A",
  },

  typeDescription: {
    marginTop: 3,
    fontSize: 11,
    color: "#64748B",
    lineHeight: 15,
  },

  previewCard: {
    backgroundColor: "#F0FDF4",
    borderRadius: 18,
    padding: 15,
    flexDirection: "row",
    borderWidth: 1,
    borderColor: "#BBF7D0",
    marginBottom: 20,
  },

  previewIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#DCFCE7",
    justifyContent: "center",
    alignItems: "center",
  },

  previewContent: {
    flex: 1,
    marginLeft: 12,
  },

  previewTitleRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  previewTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
  },

  previewBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EFF6FF",
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 7,
    marginTop: 6,
  },

  previewBadgeText: {
    marginLeft: 4,
    fontSize: 10,
    fontWeight: "700",
    color: "#208AEF",
  },

  previewMessage: {
    marginTop: 7,
    fontSize: 13,
    lineHeight: 19,
    color: "#64748B",
  },

  sendButton: {
    minHeight: 58,
    borderRadius: 17,
    backgroundColor: "#22C55E",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 18,
    marginTop: 5,
    marginBottom: 30,

    shadowColor: "#22C55E",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.2,
    shadowRadius: 8,

    elevation: 3,
  },

  sendButtonDisabled: {
    opacity: 0.7,
  },

  sendButtonText: {
    marginLeft: 9,
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "900",
  },

  historyHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 5,
  },

  historySubtitle: {
    marginTop: -7,
    marginBottom: 12,
    fontSize: 12,
    color: "#94A3B8",
  },

  historyLoading: {
    minHeight: 100,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
  },

  loadingText: {
    marginTop: 8,
    color: "#64748B",
    fontSize: 13,
  },

  emptyHistory: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 30,
    alignItems: "center",
  },

  emptyHistoryTitle: {
    marginTop: 12,
    fontSize: 16,
    fontWeight: "800",
    color: "#334155",
  },

  emptyHistoryText: {
    marginTop: 5,
    fontSize: 13,
    color: "#94A3B8",
    textAlign: "center",
  },

  historyCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 15,
    marginBottom: 12,
    flexDirection: "row",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },

  historyIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#F1F5F9",
    justifyContent: "center",
    alignItems: "center",
  },

  historyContent: {
    flex: 1,
    marginLeft: 12,
  },

  historyTitleRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  historyTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: "800",
    color: "#0F172A",
  },

  historyBadge: {
    alignSelf: "flex-start",
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    marginTop: 5,
  },

  historyBadgeText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#64748B",
  },

  historyMessage: {
    marginTop: 7,
    fontSize: 13,
    lineHeight: 19,
    color: "#64748B",
  },

  historyDate: {
    marginTop: 7,
    fontSize: 11,
    color: "#94A3B8",
  },

  footer: {
    textAlign: "center",
    marginTop: 25,
    color: "#94A3B8",
    fontSize: 12,
  },
});

