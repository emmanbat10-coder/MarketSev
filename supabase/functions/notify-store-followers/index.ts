import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

function getServiceRoleKey(): string {
  const secretKeys =
    Deno.env.get(
      "SUPABASE_SECRET_KEYS"
    );

  if (secretKeys) {
    try {
      const parsed =
        JSON.parse(secretKeys);

      if (parsed?.default) {
        return parsed.default;
      }
    } catch {
      // fallback
    }
  }

  const legacyKey =
    Deno.env.get(
      "SUPABASE_SERVICE_ROLE_KEY"
    );

  if (!legacyKey) {
    throw new Error(
      "Clé Supabase serveur introuvable."
    );
  }

  return legacyKey;
}

type WebhookPayload = {
  type:
    | "INSERT"
    | "UPDATE"
    | "DELETE";

  table: string;

  schema: string;

  record: Record<
    string,
    unknown
  > | null;

  old_record:
    | Record<
        string,
        unknown
      >
    | null;
};

type PushMessage = {
  to: string;
  sound: "default";
  title: string;
  body: string;
  data: {
    type: string;
    productId: string;
    storeId: string;
  };
};

Deno.serve(
  async (req: Request) => {
    if (
      req.method ===
      "OPTIONS"
    ) {
      return new Response(
        "ok",
        {
          headers:
            corsHeaders,
        }
      );
    }

    try {
      const supabaseUrl =
        Deno.env.get(
          "SUPABASE_URL"
        );

      if (!supabaseUrl) {
        throw new Error(
          "SUPABASE_URL introuvable."
        );
      }

      const serviceRoleKey =
        getServiceRoleKey();

      const supabaseAdmin =
        createClient(
          supabaseUrl,
          serviceRoleKey
        );

      const payload =
        (await req.json()) as WebhookPayload;

      console.log(
        "WEBHOOK PRODUIT :",
        payload
      );

      if (
        payload.type !==
          "INSERT" ||
        payload.table !==
          "products" ||
        !payload.record
      ) {
        return new Response(
          JSON.stringify({
            success: true,
            ignored: true,
          }),
          {
            status: 200,
            headers: {
              ...corsHeaders,
              "Content-Type":
                "application/json",
            },
          }
        );
      }

      const product =
        payload.record;

      const storeId =
        Number(
          product.store_id
        );

      const productId =
        String(
          product.id
        );

      const productName =
        String(
          product.nom ||
            "Nouveau produit"
        );

      if (
        !Number.isFinite(
          storeId
        )
      ) {
        return new Response(
          JSON.stringify({
            success: true,
            ignored: true,
            reason:
              "store_id manquant",
          }),
          {
            status: 200,
            headers: {
              ...corsHeaders,
              "Content-Type":
                "application/json",
            },
          }
        );
      }

      /*
      ========================================================
      RÉCUPÉRER LA BOUTIQUE
      ========================================================
      */

      const {
        data: store,
        error:
          storeError,
      } =
        await supabaseAdmin
          .from("stores")
          .select(
            "id, nom_boutique"
          )
          .eq(
            "id",
            storeId
          )
          .maybeSingle();

      if (storeError) {
        throw storeError;
      }

      if (!store) {
        return new Response(
          JSON.stringify({
            success: true,
            ignored: true,
            reason:
              "boutique introuvable",
          }),
          {
            status: 200,
            headers: {
              ...corsHeaders,
              "Content-Type":
                "application/json",
            },
          }
        );
      }

      const storeName =
        String(
          store.nom_boutique ||
            "Une boutique"
        );

      /*
      ========================================================
      RÉCUPÉRER LES APPAREILS
      ========================================================
      */

      const {
        data:
          subscriptions,
        error:
          subscriptionsError,
      } =
        await supabaseAdmin
          .from(
            "store_notification_subscriptions"
          )
          .select(
            "id, expo_push_token"
          )
          .eq(
            "store_id",
            storeId
          )
          .eq(
            "enabled",
            true
          );

      if (
        subscriptionsError
      ) {
        throw subscriptionsError;
      }

      if (
        !subscriptions ||
        subscriptions.length === 0
      ) {
        console.log(
          "Aucun abonné pour cette boutique."
        );

        return new Response(
          JSON.stringify({
            success: true,
            sent: 0,
          }),
          {
            status: 200,
            headers: {
              ...corsHeaders,
              "Content-Type":
                "application/json",
            },
          }
        );
      }

      /*
      ========================================================
      CRÉER LES MESSAGES
      ========================================================
      */

      const messages: PushMessage[] =
        subscriptions
          .map(
            (
              subscription
            ) => {
              const token =
                String(
                  subscription.expo_push_token ||
                    ""
                ).trim();

              if (!token) {
                return null;
              }

              return {
                to: token,

                sound:
                  "default",

                title:
                  `🆕 ${storeName}`,

                body:
                  `${productName} vient d'être ajouté.`,

                data: {
                  type:
                    "new_product",
                  productId:
                    productId,
                  storeId:
                    String(
                      storeId
                    ),
                },
              };
            }
          )
          .filter(
            (
              item
            ): item is PushMessage =>
              item !== null
          );

      /*
      ========================================================
      ENVOI PAR LOTS DE 100
      ========================================================
      */

      let sent = 0;

      for (
        let i = 0;
        i < messages.length;
        i += 100
      ) {
        const batch =
          messages.slice(
            i,
            i + 100
          );

        const response =
          await fetch(
            "https://exp.host/--/api/v2/push/send",
            {
              method:
                "POST",

              headers: {
                "Content-Type":
                  "application/json",
              },

              body:
                JSON.stringify(
                  batch
                ),
            }
          );

        const result =
          await response.json();

        console.log(
          "RÉSULTAT EXPO PUSH :",
          result
        );

        if (
          response.ok
        ) {
          sent +=
            batch.length;
        }

        /*
        ======================================================
        NETTOYER LES TOKENS INVALIDES
        ======================================================
        */

        const tickets =
          Array.isArray(
            result?.data
          )
            ? result.data
            : [];

        for (
          let index = 0;
          index <
            tickets.length;
          index++
        ) {
          const ticket =
            tickets[index];

          if (
            ticket?.status ===
              "error" &&
            ticket?.details
              ?.error ===
              "DeviceNotRegistered"
          ) {
            const badToken =
              batch[index]?.to;

            if (
              badToken
            ) {
              await supabaseAdmin
                .from(
                  "store_notification_subscriptions"
                )
                .delete()
                .eq(
                  "expo_push_token",
                  badToken
                );

              console.log(
                "Token supprimé :",
                badToken
              );
            }
          }
        }
      }

      return new Response(
        JSON.stringify({
          success: true,
          sent,
          totalSubscribers:
            subscriptions.length,
          productId,
          storeId,
        }),
        {
          status: 200,
          headers: {
            ...corsHeaders,
            "Content-Type":
              "application/json",
          },
        }
      );
    } catch (error) {
      console.log(
        "ERREUR NOTIFICATION PRODUIT :",
        error
      );

      return new Response(
        JSON.stringify({
          success: false,
          message:
            error instanceof Error
              ? error.message
              : "Erreur serveur.",
        }),
        {
          status: 500,
          headers: {
            ...corsHeaders,
            "Content-Type":
              "application/json",
          },
        }
      );
    }
  }
);