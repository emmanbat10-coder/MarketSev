
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// =======================================================
// CORS
// =======================================================

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods":
    "POST, OPTIONS",
};

// =======================================================
// SUPABASE ADMIN
// =======================================================

const supabaseUrl = Deno.env.get("SUPABASE_URL");

const supabaseServiceRoleKey = Deno.env.get(
  "SUPABASE_SERVICE_ROLE_KEY"
);

if (!supabaseUrl || !supabaseServiceRoleKey) {
  throw new Error(
    "Variables SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY manquantes."
  );
}

const supabaseAdmin = createClient(
  supabaseUrl,
  supabaseServiceRoleKey
);

// =======================================================
// TYPES
// =======================================================

type NotificationRow = {
  id: string;
  user_id: string | null;
  title: string;
  message: string;
  type: string | null;
};

type PushTokenRow = {
  id: string;
  user_id: string;
  expo_push_token: string;
  platform: string | null;
};

// =======================================================
// RÉPONSE JSON
// =======================================================

function jsonResponse(
  data: unknown,
  status = 200
): Response {
  return new Response(
    JSON.stringify(data),
    {
      status,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
      },
    }
  );
}

// =======================================================
// ENVOI À EXPO
// =======================================================

async function sendToExpo(
  token: string,
  title: string,
  message: string,
  notificationId: string,
  type: string | null
) {
  const response = await fetch(
    "https://exp.host/--/api/v2/push/send",
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Accept-encoding": "gzip, deflate",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        to: token,
        sound: "default",
        title,
        body: message,
        data: {
          notification_id: notificationId,
          type: type || "info",
        },
        priority: "high",
        channelId: "default",
      }),
    }
  );

  const result = await response.json();

  return {
    success: response.ok,
    result,
  };
}

// =======================================================
// FONCTION PRINCIPALE
// =======================================================

Deno.serve(async (req: Request) => {
  // =====================================================
  // OPTIONS / CORS
  // =====================================================

  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: corsHeaders,
    });
  }

  // =====================================================
  // SEULEMENT POST
  // =====================================================

  if (req.method !== "POST") {
    return jsonResponse(
      {
        error:
          "Méthode non autorisée. Utilisez POST.",
      },
      405
    );
  }

  try {
    // ===================================================
    // 1. RÉCUPÉRER LES DONNÉES
    // ===================================================

    const body = await req.json();

    const notificationId =
      body?.notification_id;

    // ===================================================
    // 2. VÉRIFIER L'ID
    // ===================================================

    if (!notificationId) {
      return jsonResponse(
        {
          error:
            "notification_id est obligatoire.",
        },
        400
      );
    }

    console.log(
      "========================================"
    );

    console.log(
      "🔔 MARKETSEV - ENVOI NOTIFICATION"
    );

    console.log(
      "Notification :",
      notificationId
    );

    console.log(
      "========================================"
    );

    // ===================================================
    // 3. RÉCUPÉRER LA NOTIFICATION
    // ===================================================

    const {
      data: notification,
      error: notificationError,
    } = await supabaseAdmin
      .from("notifications")
      .select(
        "id, user_id, title, message, type"
      )
      .eq("id", notificationId)
      .single<NotificationRow>();

    if (notificationError) {
      console.error(
        "Erreur notification :",
        notificationError
      );

      return jsonResponse(
        {
          error:
            "Notification introuvable.",
          details:
            notificationError.message,
        },
        404
      );
    }

    // ===================================================
    // 4. RÉCUPÉRER LES TOKENS
    // ===================================================

    let tokenQuery = supabaseAdmin
      .from("push_tokens")
      .select(
        "id, user_id, expo_push_token, platform"
      );

    // ===================================================
    // SI notification personnelle
    // ===================================================

    if (notification.user_id) {
      tokenQuery = tokenQuery.eq(
        "user_id",
        notification.user_id
      );
    }

    // ===================================================
    // SI notification globale
    // user_id = null
    // Tous les utilisateurs ayant un token
    // recevront la notification.
    // ===================================================

    const {
      data: tokens,
      error: tokensError,
    } = await tokenQuery;

    if (tokensError) {
      console.error(
        "Erreur récupération tokens :",
        tokensError
      );

      return jsonResponse(
        {
          error:
            "Impossible de récupérer les tokens.",
          details:
            tokensError.message,
        },
        500
      );
    }

    const pushTokens =
      (tokens || []) as PushTokenRow[];

    console.log(
      "Nombre de tokens :",
      pushTokens.length
    );

    // ===================================================
    // 5. AUCUN TOKEN
    // ===================================================

    if (pushTokens.length === 0) {
      return jsonResponse({
        success: true,
        message:
          "Notification trouvée, mais aucun téléphone enregistré.",
        notification_id:
          notification.id,
        sent: 0,
        failed: 0,
      });
    }

    // ===================================================
    // 6. ENVOYER LES NOTIFICATIONS
    // ===================================================

    let sent = 0;
    let failed = 0;

    const results: Array<{
      token: string;
      success: boolean;
      result?: unknown;
      error?: string;
    }> = [];

    for (const tokenRow of pushTokens) {
      try {
        console.log(
          "Envoi vers :",
          tokenRow.expo_push_token
        );

        const result =
          await sendToExpo(
            tokenRow.expo_push_token,
            notification.title,
            notification.message,
            notification.id,
            notification.type
          );

        if (result.success) {
          sent++;

          results.push({
            token:
              tokenRow.expo_push_token,
            success: true,
            result:
              result.result,
          });
        } else {
          failed++;

          results.push({
            token:
              tokenRow.expo_push_token,
            success: false,
            result:
              result.result,
          });
        }
      } catch (error) {
        failed++;

        console.error(
          "Erreur envoi token :",
          error
        );

        results.push({
          token:
            tokenRow.expo_push_token,
          success: false,
          error:
            error instanceof Error
              ? error.message
              : String(error),
        });
      }
    }

    // ===================================================
    // 7. RÉSULTAT
    // ===================================================

    console.log(
      "========================================"
    );

    console.log(
      "✅ ENVOI TERMINÉ"
    );

    console.log(
      "Envoyées :",
      sent
    );

    console.log(
      "Échecs :",
      failed
    );

    console.log(
      "========================================"
    );

    return jsonResponse({
      success: true,
      notification_id:
        notification.id,
      title:
        notification.title,
      sent,
      failed,
      total:
        pushTokens.length,
      results,
    });
  } catch (error) {
    console.error(
      "========================================"
    );

    console.error(
      "❌ ERREUR FONCTION PUSH"
    );

    console.error(error);

    console.error(
      "========================================"
    );

    return jsonResponse(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : String(error),
      },
      500
    );
  }
});

