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
      // continuer vers ancienne clé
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

      const body =
        await req.json();

      const action =
        body?.action;

      const storeId =
        Number(body?.storeId);

      const deviceId =
        String(
          body?.deviceId || ""
        ).trim();

      const expoPushToken =
        String(
          body?.expoPushToken || ""
        ).trim();

      if (
        !deviceId ||
        !Number.isFinite(storeId)
      ) {
        return new Response(
          JSON.stringify({
            success: false,
            message:
              "Données invalides.",
          }),
          {
            status: 400,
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
      SUIVRE
      ========================================================
      */

      if (
        action ===
        "subscribe"
      ) {
        if (!expoPushToken) {
          return new Response(
            JSON.stringify({
              success: false,
              message:
                "Token push manquant.",
            }),
            {
              status: 400,
              headers: {
                ...corsHeaders,
                "Content-Type":
                  "application/json",
              },
            }
          );
        }

        /*
        Vérifier que la boutique existe
        */

        const {
          data: store,
          error:
            storeError,
        } =
          await supabaseAdmin
            .from("stores")
            .select("id")
            .eq("id", storeId)
            .maybeSingle();

        if (
          storeError ||
          !store
        ) {
          return new Response(
            JSON.stringify({
              success: false,
              message:
                "Boutique introuvable.",
            }),
            {
              status: 404,
              headers: {
                ...corsHeaders,
                "Content-Type":
                  "application/json",
              },
            }
          );
        }

        const {
          error,
        } =
          await supabaseAdmin
            .from(
              "store_notification_subscriptions"
            )
            .upsert(
              {
                device_id:
                  deviceId,

                expo_push_token:
                  expoPushToken,

                store_id:
                  storeId,

                enabled: true,

                updated_at:
                  new Date().toISOString(),
              },
              {
                onConflict:
                  "device_id,store_id",
              }
            );

        if (error) {
          console.log(
            "ERREUR UPSERT :",
            error
          );

          return new Response(
            JSON.stringify({
              success: false,
              message:
                "Impossible d'enregistrer l'abonnement.",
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

        return new Response(
          JSON.stringify({
            success: true,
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
      NE PLUS SUIVRE
      ========================================================
      */

      if (
        action ===
        "unsubscribe"
      ) {
        const {
          error,
        } =
          await supabaseAdmin
            .from(
              "store_notification_subscriptions"
            )
            .delete()
            .eq(
              "device_id",
              deviceId
            )
            .eq(
              "store_id",
              storeId
            );

        if (error) {
          return new Response(
            JSON.stringify({
              success: false,
              message:
                "Impossible de supprimer l'abonnement.",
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

        return new Response(
          JSON.stringify({
            success: true,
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

      return new Response(
        JSON.stringify({
          success: false,
          message:
            "Action inconnue.",
        }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            "Content-Type":
              "application/json",
          },
        }
      );
    } catch (error) {
      console.log(
        "ERREUR FUNCTION :",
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