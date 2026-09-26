
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods":
    "POST, OPTIONS",
  "Content-Type": "application/json",
};

const GEMINI_MODEL = "gemini-3.5-flash-lite";

const GEMINI_URL =
  `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

const GEMINI_TIMEOUT_MS = 45000;

/*
------------------------------------------------------
TARIFS GEMINI 3.5 FLASH-LITE
------------------------------------------------------

Prix par million de tokens :

INPUT  = 0.30 USD / 1M tokens
OUTPUT = 2.50 USD / 1M tokens
*/

const GEMINI_INPUT_PRICE_PER_MILLION = 0.30;
const GEMINI_OUTPUT_PRICE_PER_MILLION = 2.50;

function jsonResponse(
  body: unknown,
  status = 200
) {
  return new Response(
    JSON.stringify(body),
    {
      status,
      headers: corsHeaders,
    }
  );
}

/*
------------------------------------------------------
CALCUL DU COÛT
------------------------------------------------------
*/

function calculateGeminiCost(
  inputTokens: number,
  outputTokens: number
) {
  const inputCost =
    (inputTokens /
      1_000_000) *
    GEMINI_INPUT_PRICE_PER_MILLION;

  const outputCost =
    (outputTokens /
      1_000_000) *
    GEMINI_OUTPUT_PRICE_PER_MILLION;

  const totalCost =
    inputCost + outputCost;

  return {
    inputCost,
    outputCost,
    totalCost,
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: corsHeaders,
    });
  }

  console.log("================================");
  console.log("=== ANALYZE PRODUCT IMAGE ===");
  console.log("=== GEMINI 3.5 FLASH-LITE ===");
  console.log("================================");

  try {
    const apiKey =
      Deno.env.get("GEMINI_API_KEY");

    if (!apiKey) {
      console.error(
        "GEMINI_API_KEY MANQUANTE"
      );

      return jsonResponse(
        {
          success: false,
          error:
            "GEMINI_API_KEY est absente des secrets Supabase.",
          code:
            "GEMINI_API_KEY_MISSING",
        },
        500
      );
    }

    console.log(
      "GEMINI_API_KEY : présente"
    );

    /*
    ------------------------------------------------------
    1. LIRE LA REQUÊTE
    ------------------------------------------------------
    */

    const body = await req.json();

    const image = body?.image;

    if (
      typeof image !== "string" ||
      !image.startsWith("data:image/")
    ) {
      return jsonResponse(
        {
          success: false,
          error:
            "Image invalide ou absente.",
          code:
            "INVALID_IMAGE",
        },
        400
      );
    }

    console.log(
      "IMAGE REÇUE :",
      image.length,
      "caractères"
    );

    /*
    ------------------------------------------------------
    2. EXTRAIRE MIME TYPE + BASE64
    ------------------------------------------------------
    */

    const match =
      image.match(
        /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/
      );

    if (!match) {
      return jsonResponse(
        {
          success: false,
          error:
            "Format data URL invalide.",
          code:
            "INVALID_DATA_URL",
        },
        400
      );
    }

    const mimeType = match[1];
    const base64Data = match[2];

    console.log(
      "MIME TYPE :",
      mimeType
    );

    console.log(
      "BASE64 :",
      base64Data.length,
      "caractères"
    );

    /*
    ------------------------------------------------------
    3. PROMPT
    ------------------------------------------------------
    */

    const prompt = `
Tu es le système de recherche visuelle de MarketSev.

Analyse l'image et identifie le produit principal visible.

Retourne uniquement un objet JSON contenant :

{
  "query": "nom simple et précis du produit",
  "category": "une catégorie",
  "terms": ["mot1", "mot2", "mot3"]
}

Catégories autorisées :

Téléphones
Mode
Maison
Alimentation
Automobile
Électronique
Beauté
Services
Autres

Règles :

- query doit être court et utile pour rechercher le produit.
- category doit être exactement une des catégories autorisées.
- terms doit contenir plusieurs mots-clés utiles.
- N'invente pas de marque ou de modèle qui n'est pas visible.
- Pour un téléphone, indique la marque et le modèle seulement s'ils sont visibles.
- Pour un vêtement, indique le type de vêtement et les caractéristiques visibles.
- Pour un meuble, utilise Maison.
- Pour un appareil électronique, utilise Électronique.
- Si le produit est difficile à identifier, donne son type général.
`;

    /*
    ------------------------------------------------------
    4. REQUÊTE GEMINI
    ------------------------------------------------------
    */

    const requestBody = {
      contents: [
        {
          parts: [
            {
              text: prompt,
            },
            {
              inline_data: {
                mime_type: mimeType,
                data: base64Data,
              },
            },
          ],
        },
      ],

      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 200,

        responseMimeType:
          "application/json",

        responseSchema: {
          type: "OBJECT",

          properties: {
            query: {
              type: "STRING",
            },

            category: {
              type: "STRING",
              enum: [
                "Téléphones",
                "Mode",
                "Maison",
                "Alimentation",
                "Automobile",
                "Électronique",
                "Beauté",
                "Services",
                "Autres",
              ],
            },

            terms: {
              type: "ARRAY",

              items: {
                type: "STRING",
              },
            },
          },

          required: [
            "query",
            "category",
            "terms",
          ],
        },
      },
    };

    console.log(
      "ENVOI À GEMINI..."
    );

    /*
    ------------------------------------------------------
    5. TIMEOUT
    ------------------------------------------------------
    */

    const controller =
      new AbortController();

    const timeoutId =
      setTimeout(
        () => controller.abort(),
        GEMINI_TIMEOUT_MS
      );

    let geminiResponse: Response;

    try {
      geminiResponse =
        await fetch(
          GEMINI_URL,
          {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json",

              "x-goog-api-key":
                apiKey,
            },

            body: JSON.stringify(
              requestBody
            ),

            signal:
              controller.signal,
          }
        );
    } finally {
      clearTimeout(timeoutId);
    }

    console.log(
      "STATUT GEMINI :",
      geminiResponse.status
    );

    /*
    ------------------------------------------------------
    6. LIRE LA RÉPONSE
    ------------------------------------------------------
    */

    const responseText =
      await geminiResponse.text();

    console.log(
      "TAILLE RÉPONSE GEMINI :",
      responseText.length
    );

    /*
    ------------------------------------------------------
    7. GESTION DES ERREURS GEMINI
    ------------------------------------------------------
    */

    if (!geminiResponse.ok) {
      console.error(
        "ERREUR GEMINI :",
        responseText
      );

      if (
        geminiResponse.status === 429
      ) {
        console.error(
          "QUOTA OU LIMITE GEMINI ATTEINTE"
        );

        return jsonResponse(
          {
            success: false,
            error:
              "La recherche par image est temporairement indisponible. Réessayez plus tard.",
            code:
              "GEMINI_QUOTA_EXCEEDED",
            status: 429,
          },
          429
        );
      }

      if (
        geminiResponse.status === 403
      ) {
        return jsonResponse(
          {
            success: false,
            error:
              "Le service de recherche par image n'est pas autorisé actuellement.",
            code:
              "GEMINI_FORBIDDEN",
            status: 403,
          },
          502
        );
      }

      if (
        geminiResponse.status === 404
      ) {
        return jsonResponse(
          {
            success: false,
            error:
              "Le modèle de recherche visuelle est temporairement indisponible.",
            code:
              "GEMINI_MODEL_NOT_FOUND",
            status: 404,
          },
          502
        );
      }

      if (
        geminiResponse.status === 400
      ) {
        return jsonResponse(
          {
            success: false,
            error:
              "L'image ou la requête envoyée à Gemini est invalide.",
            code:
              "GEMINI_BAD_REQUEST",
            status: 400
          },
          400
        );
      }

      if (
        geminiResponse.status >= 500
      ) {
        return jsonResponse(
          {
            success: false,
            error:
              "Le service de recherche par image rencontre actuellement un problème. Réessayez plus tard.",
            code:
              "GEMINI_SERVER_ERROR",
            status:
              geminiResponse.status,
          },
          502
        );
      }

      return jsonResponse(
        {
          success: false,
          error:
            "Gemini a retourné une erreur.",
          code:
            "GEMINI_ERROR",
          status:
            geminiResponse.status,
        },
        502
      );
    }

    /*
    ------------------------------------------------------
    8. PARSER LA RÉPONSE GEMINI
    ------------------------------------------------------
    */

    let geminiResult: any;

    try {
      geminiResult =
        JSON.parse(responseText);
    } catch (error) {
      console.error(
        "RÉPONSE GEMINI NON JSON :",
        error
      );

      return jsonResponse(
        {
          success: false,
          error:
            "Réponse Gemini invalide.",
          code:
            "GEMINI_INVALID_RESPONSE",
        },
        502
      );
    }

    /*
    ------------------------------------------------------
    9. MESURER LES TOKENS
    ------------------------------------------------------
    */

    const usage =
      geminiResult?.usageMetadata;

    const promptTokenCount =
      Number(
        usage?.promptTokenCount ?? 0
      );

    const candidatesTokenCount =
      Number(
        usage?.candidatesTokenCount ?? 0
      );

    const totalTokenCount =
      Number(
        usage?.totalTokenCount ??
          promptTokenCount +
            candidatesTokenCount
      );

    const cost =
      calculateGeminiCost(
        promptTokenCount,
        candidatesTokenCount
      );

    console.log(
      "================================"
    );

    console.log(
      "=== CONSOMMATION GEMINI ==="
    );

    console.log(
      "TOKENS ENTRÉE :",
      promptTokenCount
    );

    console.log(
      "TOKENS SORTIE :",
      candidatesTokenCount
    );

    console.log(
      "TOKENS TOTAL :",
      totalTokenCount
    );

    console.log(
      "COÛT ENTRÉE :",
      `$${cost.inputCost.toFixed(8)}`
    );

    console.log(
      "COÛT SORTIE :",
      `$${cost.outputCost.toFixed(8)}`
    );

    console.log(
      "COÛT TOTAL ESTIMÉ :",
      `$${cost.totalCost.toFixed(8)}`
    );

    console.log(
      "================================"
    );

    /*
    ------------------------------------------------------
    10. EXTRAIRE LE TEXTE
    ------------------------------------------------------
    */

    const generatedText =
      geminiResult
        ?.candidates?.[0]
        ?.content?.parts?.[0]
        ?.text;

    console.log(
      "TEXTE GEMINI :",
      generatedText
    );

    if (
      typeof generatedText !==
        "string" ||
      !generatedText.trim()
    ) {
      console.error(
        "AUCUN TEXTE GEMINI"
      );

      return jsonResponse(
        {
          success: false,
          error:
            "Gemini n'a retourné aucun résultat exploitable.",
          code:
            "GEMINI_EMPTY_RESULT",
          usage: {
            promptTokens:
              promptTokenCount,
            outputTokens:
              candidatesTokenCount,
            totalTokens:
              totalTokenCount,
            estimatedCostUSD:
              Number(
                cost.totalCost.toFixed(8)
              ),
          },
        },
        502
      );
    }

    /*
    ------------------------------------------------------
    11. PARSER LE JSON
    ------------------------------------------------------
    */

    let parsedResult: any;

    try {
      parsedResult =
        JSON.parse(
          generatedText
        );
    } catch (error) {
      console.error(
        "JSON GEMINI INVALIDE :",
        generatedText
      );

      return jsonResponse(
        {
          success: false,
          error:
            "Impossible de convertir la réponse Gemini.",
          code:
            "GEMINI_INVALID_JSON",
          usage: {
            promptTokens:
              promptTokenCount,
            outputTokens:
              candidatesTokenCount,
            totalTokens:
              totalTokenCount,
            estimatedCostUSD:
              Number(
                cost.totalCost.toFixed(8)
              ),
          },
        },
        502
      );
    }

    /*
    ------------------------------------------------------
    12. NORMALISER
    ------------------------------------------------------
    */

    const query =
      typeof parsedResult?.query ===
      "string"
        ? parsedResult.query.trim()
        : "";

    const category =
      typeof parsedResult?.category ===
      "string"
        ? parsedResult.category.trim()
        : "Autres";

    const terms =
      Array.isArray(
        parsedResult?.terms
      )
        ? parsedResult.terms
            .filter(
              (term: unknown) =>
                typeof term ===
                "string"
            )
            .map(
              (term: string) =>
                term.trim()
            )
            .filter(Boolean)
            .slice(0, 8)
        : [];

    const allowedCategories =
      new Set([
        "Téléphones",
        "Mode",
        "Maison",
        "Alimentation",
        "Automobile",
        "Électronique",
        "Beauté",
        "Services",
        "Autres",
      ]);

    const finalCategory =
      allowedCategories.has(
        category
      )
        ? category
        : "Autres";

    if (!query) {
      return jsonResponse(
        {
          success: false,
          error:
            "Aucun produit identifiable.",
          code:
            "NO_PRODUCT_IDENTIFIED",
          usage: {
            promptTokens:
              promptTokenCount,
            outputTokens:
              candidatesTokenCount,
            totalTokens:
              totalTokenCount,
            estimatedCostUSD:
              Number(
                cost.totalCost.toFixed(8)
              ),
          },
        },
        422
      );
    }

    /*
    ------------------------------------------------------
    13. RÉSULTAT FINAL
    ------------------------------------------------------
    */

    const result = {
      success: true,

      query,

      category:
        finalCategory,

      terms,

      source:
        "visual-search-gemini",

      /*
      --------------------------------------------------
      MESURE DE CONSOMMATION
      --------------------------------------------------
      */

      usage: {
        promptTokens:
          promptTokenCount,

        outputTokens:
          candidatesTokenCount,

        totalTokens:
          totalTokenCount,

        estimatedInputCostUSD:
          Number(
            cost.inputCost.toFixed(8)
          ),

        estimatedOutputCostUSD:
          Number(
            cost.outputCost.toFixed(8)
          ),

        estimatedCostUSD:
          Number(
            cost.totalCost.toFixed(8)
          ),
      },
    };

    console.log(
      "================================"
    );

    console.log(
      "=== ANALYSE GEMINI TERMINÉE ==="
    );

    console.log(
      "QUERY :",
      query
    );

    console.log(
      "CATÉGORIE :",
      finalCategory
    );

    console.log(
      "TERMES :",
      terms
    );

    console.log(
      "COÛT ESTIMÉ :",
      `$${cost.totalCost.toFixed(8)}`
    );

    console.log(
      "================================"
    );

    return jsonResponse(
      result,
      200
    );
  } catch (error) {
    console.error(
      "================================"
    );

    console.error(
      "ERREUR FONCTION GEMINI :",
      error
    );

    console.error(
      "================================"
    );

    if (
      error instanceof Error &&
      error.name === "AbortError"
    ) {
      return jsonResponse(
        {
          success: false,
          error:
            "Gemini n'a pas répondu dans le délai prévu.",
          code:
            "GEMINI_TIMEOUT",
        },
        504
      );
    }

    return jsonResponse(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Erreur interne de la fonction.",
        code:
          "INTERNAL_ERROR",
      },
      500
    );
  }
});

