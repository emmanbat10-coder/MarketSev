import { supabase } from "../services/supabase";


// ======================================================
// VÉRIFIER SI UNE BOUTIQUE A UN ABONNEMENT ACTIF
// ======================================================

export async function checkStoreSubscription(
  storeId: number
): Promise<boolean> {

  try {

    console.log(
      "========================================"
    );

    console.log(
      "VÉRIFICATION ABONNEMENT"
    );

    console.log(
      "STORE ID :",
      storeId
    );


    // ==================================================
    // DATE ACTUELLE
    // ==================================================

    const today = new Date();

    const todayString =
      today.toISOString().split("T")[0];


    console.log(
      "DATE AUJOURD'HUI :",
      todayString
    );


    // ==================================================
    // RECHERCHER LES ABONNEMENTS
    //
    // IMPORTANT :
    // NE PAS utiliser maybeSingle()
    //
    // Une boutique peut avoir plusieurs abonnements.
    // ==================================================

    const {
      data,
      error,
    } = await supabase

      .from("subscriptions")

      .select(
        "id, store_id, plan, status, start_date, end_date, amount, currency"
      )

      .eq(
        "store_id",
        storeId
      )

      .order(
        "end_date",
        {
          ascending: false,
        }
      );


    // ==================================================
    // ERREUR SUPABASE
    // ==================================================

    if (error) {

      console.log(
        "ERREUR ABONNEMENT :",
        error
      );

      return false;
    }


    // ==================================================
    // AUCUN ABONNEMENT
    // ==================================================

    if (
      !data ||
      data.length === 0
    ) {

      console.log(
        "AUCUN ABONNEMENT POUR LE STORE :",
        storeId
      );

      return false;
    }


    console.log(
      "NOMBRE D'ABONNEMENTS TROUVÉS :",
      data.length
    );


    console.log(
      "ABONNEMENTS :",
      data
    );


    // ==================================================
    // CHERCHER UN ABONNEMENT ACTIF ET VALIDE
    // ==================================================

    const now =
      new Date();


    const activeSubscription =
      data.find(
        (subscription) => {

          if (
            subscription.status !==
            "active"
          ) {

            return false;
          }


          if (
            !subscription.start_date ||
            !subscription.end_date
          ) {

            return false;
          }


          const startDate =
            new Date(
              subscription.start_date
            );


          const endDate =
            new Date(
              subscription.end_date
            );


          if (
            isNaN(
              startDate.getTime()
            )
          ) {

            return false;
          }


          if (
            isNaN(
              endDate.getTime()
            )
          ) {

            return false;
          }


          // L'abonnement doit avoir commencé

          if (
            startDate > now
          ) {

            return false;
          }


          // L'abonnement ne doit pas être expiré

          if (
            endDate < now
          ) {

            return false;
          }


          return true;
        }
      );


    // ==================================================
    // AUCUN ABONNEMENT ACTIF
    // ==================================================

    if (
      !activeSubscription
    ) {

      console.log(
        "AUCUN ABONNEMENT ACTIF POUR LE STORE :",
        storeId
      );

      return false;
    }


    // ==================================================
    // ABONNEMENT VALIDE
    // ==================================================

    console.log(
      "ABONNEMENT ACTIF TROUVÉ :",
      activeSubscription
    );


    console.log(
      "PLAN :",
      activeSubscription.plan
    );


    console.log(
      "DATE DÉBUT :",
      activeSubscription.start_date
    );


    console.log(
      "DATE FIN :",
      activeSubscription.end_date
    );


    console.log(
      "ABONNEMENT VALIDE"
    );


    console.log(
      "========================================"
    );


    return true;


  } catch (error) {

    console.log(
      "ERREUR CHECK STORE SUBSCRIPTION :",
      error
    );

    return false;
  }
}