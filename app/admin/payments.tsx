
import React, {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
  Image,
  Modal,
  RefreshControl,
} from "react-native";

import {
  CreditCard,
  CheckCircle,
  XCircle,
  Clock,
  Store,
  Phone,
  CalendarDays,
  Image as ImageIcon,
  ShieldCheck,
  RefreshCw,
  ChevronRight,
  CalendarRange,
} from "lucide-react-native";

import { supabase } from "../../services/supabase";

type Payment = {
  id: string;
  store_id: string | null;
  subscription_id: string | null;

  amount: number | string | null;
  currency: string | null;

  payment_method: string | null;
  phone_number: string | null;
  payment_image: string | null;

  status: string | null;
  created_at: string | null;

  /*
   * Nombre de mois demandé par le commerçant.
   * Valeurs prévues : 1, 3, 6 ou 12.
   */
  duration_months: number | null;

  store?: {
    id: string;
    nom_boutique: string | null;
    ville: string | null;
    whatsapp: string | null;
  } | null;
};

type PaymentStats = {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
};

export default function PaymentsAdmin() {
  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [payments, setPayments] =
    useState<Payment[]>([]);

  const [selectedImage, setSelectedImage] =
    useState<string | null>(null);

  const [processingId, setProcessingId] =
    useState<string | null>(null);

  const [stats, setStats] =
    useState<PaymentStats>({
      total: 0,
      pending: 0,
      approved: 0,
      rejected: 0,
    });

  useEffect(() => {
    loadPayments();
  }, []);

  /*
  ============================================================
  OUTILS DURÉE
  ============================================================
  */

  function getDurationMonths(
    duration: number | string | null | undefined
  ) {
    const value = Number(duration);

    if (
      value === 1 ||
      value === 3 ||
      value === 6 ||
      value === 12
    ) {
      return value;
    }

    /*
     * Compatibilité avec les anciens paiements
     * qui n'avaient pas encore duration_months.
     */
    return 1;
  }

  function formatDuration(
    duration: number | string | null | undefined
  ) {
    const months =
      getDurationMonths(duration);

    return months === 1
      ? "1 mois"
      : `${months} mois`;
  }

  /*
  ============================================================
  CHARGEMENT DES PAIEMENTS
  ============================================================
  */

  async function loadPayments() {
    try {
      setLoading(true);

      /*
       * Nettoyage automatique des paiements
       * liés aux abonnements expirés.
       */

      try {
        const {
          error: cleanupError,
        } = await supabase.rpc(
          "cleanup_expired_payments"
        );

        if (cleanupError) {
          console.log(
            "NETTOYAGE AUTOMATIQUE NON EXÉCUTÉ :",
            cleanupError
          );
        }
      } catch (cleanupError) {
        console.log(
          "ERREUR NETTOYAGE PAIEMENTS :",
          cleanupError
        );
      }

      /*
       * Chargement des paiements.
       *
       * select("*") récupère automatiquement
       * duration_months si la colonne existe.
       */

      const {
        data,
        error,
      } = await supabase
        .from("payments")
        .select("*")
        .order("created_at", {
          ascending: false,
        });

      if (error) {
        console.log(
          "ERREUR PAYMENTS :",
          error
        );

        Alert.alert(
          "Erreur",
          "Impossible de charger les paiements."
        );

        return;
      }

      /*
       * Récupération des boutiques.
       */

      const paymentsWithStores =
        await Promise.all(
          (data || []).map(
            async (payment) => {
              let store = null;

              if (payment.store_id) {
                const {
                  data: storeData,
                  error: storeError,
                } = await supabase
                  .from("stores")
                  .select(
                    "id, nom_boutique, ville, whatsapp"
                  )
                  .eq(
                    "id",
                    payment.store_id
                  )
                  .maybeSingle();

                if (storeError) {
                  console.log(
                    "ERREUR BOUTIQUE PAIEMENT :",
                    storeError
                  );
                }

                store = storeData;
              }

              return {
                ...payment,

                /*
                 * On garantit une valeur exploitable
                 * même pour les anciens paiements.
                 */
                duration_months:
                  getDurationMonths(
                    payment.duration_months
                  ),

                store,
              } as Payment;
            }
          )
        );

      setPayments(
        paymentsWithStores
      );

      /*
       * Calcul des statistiques.
       */

      const total =
        paymentsWithStores.length;

      const pending =
        paymentsWithStores.filter(
          (payment) =>
            payment.status === "pending"
        ).length;

      const approved =
        paymentsWithStores.filter(
          (payment) =>
            payment.status === "approved"
        ).length;

      const rejected =
        paymentsWithStores.filter(
          (payment) =>
            payment.status === "rejected"
        ).length;

      setStats({
        total,
        pending,
        approved,
        rejected,
      });
    } catch (error) {
      console.log(
        "ERREUR CHARGEMENT PAYMENTS :",
        error
      );

      Alert.alert(
        "Erreur",
        "Une erreur est survenue lors du chargement des paiements."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  /*
  ============================================================
  ACTUALISATION
  ============================================================
  */

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    loadPayments();
  }, []);

  /*
  ============================================================
  VALIDATION
  ============================================================
  */

  function confirmApprovePayment(
    payment: Payment
  ) {
    if (processingId) {
      return;
    }

    const duration =
      formatDuration(
        payment.duration_months
      );

    const amount =
      formatAmount(
        payment.amount
      );

    const currency =
      payment.currency || "";

    const boutique =
      payment.store?.nom_boutique ||
      "cette boutique";

    Alert.alert(
      "Valider le paiement",

      `Voulez-vous valider le paiement de ${amount} ${currency} pour ${duration} pour ${boutique} ?`,

      [
        {
          text: "Annuler",
          style: "cancel",
        },

        {
          text: "Valider",
          onPress: () =>
            approvePayment(
              payment
            ),
        },
      ]
    );
  }

  async function approvePayment(
    payment: Payment
  ) {
    if (processingId) {
      return;
    }

    try {
      setProcessingId(
        payment.id
      );

      const {
        data,
        error,
      } = await supabase.rpc(
        "approve_payment",
        {
          p_payment_id:
            payment.id,
        }
      );

      console.log(
        "RESULTAT VALIDATION :",
        data
      );

      console.log(
        "ERREUR VALIDATION :",
        error
      );

      if (error) {
        console.log(
          "ERREUR APPROBATION :",
          error
        );

        Alert.alert(
          "Erreur",
          error.message
        );

        return;
      }

      if (!data?.success) {
        Alert.alert(
          "Erreur",
          data?.message ||
            "La validation du paiement a échoué."
        );

        return;
      }

      /*
       * On récupère la durée retournée par
       * approve_payment() si elle existe.
       *
       * Sinon on utilise celle du paiement.
       */

      const approvedDuration =
        getDurationMonths(
          data?.duration_months ??
            payment.duration_months
        );

      const durationText =
        formatDuration(
          approvedDuration
        );

      const endDate =
        data?.end_date;

      let successMessage =
        `Le paiement a été approuvé et l'abonnement de la boutique a été activé/prolongé pour ${durationText}.`;

      /*
       * Si la fonction SQL retourne une date
       * de fin, on l'affiche également.
       */

      if (endDate) {
        successMessage +=
          `\n\nNouvelle date d'expiration : ${formatDate(
            endDate
          )}.`;
      }

      Alert.alert(
        "Paiement validé",
        successMessage
      );

      /*
       * Recharge complète de la liste.
       */

      await loadPayments();
    } catch (error) {
      console.log(
        "ERREUR APPROBATION :",
        error
      );

      Alert.alert(
        "Erreur",
        "Une erreur est survenue pendant la validation."
      );
    } finally {
      setProcessingId(null);
    }
  }

  /*
  ============================================================
  REFUS
  ============================================================
  */

  function confirmRejectPayment(
    payment: Payment
  ) {
    if (processingId) {
      return;
    }

    const duration =
      formatDuration(
        payment.duration_months
      );

    Alert.alert(
      "Refuser le paiement",

      `Voulez-vous vraiment refuser le paiement de ${
        payment.amount ?? 0
      } ${payment.currency ?? ""} pour ${duration} ?`,

      [
        {
          text: "Annuler",
          style: "cancel",
        },

        {
          text: "Refuser",
          style: "destructive",
          onPress: () =>
            rejectPayment(
              payment.id
            ),
        },
      ]
    );
  }

  async function rejectPayment(
    paymentId: string
  ) {
    if (processingId) {
      return;
    }

    try {
      setProcessingId(
        paymentId
      );

      const {
        error,
      } = await supabase
        .from("payments")
        .update({
          status: "rejected",
        })
        .eq(
          "id",
          paymentId
        );

      if (error) {
        console.log(
          "ERREUR REFUS :",
          error
        );

        Alert.alert(
          "Erreur",
          error.message
        );

        return;
      }

      Alert.alert(
        "Paiement refusé",
        "Le paiement a été refusé."
      );

      await loadPayments();
    } catch (error) {
      console.log(
        "ERREUR REFUS PAIEMENT :",
        error
      );

      Alert.alert(
        "Erreur",
        "Impossible de refuser le paiement."
      );
    } finally {
      setProcessingId(null);
    }
  }

  /*
  ============================================================
  STATUT
  ============================================================
  */

  function getStatusInfo(
    status: string | null
  ) {
    if (status === "approved") {
      return {
        label: "Approuvé",
        color: "#16A34A",
        background: "#DCFCE7",

        icon: (
          <CheckCircle
            size={17}
            color="#16A34A"
          />
        ),
      };
    }

    if (status === "rejected") {
      return {
        label: "Refusé",
        color: "#DC2626",
        background: "#FEE2E2",

        icon: (
          <XCircle
            size={17}
            color="#DC2626"
          />
        ),
      };
    }

    return {
      label: "En attente",
      color: "#D97706",
      background: "#FEF3C7",

      icon: (
        <Clock
          size={17}
          color="#D97706"
        />
      ),
    };
  }

  /*
  ============================================================
  DATE
  ============================================================
  */

  function formatDate(
    date: string | null
  ) {
    if (!date) {
      return "-";
    }

    try {
      return new Date(
        date
      ).toLocaleDateString(
        "fr-FR",
        {
          day: "2-digit",
          month: "long",
          year: "numeric",
        }
      );
    } catch {
      return "-";
    }
  }

  /*
  ============================================================
  MONTANT
  ============================================================
  */

  function formatAmount(
    amount: number | string | null
  ) {
    const value =
      Number(amount || 0);

    return new Intl.NumberFormat(
      "fr-FR"
    ).format(value);
  }

  /*
  ============================================================
  CARTE PAIEMENT
  ============================================================
  */

  function renderPayment({
    item,
  }: {
    item: Payment;
  }) {
    const isProcessing =
      processingId === item.id;

    const statusInfo =
      getStatusInfo(
        item.status
      );

    const duration =
      getDurationMonths(
        item.duration_months
      );

    return (
      <View style={styles.paymentCard}>

        {/* ==================================================
            TOP CARD
        ================================================== */}

        <View style={styles.paymentTop}>

          <View style={styles.paymentIconBox}>

            <CreditCard
              size={24}
              color="#208AEF"
            />

          </View>

          <View style={styles.paymentMainInfo}>

            <Text
              style={
                styles.paymentAmount
              }
            >
              {formatAmount(
                item.amount
              )}{" "}
              {item.currency || ""}
            </Text>

            <Text
              style={
                styles.paymentDate
              }
            >
              {formatDate(
                item.created_at
              )}
            </Text>

          </View>

          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor:
                  statusInfo.background,
              },
            ]}
          >

            {statusInfo.icon}

            <Text
              style={[
                styles.statusBadgeText,
                {
                  color:
                    statusInfo.color,
                },
              ]}
            >
              {statusInfo.label}
            </Text>

          </View>

        </View>


        {/* ==================================================
            DURÉE ABONNEMENT
        ================================================== */}

        <View
          style={
            styles.durationBox
          }
        >

          <View
            style={
              styles.durationIconBox
            }
          >

            <CalendarRange
              size={20}
              color="#208AEF"
            />

          </View>

          <View
            style={
              styles.durationContent
            }
          >

            <Text
              style={
                styles.durationLabel
              }
            >
              Durée de l'abonnement
            </Text>

            <Text
              style={
                styles.durationValue
              }
            >
              {duration === 1
                ? "1 mois"
                : `${duration} mois`}
            </Text>

          </View>

        </View>


        {/* ==================================================
            BOUTIQUE
        ================================================== */}

        <View
          style={
            styles.infoBlock
          }
        >

          <View
            style={
              styles.infoIcon
            }
          >

            <Store
              size={18}
              color="#22C55E"
            />

          </View>

          <View
            style={
              styles.infoContent
            }
          >

            <Text
              style={
                styles.infoLabel
              }
            >
              Boutique
            </Text>

            <Text
              style={
                styles.infoValue
              }
            >
              {item.store
                ?.nom_boutique ||
                "Boutique introuvable"}
            </Text>

            {item.store?.ville && (
              <Text
                style={
                  styles.infoSecondary
                }
              >
                {item.store.ville}
              </Text>
            )}

          </View>

        </View>


        {/* ==================================================
            TÉLÉPHONE
        ================================================== */}

        <View
          style={
            styles.infoRow
          }
        >

          <Phone
            size={17}
            color="#64748B"
          />

          <Text
            style={
              styles.infoRowText
            }
          >
            {item.phone_number ||
              item.store?.whatsapp ||
              "Numéro non renseigné"}
          </Text>

        </View>


        {/* ==================================================
            MÉTHODE
        ================================================== */}

        <View
          style={
            styles.infoRow
          }
        >

          <CreditCard
            size={17}
            color="#64748B"
          />

          <Text
            style={
              styles.infoRowText
            }
          >
            Méthode :{" "}
            {item.payment_method ||
              "Non renseignée"}
          </Text>

        </View>


        {/* ==================================================
            DATE
        ================================================== */}

        <View
          style={
            styles.infoRow
          }
        >

          <CalendarDays
            size={17}
            color="#64748B"
          />

          <Text
            style={
              styles.infoRowText
            }
          >
            Paiement effectué le{" "}
            {formatDate(
              item.created_at
            )}
          </Text>

        </View>


        {/* ==================================================
            PREUVE DE PAIEMENT
        ================================================== */}

        <View
          style={
            styles.proofHeader
          }
        >

          <View
            style={
              styles.proofTitleRow
            }
          >

            <ImageIcon
              size={18}
              color="#208AEF"
            />

            <Text
              style={
                styles.proofTitle
              }
            >
              Preuve de paiement
            </Text>

          </View>

        </View>


        {item.payment_image ? (

          <TouchableOpacity
            style={
              styles.imageContainer
            }
            activeOpacity={0.85}
            onPress={() =>
              setSelectedImage(
                item.payment_image
              )
            }
          >

            <Image
              source={{
                uri: item.payment_image,
              }}
              style={
                styles.paymentImage
              }
            />

            <View
              style={
                styles.imageOverlay
              }
            >

              <Text
                style={
                  styles.imageOverlayText
                }
              >
                Appuyer pour agrandir
              </Text>

              <ChevronRight
                size={17}
                color="#FFFFFF"
              />

            </View>

          </TouchableOpacity>

        ) : (

          <View
            style={
              styles.noImage
            }
          >

            <ImageIcon
              size={28}
              color="#94A3B8"
            />

            <Text
              style={
                styles.noImageTitle
              }
            >
              Aucune preuve disponible
            </Text>

            <Text
              style={
                styles.noImageText
              }
            >
              Le commerçant n'a pas envoyé
              de justificatif.
            </Text>

          </View>

        )}


        {/* ==================================================
            IDS TECHNIQUES
        ================================================== */}

        {(item.store_id ||
          item.subscription_id) && (

          <View
            style={
              styles.technicalBox
            }
          >

            {item.store_id && (
              <Text
                style={
                  styles.technicalText
                }
                numberOfLines={1}
              >
                Store ID :{" "}
                {item.store_id}
              </Text>
            )}

            {item.subscription_id && (
              <Text
                style={
                  styles.technicalText
                }
                numberOfLines={1}
              >
                Subscription ID :{" "}
                {item.subscription_id}
              </Text>
            )}

          </View>

        )}


        {/* ==================================================
            ACTIONS
        ================================================== */}

        {item.status ===
          "pending" && (

          <View
            style={
              styles.actions
            }
          >

            <TouchableOpacity
              style={[
                styles.approveButton,
                isProcessing &&
                  styles.disabledButton,
              ]}
              disabled={
                isProcessing
              }
              activeOpacity={0.8}
              onPress={() =>
                confirmApprovePayment(
                  item
                )
              }
            >

              {isProcessing ? (

                <ActivityIndicator
                  size="small"
                  color="#FFFFFF"
                />

              ) : (

                <>

                  <CheckCircle
                    size={18}
                    color="#FFFFFF"
                  />

                  <Text
                    style={
                      styles.approveButtonText
                    }
                  >
                    Valider le paiement
                  </Text>

                </>

              )}

            </TouchableOpacity>


            <TouchableOpacity
              style={[
                styles.rejectButton,
                isProcessing &&
                  styles.disabledButton,
              ]}
              disabled={
                isProcessing
              }
              activeOpacity={0.8}
              onPress={() =>
                confirmRejectPayment(
                  item
                )
              }
            >

              <XCircle
                size={18}
                color="#DC2626"
              />

              <Text
                style={
                  styles.rejectButtonText
                }
              >
                Refuser
              </Text>

            </TouchableOpacity>

          </View>

        )}

      </View>
    );
  }

  /*
  ============================================================
  LOADING
  ============================================================
  */

  if (loading) {
    return (
      <View
        style={
          styles.center
        }
      >

        <View
          style={
            styles.loadingIcon
          }
        >

          <CreditCard
            size={32}
            color="#22C55E"
          />

        </View>

        <ActivityIndicator
          size="large"
          color="#22C55E"
        />

        <Text
          style={
            styles.loadingTitle
          }
        >
          Chargement des paiements
        </Text>

        <Text
          style={
            styles.loadingText
          }
        >
          Récupération des informations...
        </Text>

      </View>
    );
  }

  /*
  ============================================================
  INTERFACE
  ============================================================
  */

  return (
    <View
      style={
        styles.container
      }
    >

      {/* ==================================================
          HEADER
      ================================================== */}

      <View
        style={
          styles.header
        }
      >

        <View
          style={
            styles.headerLeft
          }
        >

          <View
            style={
              styles.headerIcon
            }
          >

            <CreditCard
              size={25}
              color="#22C55E"
            />

          </View>

          <View
            style={
              styles.headerText
            }
          >

            <Text
              style={
                styles.title
              }
            >
              Paiements
            </Text>

            <Text
              style={
                styles.subtitle
              }
            >
              Validation et suivi des paiements
            </Text>

          </View>

        </View>


        <TouchableOpacity
          style={
            styles.refreshIconButton
          }
          activeOpacity={0.75}
          onPress={
            handleRefresh
          }
          disabled={
            refreshing
          }
        >

          {refreshing ? (

            <ActivityIndicator
              size="small"
              color="#22C55E"
            />

          ) : (

            <RefreshCw
              size={21}
              color="#22C55E"
            />

          )}

        </TouchableOpacity>

      </View>


      {/* ==================================================
          STATISTIQUES
      ================================================== */}

      <View
        style={
          styles.statsContainer
        }
      >

        <View
          style={
            styles.statBox
          }
        >

          <Text
            style={
              styles.statNumber
            }
          >
            {stats.total}
          </Text>

          <Text
            style={
              styles.statLabel
            }
          >
            Total
          </Text>

        </View>


        <View
          style={[
            styles.statBox,
            styles.pendingStat,
          ]}
        >

          <Clock
            size={18}
            color="#D97706"
          />

          <Text
            style={
              styles.statNumber
            }
          >
            {stats.pending}
          </Text>

          <Text
            style={
              styles.statLabel
            }
          >
            En attente
          </Text>

        </View>


        <View
          style={[
            styles.statBox,
            styles.approvedStat,
          ]}
        >

          <CheckCircle
            size={18}
            color="#16A34A"
          />

          <Text
            style={
              styles.statNumber
            }
          >
            {stats.approved}
          </Text>

          <Text
            style={
              styles.statLabel
            }
          >
            Approuvés
          </Text>

        </View>


        <View
          style={[
            styles.statBox,
            styles.rejectedStat,
          ]}
        >

          <XCircle
            size={18}
            color="#DC2626"
          />

          <Text
            style={
              styles.statNumber
            }
          >
            {stats.rejected}
          </Text>

          <Text
            style={
              styles.statLabel
            }
          >
            Refusés
          </Text>

        </View>

      </View>


      {/* ==================================================
          TITRE LISTE
      ================================================== */}

      <View
        style={
          styles.listHeader
        }
      >

        <View>

          <Text
            style={
              styles.listTitle
            }
          >
            Historique des paiements
          </Text>

          <Text
            style={
              styles.listSubtitle
            }
          >
            Les paiements liés aux abonnements
            expirés sont automatiquement nettoyés.
          </Text>

        </View>

        <View
          style={
            styles.securityBadge
          }
        >

          <ShieldCheck
            size={17}
            color="#16A34A"
          />

        </View>

      </View>


      {/* ==================================================
          LISTE
      ================================================== */}

      <FlatList
        data={
          payments
        }
        keyExtractor={(
          item
        ) =>
          String(item.id)
        }
        showsVerticalScrollIndicator={
          false
        }
        contentContainerStyle={
          styles.listContent
        }
        refreshControl={
          <RefreshControl
            refreshing={
              refreshing
            }
            onRefresh={
              handleRefresh
            }
            colors={[
              "#22C55E",
            ]}
            tintColor="#22C55E"
          />
        }
        ListEmptyComponent={
          <View
            style={
              styles.emptyBox
            }
          >

            <View
              style={
                styles.emptyIcon
              }
            >

              <CreditCard
                size={40}
                color="#94A3B8"
              />

            </View>

            <Text
              style={
                styles.emptyTitle
              }
            >
              Aucun paiement
            </Text>

            <Text
              style={
                styles.emptyText
              }
            >
              Aucun paiement n'est actuellement
              disponible.
            </Text>

          </View>
        }
        renderItem={
          renderPayment
        }
      />


      {/* ==================================================
          MODAL IMAGE
      ================================================== */}

      <Modal
        visible={
          selectedImage !==
          null
        }
        transparent
        animationType="fade"
        onRequestClose={() =>
          setSelectedImage(
            null
          )
        }
      >

        <View
          style={
            styles.modalContainer
          }
        >

          <TouchableOpacity
            style={
              styles.modalCloseArea
            }
            activeOpacity={1}
            onPress={() =>
              setSelectedImage(
                null
              )
            }
          />

          {selectedImage && (
            <Image
              source={{
                uri: selectedImage,
              }}
              style={
                styles.fullImage
              }
            />
          )}

          <TouchableOpacity
            style={
              styles.closeButton
            }
            activeOpacity={0.8}
            onPress={() =>
              setSelectedImage(
                null
              )
            }
          >

            <XCircle
              size={27}
              color="#FFFFFF"
            />

          </TouchableOpacity>

        </View>

      </Modal>

    </View>
  );
}


/* ============================================================
   STYLES
============================================================ */

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 18,
    paddingTop: 18,
  },

  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    padding: 25,
  },

  loadingIcon: {
    width: 65,
    height: 65,
    borderRadius: 20,
    backgroundColor: "#DCFCE7",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 18,
  },

  loadingTitle: {
    marginTop: 15,
    fontSize: 17,
    fontWeight: "800",
    color: "#0F172A",
  },

  loadingText: {
    marginTop: 5,
    fontSize: 13,
    color: "#64748B",
  },

  /* HEADER */

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 18,
  },

  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },

  headerIcon: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: "#DCFCE7",
    justifyContent: "center",
    alignItems: "center",
  },

  headerText: {
    flex: 1,
    marginLeft: 13,
  },

  title: {
    fontSize: 27,
    fontWeight: "900",
    color: "#0F172A",
  },

  subtitle: {
    marginTop: 3,
    fontSize: 13,
    color: "#64748B",
  },

  refreshIconButton: {
    width: 45,
    height: 45,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },

  /* STATS */

  statsContainer: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 20,
  },

  statBox: {
    flex: 1,
    minHeight: 92,
    borderRadius: 17,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 5,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },

  pendingStat: {
    backgroundColor: "#FFFBEB",
    borderColor: "#FDE68A",
  },

  approvedStat: {
    backgroundColor: "#F0FDF4",
    borderColor: "#BBF7D0",
  },

  rejectedStat: {
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
  },

  statNumber: {
    marginTop: 3,
    fontSize: 22,
    fontWeight: "900",
    color: "#0F172A",
  },

  statLabel: {
    marginTop: 2,
    fontSize: 10,
    fontWeight: "700",
    color: "#64748B",
    textAlign: "center",
  },

  /* LIST HEADER */

  listHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 13,
  },

  listTitle: {
    fontSize: 19,
    fontWeight: "900",
    color: "#0F172A",
  },

  listSubtitle: {
    marginTop: 4,
    fontSize: 11,
    color: "#64748B",
    maxWidth: 310,
  },

  securityBadge: {
    width: 37,
    height: 37,
    borderRadius: 12,
    backgroundColor: "#DCFCE7",
    justifyContent: "center",
    alignItems: "center",
  },

  /* LIST */

  listContent: {
    paddingBottom: 40,
  },

  /* PAYMENT CARD */

  paymentCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 17,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#E2E8F0",

    shadowColor: "#0F172A",
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.05,
    shadowRadius: 9,

    elevation: 2,
  },

  paymentTop: {
    flexDirection: "row",
    alignItems: "center",
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },

  paymentIconBox: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: "#EFF6FF",
    justifyContent: "center",
    alignItems: "center",
  },

  paymentMainInfo: {
    flex: 1,
    marginLeft: 12,
  },

  paymentAmount: {
    fontSize: 21,
    fontWeight: "900",
    color: "#0F172A",
  },

  paymentDate: {
    marginTop: 3,
    fontSize: 11,
    color: "#64748B",
  },

  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: 10,
    marginLeft: 7,
  },

  statusBadgeText: {
    marginLeft: 5,
    fontSize: 11,
    fontWeight: "800",
  },

  /* DURÉE */

  durationBox: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 15,
    padding: 12,
    borderRadius: 15,
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#DBEAFE",
  },

  durationIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
  },

  durationContent: {
    flex: 1,
    marginLeft: 10,
  },

  durationLabel: {
    fontSize: 11,
    color: "#64748B",
    fontWeight: "700",
  },

  durationValue: {
    marginTop: 2,
    fontSize: 17,
    color: "#208AEF",
    fontWeight: "900",
  },

  /* INFO */

  infoBlock: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 15,
  },

  infoIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#F0FDF4",
    justifyContent: "center",
    alignItems: "center",
  },

  infoContent: {
    flex: 1,
    marginLeft: 10,
  },

  infoLabel: {
    fontSize: 11,
    color: "#94A3B8",
    fontWeight: "700",
  },

  infoValue: {
    marginTop: 2,
    fontSize: 15,
    fontWeight: "800",
    color: "#0F172A",
  },

  infoSecondary: {
    marginTop: 2,
    fontSize: 12,
    color: "#64748B",
  },

  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 11,
  },

  infoRowText: {
    flex: 1,
    marginLeft: 9,
    fontSize: 13,
    color: "#475569",
    fontWeight: "600",
  },

  /* PROOF */

  proofHeader: {
    marginTop: 18,
    marginBottom: 8,
  },

  proofTitleRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  proofTitle: {
    marginLeft: 7,
    fontSize: 13,
    fontWeight: "800",
    color: "#334155",
  },

  imageContainer: {
    height: 185,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#F1F5F9",
    position: "relative",
  },

  paymentImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },

  imageOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 13,
    paddingVertical: 10,
    backgroundColor:
      "rgba(15,23,42,0.72)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  imageOverlayText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },

  noImage: {
    borderRadius: 16,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderStyle: "dashed",
    paddingVertical: 25,
    alignItems: "center",
  },

  noImageTitle: {
    marginTop: 8,
    fontSize: 13,
    fontWeight: "800",
    color: "#475569",
  },

  noImageText: {
    marginTop: 4,
    fontSize: 11,
    color: "#94A3B8",
    textAlign: "center",
  },

  /* TECHNICAL */

  technicalBox: {
    marginTop: 13,
    padding: 10,
    borderRadius: 11,
    backgroundColor: "#F8FAFC",
  },

  technicalText: {
    fontSize: 9,
    color: "#94A3B8",
    marginTop: 2,
  },

  /* ACTIONS */

  actions: {
    flexDirection: "row",
    marginTop: 17,
    gap: 9,
  },

  approveButton: {
    flex: 1,
    minHeight: 47,
    borderRadius: 13,
    backgroundColor: "#22C55E",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    paddingHorizontal: 10,
  },

  approveButtonText: {
    marginLeft: 7,
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "900",
  },

  rejectButton: {
    minWidth: 100,
    minHeight: 47,
    borderRadius: 13,
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    paddingHorizontal: 13,
  },

  rejectButtonText: {
    marginLeft: 6,
    color: "#DC2626",
    fontSize: 13,
    fontWeight: "900",
  },

  disabledButton: {
    opacity: 0.55,
  },

  /* EMPTY */

  emptyBox: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 75,
    paddingHorizontal: 30,
  },

  emptyIcon: {
    width: 75,
    height: 75,
    borderRadius: 24,
    backgroundColor: "#F1F5F9",
    justifyContent: "center",
    alignItems: "center",
  },

  emptyTitle: {
    marginTop: 16,
    fontSize: 19,
    fontWeight: "900",
    color: "#0F172A",
  },

  emptyText: {
    marginTop: 6,
    fontSize: 13,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 20,
  },

  /* MODAL */

  modalContainer: {
    flex: 1,
    backgroundColor:
      "rgba(2,6,23,0.94)",
    justifyContent: "center",
    alignItems: "center",
  },

  modalCloseArea: {
    ...StyleSheet.absoluteFillObject,
  },

  fullImage: {
    width: "94%",
    height: "78%",
    resizeMode: "contain",
  },

  closeButton: {
    position: "absolute",
    top: 55,
    right: 22,
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor:
      "rgba(255,255,255,0.15)",
    justifyContent: "center",
    alignItems: "center",
  },

});

