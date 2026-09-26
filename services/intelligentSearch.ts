
import Fuse from "fuse.js";

import { getRadarCategory } from "./productClassifier";

export type SearchableProduct = {
  id: number | string;
  prix: number;
  nom?: string;
  categorie?: string | null;
  description?: string | null;
  search_text?: string | null;
  shop_name?: string | null;
  city?: string | null;
  commune?: string | null;
  quartier?: string | null;
  store_id?: number | string | null;
  [key: string]: any;
};

export type IntelligentSearchResult = SearchableProduct;

/*
==========================================================
NORMALISATION
==========================================================
*/

function normalizeText(value: unknown): string {
  return String(value ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/*
==========================================================
SYNONYMES
==========================================================
*/

const SYNONYMS: Record<string, string[]> = {
  telephone: [
    "telephone",
    "smartphone",
    "gsm",
    "mobile",
    "portable",
    "iphone",
    "samsung",
    "android",
  ],

  telephones: [
    "telephone",
    "smartphone",
    "gsm",
    "mobile",
    "portable",
    "iphone",
    "samsung",
    "android",
  ],

  smartphone: [
    "telephone",
    "smartphone",
    "gsm",
    "mobile",
    "iphone",
    "samsung",
    "android",
  ],

  gsm: [
    "telephone",
    "smartphone",
    "gsm",
    "mobile",
  ],

  mobile: [
    "telephone",
    "smartphone",
    "gsm",
    "mobile",
  ],

  ordinateur: [
    "ordinateur",
    "pc",
    "laptop",
    "portable",
    "macbook",
    "notebook",
  ],

  ordinateurs: [
    "ordinateur",
    "pc",
    "laptop",
    "portable",
    "macbook",
    "notebook",
  ],

  pc: [
    "ordinateur",
    "pc",
    "laptop",
    "computer",
  ],

  laptop: [
    "ordinateur",
    "pc",
    "laptop",
    "portable",
  ],

  television: [
    "television",
    "tv",
    "smart tv",
    "ecran",
    "tele",
  ],

  tv: [
    "television",
    "tv",
    "smart tv",
    "ecran",
  ],

  vetement: [
    "mode",
    "vetement",
    "habit",
    "robe",
    "chemise",
    "pantalon",
    "jupe",
    "tshirt",
    "pull",
    "veste",
    "tricot",
  ],

  vetements: [
    "mode",
    "vetement",
    "habit",
    "robe",
    "chemise",
    "pantalon",
    "jupe",
    "tshirt",
    "pull",
    "veste",
    "tricot",
  ],

  habit: [
    "mode",
    "vetement",
    "habit",
    "robe",
    "chemise",
    "pantalon",
    "jupe",
    "veste",
    "tricot",
  ],

  mode: [
    "mode",
    "vetement",
    "habit",
    "robe",
    "chemise",
    "pantalon",
    "jupe",
    "chaussure",
    "sac",
    "montre",
    "veste",
    "tricot",
  ],

  veste: [
    "veste",
    "blouson",
    "veston",
    "habit",
    "vetement",
    "mode",
  ],

  vestes: [
    "veste",
    "blouson",
    "veston",
    "habit",
    "vetement",
    "mode",
  ],

  tricot: [
    "tricot",
    "pull",
    "pull-over",
    "vetement",
    "habit",
    "mode",
  ],

  chemise: [
    "chemise",
    "shirt",
    "vetement",
    "habit",
    "mode",
  ],

  chaussure: [
    "chaussure",
    "chaussures",
    "basket",
    "baskets",
    "sandale",
    "sandales",
    "botte",
    "talon",
    "soulier",
  ],

  chaussures: [
    "chaussure",
    "chaussures",
    "basket",
    "baskets",
    "sandale",
    "sandales",
    "botte",
    "talon",
    "soulier",
  ],

  sac: [
    "sac",
    "sacs",
    "sac a main",
    "cartable",
    "sacoche",
    "valise",
  ],

  sacs: [
    "sac",
    "sacs",
    "sac a main",
    "cartable",
    "sacoche",
    "valise",
  ],

  alimentation: [
    "alimentation",
    "nourriture",
    "aliment",
    "boisson",
    "riz",
    "farine",
    "sucre",
    "huile",
    "pain",
    "lait",
  ],

  nourriture: [
    "alimentation",
    "nourriture",
    "aliment",
    "repas",
    "boisson",
  ],

  meuble: [
    "maison",
    "meuble",
    "meubles",
    "salon",
    "chaise",
    "table",
    "lit",
    "armoire",
    "canape",
  ],

  meubles: [
    "maison",
    "meuble",
    "meubles",
    "salon",
    "chaise",
    "table",
    "lit",
    "armoire",
    "canape",
  ],

  voiture: [
    "automobile",
    "voiture",
    "vehicule",
    "auto",
    "moto",
  ],

  voitures: [
    "automobile",
    "voiture",
    "vehicule",
    "auto",
    "moto",
  ],

  cosmetique: [
    "beaute",
    "cosmetique",
    "maquillage",
    "parfum",
    "creme",
    "shampoing",
  ],

  beaute: [
    "beaute",
    "cosmetique",
    "maquillage",
    "parfum",
    "creme",
  ],

  service: [
    "services",
    "service",
    "reparation",
    "couture",
    "coiffure",
    "formation",
    "livraison",
  ],

  services: [
    "services",
    "service",
    "reparation",
    "couture",
    "coiffure",
    "formation",
    "livraison",
  ],
};

/*
==========================================================
ALIAS CATÉGORIES RADAR
==========================================================
*/

const RADAR_CATEGORY_ALIASES: Record<string, string> = {
  telephone: "Téléphones",
  telephones: "Téléphones",
  smartphone: "Téléphones",
  gsm: "Téléphones",
  mobile: "Téléphones",

  ordinateur: "Ordinateurs",
  ordinateurs: "Ordinateurs",
  pc: "Ordinateurs",
  laptop: "Ordinateurs",

  mode: "Mode",
  vetement: "Mode",
  vetements: "Mode",
  habit: "Mode",

  maison: "Maison",
  meuble: "Maison",
  meubles: "Maison",

  alimentation: "Alimentation",
  nourriture: "Alimentation",
  aliment: "Alimentation",

  automobile: "Automobile",
  voiture: "Automobile",
  vehicule: "Automobile",

  electronique: "Électronique",
  electroniques: "Électronique",

  beaute: "Beauté",
  cosmetique: "Beauté",

  service: "Services",
  services: "Services",

  autre: "Autres",
  autres: "Autres",
};

/*
==========================================================
MOTS VIDES
==========================================================
*/

const STOP_WORDS = new Set([
  "de",
  "du",
  "des",
  "le",
  "la",
  "les",
  "un",
  "une",
  "et",
  "ou",
  "a",
  "au",
  "aux",
  "pour",
  "avec",
  "dans",
  "sur",
  "en",
  "est",
  "je",
  "tu",
  "il",
  "elle",
  "ce",
  "ces",
  "que",
  "qui",
  "mon",
  "ma",
  "mes",
  "des",
]);

/*
==========================================================
CONSTRUIRE LE TEXTE COMPLET
==========================================================
*/

export function buildProductSearchText(
  product: SearchableProduct
): string {
  return normalizeText(
    [
      product.nom,
      product.categorie,
      product.description,
      product.search_text,
      product.shop_name,
      product.city,
      product.commune,
      product.quartier,
    ]
      .filter(Boolean)
      .join(" ")
  );
}

/*
==========================================================
MOTS SIGNIFICATIFS DE LA REQUÊTE
==========================================================
*/

function getMeaningfulWords(
  query: string
): string[] {
  return normalizeText(query)
    .split(" ")
    .filter(Boolean)
    .filter(
      (word) =>
        word.length >= 2 &&
        !STOP_WORDS.has(word)
    );
}

/*
==========================================================
TERMES DE RECHERCHE
==========================================================
*/

function getSearchTerms(
  query: string
): string[] {
  const normalizedQuery =
    normalizeText(query);

  const rawWords =
    getMeaningfulWords(query);

  const terms =
    new Set<string>();

  if (normalizedQuery) {
    terms.add(normalizedQuery);
  }

  rawWords.forEach(
    (word) => {

      terms.add(word);

      const synonyms =
        SYNONYMS[word] ?? [];

      synonyms.forEach(
        (synonym) => {

          const normalized =
            normalizeText(
              synonym
            );

          if (normalized) {
            terms.add(
              normalized
            );
          }

        }
      );

    }
  );

  return Array.from(terms);
}

/*
==========================================================
DÉTECTION CATÉGORIE
==========================================================
*/

function detectRadarCategory(
  query: string
): string | null {
  const normalized =
    normalizeText(query);

  if (
    RADAR_CATEGORY_ALIASES[
      normalized
    ]
  ) {
    return (
      RADAR_CATEGORY_ALIASES[
        normalized
      ]
    );
  }

  const words =
    normalized.split(" ");

  for (const word of words) {

    const category =
      RADAR_CATEGORY_ALIASES[
        word
      ];

    if (category) {
      return category;
    }

  }

  return null;
}

/*
==========================================================
TOKENISATION PRODUIT
==========================================================
*/

function getProductWords(
  value: unknown
): string[] {
  return normalizeText(value)
    .split(" ")
    .filter(Boolean);
}

/*
==========================================================
VÉRIFIER UNE CORRESPONDANCE DE MOT
==========================================================
*/

function wordMatches(
  productText: string,
  word: string
): boolean {

  if (
    productText.includes(word)
  ) {
    return true;
  }

  /*
  --------------------------------------------------------
  SINGULIER / PLURIEL SIMPLE
  --------------------------------------------------------
  */

  if (
    word.length > 4 &&
    productText.includes(
      `${word}s`
    )
  ) {
    return true;
  }

  if (
    word.length > 4 &&
    word.endsWith("s") &&
    productText.includes(
      word.slice(0, -1)
    )
  ) {
    return true;
  }

  return false;
}

/*
==========================================================
SCORE DE PERTINENCE
==========================================================
*/

function calculateExtraScore(
  product: SearchableProduct,
  query: string
): number {

  const normalizedQuery =
    normalizeText(query);

  const meaningfulWords =
    getMeaningfulWords(query);

  const name =
    normalizeText(product.nom);

  const category =
    normalizeText(product.categorie);

  const description =
    normalizeText(product.description);

  const searchText =
    normalizeText(product.search_text);

  const fullText =
    buildProductSearchText(product);

  let score = 0;

  /*
  ========================================================
  1. CORRESPONDANCE EXACTE DU NOM
  ========================================================
  */

  if (
    name === normalizedQuery
  ) {
    score += 180;
  }

  /*
  ========================================================
  2. REQUÊTE COMPLÈTE DANS LE NOM
  ========================================================
  */

  if (
    normalizedQuery.length > 0 &&
    name.includes(normalizedQuery)
  ) {
    score += 130;
  }

  /*
  ========================================================
  3. MOTS DE LA REQUÊTE
  ========================================================
  */

  let matchedWords = 0;

  meaningfulWords.forEach(
    (word) => {

      const inName =
        wordMatches(
          name,
          word
        );

      const inCategory =
        wordMatches(
          category,
          word
        );

      const inDescription =
        wordMatches(
          description,
          word
        );

      const inSearchText =
        wordMatches(
          searchText,
          word
        );

      const inFullText =
        wordMatches(
          fullText,
          word
        );

      /*
      ----------------------------------------------------
      NOM = poids très important
      ----------------------------------------------------
      */

      if (inName) {
        score += 70;
        matchedWords += 1;
      }

      /*
      ----------------------------------------------------
      CATÉGORIE = poids important
      ----------------------------------------------------
      */

      if (inCategory) {
        score += 45;
        matchedWords += 1;
      }

      /*
      ----------------------------------------------------
      DESCRIPTION = poids moyen
      ----------------------------------------------------
      */

      if (inDescription) {
        score += 30;
        matchedWords += 1;
      }

      /*
      ----------------------------------------------------
      SEARCH_TEXT = poids faible
      ----------------------------------------------------
      */

      if (
        inSearchText &&
        !inName &&
        !inCategory &&
        !inDescription
      ) {
        score += 12;
        matchedWords += 1;
      }

      /*
      ----------------------------------------------------
      TEXTE GLOBAL
      ----------------------------------------------------
      */

      if (
        inFullText &&
        !inName &&
        !inCategory &&
        !inDescription &&
        !inSearchText
      ) {
        score += 5;
      }

    }
  );

  /*
  ========================================================
  4. POURCENTAGE DE MOTS TROUVÉS
  ========================================================
  */

  if (
    meaningfulWords.length > 0
  ) {

    const uniqueMatched =
      Math.min(
        matchedWords,
        meaningfulWords.length
      );

    const coverage =
      uniqueMatched /
      meaningfulWords.length;

    if (coverage >= 1) {
      score += 100;
    } else if (coverage >= 0.75) {
      score += 60;
    } else if (coverage >= 0.5) {
      score += 25;
    }

  }

  /*
  ========================================================
  5. CATÉGORIE RADAR
  ========================================================
  */

  const radarCategory =
    detectRadarCategory(
      normalizedQuery
    );

  if (radarCategory) {

    try {

      const detectedCategory =
        getRadarCategory(
          product
        );

      if (
        detectedCategory ===
        radarCategory
      ) {
        score += 80;
      }

    } catch (error) {

      console.log(
        "Erreur classification produit :",
        error
      );

    }

  }

  /*
  ========================================================
  6. SYNONYMES
  ========================================================
  */

  meaningfulWords.forEach(
    (word) => {

      const synonyms =
        SYNONYMS[word] ?? [];

      synonyms.forEach(
        (synonym) => {

          const normalizedSynonym =
            normalizeText(
              synonym
            );

          if (
            !normalizedSynonym ||
            normalizedSynonym === word
          ) {
            return;
          }

          /*
          ------------------------------------------------
          Les synonymes sont volontairement faibles.
          Ils ne doivent jamais dominer un vrai match.
          ------------------------------------------------
          */

          if (
            wordMatches(
              name,
              normalizedSynonym
            )
          ) {
            score += 18;
          }

          if (
            wordMatches(
              category,
              normalizedSynonym
            )
          ) {
            score += 10;
          }

        }
      );

    }
  );

  return score;
}

/*
==========================================================
MOTEUR PRINCIPAL
==========================================================
*/

export function intelligentSearch(
  products: SearchableProduct[],
  query: string
): IntelligentSearchResult[] {

  const cleanQuery =
    query.trim();

  if (
    !cleanQuery ||
    products.length === 0
  ) {
    return [];
  }

  /*
  ========================================================
  PRÉPARER LES PRODUITS
  ========================================================
  */

  const preparedProducts =
    products.map(
      (product) => ({
        ...product,

        _search_all:
          buildProductSearchText(
            product
          ),
      })
    );

  /*
  ========================================================
  FUSE
  ========================================================
  */

  const fuse =
    new Fuse(
      preparedProducts,
      {
        includeScore: true,

        /*
        Plus petit = plus strict.
        */

        threshold: 0.38,

        ignoreLocation: true,

        minMatchCharLength: 2,

        keys: [
          {
            name: "nom",
            weight: 1.6,
          },

          {
            name: "categorie",
            weight: 1.15,
          },

          {
            name: "description",
            weight: 0.8,
          },

          {
            name: "search_text",
            weight: 0.55,
          },

          {
            name: "_search_all",
            weight: 0.45,
          },

          {
            name: "shop_name",
            weight: 0.2,
          },

          {
            name: "city",
            weight: 0.1,
          },

          {
            name: "commune",
            weight: 0.1,
          },

          {
            name: "quartier",
            weight: 0.1,
          },
        ],
      }
    );

  /*
  ========================================================
  RÉSULTATS FUSE PRINCIPAUX
  ========================================================
  */

  const mainResults =
    fuse.search(
      cleanQuery
    );

  /*
  ========================================================
  MAP DES CANDIDATS
  ========================================================
  */

  const allMatches =
    new Map<
      string,
      {
        product: SearchableProduct;
        fuzzyScore: number;
      }
    >();

  mainResults.forEach(
    (result) => {

      const key =
        String(
          result.item.id
        );

      allMatches.set(
        key,
        {
          product:
            result.item,

          fuzzyScore:
            result.score ?? 1,
        }
      );

    }
  );

  /*
  ========================================================
  RECHERCHE PAR MOTS
  ========================================================
  */

  const meaningfulWords =
    getMeaningfulWords(
      cleanQuery
    );

  meaningfulWords.forEach(
    (word) => {

      const results =
        fuse.search(word);

      results.forEach(
        (result) => {

          /*
          ----------------------------------------------
          On n'ajoute que les résultats relativement
          proches. Les correspondances trop faibles
          restent ignorées.
          ----------------------------------------------
          */

          if (
            (result.score ?? 1) >
            0.45
          ) {
            return;
          }

          const key =
            String(
              result.item.id
            );

          const current =
            allMatches.get(
              key
            );

          const currentScore =
            current?.fuzzyScore ??
            1;

          allMatches.set(
            key,
            {
              product:
                result.item,

              fuzzyScore:
                Math.min(
                  currentScore,
                  result.score ?? 1
                ),
            }
          );

        }
      );

    }
  );

  /*
  ========================================================
  SYNONYMES
  ========================================================
  */

  const searchTerms =
    getSearchTerms(
      cleanQuery
    );

  searchTerms.forEach(
    (term) => {

      const normalizedTerm =
        normalizeText(term);

      if (
        normalizedTerm ===
        normalizeText(
          cleanQuery
        )
      ) {
        return;
      }

      /*
      ----------------------------------------------------
      IMPORTANT :
      les synonymes sont utilisés uniquement pour
      découvrir des candidats, pas pour leur donner
      automatiquement une bonne note.
      ----------------------------------------------------
      */

      const results =
        fuse.search(
          normalizedTerm
        );

      results.forEach(
        (result) => {

          if (
            (result.score ?? 1) >
            0.32
          ) {
            return;
          }

          const key =
            String(
              result.item.id
            );

          const current =
            allMatches.get(
              key
            );

          const currentScore =
            current?.fuzzyScore ??
            1;

          allMatches.set(
            key,
            {
              product:
                result.item,

              fuzzyScore:
                Math.min(
                  currentScore,
                  result.score ?? 1
                ),
            }
          );

        }
      );

    }
  );

  /*
  ========================================================
  PRODUITS DE LA MÊME CATÉGORIE
  ========================================================
  */

  const detectedCategory =
    detectRadarCategory(
      cleanQuery
    );

  if (detectedCategory) {

    products.forEach(
      (product) => {

        try {

          const productCategory =
            getRadarCategory(
              product
            );

          if (
            productCategory ===
            detectedCategory
          ) {

            const key =
              String(
                product.id
              );

            const current =
              allMatches.get(
                key
              );

            allMatches.set(
              key,
              {
                product,

                fuzzyScore:
                  current?.fuzzyScore ??
                  0.7,
              }
            );

          }

        } catch (error) {

          console.log(
            "Erreur classification recherche :",
            error
          );

        }

      }
    );

  }

  /*
  ========================================================
  CALCUL FINAL
  ========================================================
  */

  const ranked =
    Array.from(
      allMatches.values()
    )
      .map(
        ({
          product,
          fuzzyScore,
        }) => {

          const extraScore =
            calculateExtraScore(
              product,
              cleanQuery
            );

          /*
          ----------------------------------------------
          Bonus Fuse
          ----------------------------------------------
          */

          const fuzzyBonus =
            (1 - fuzzyScore) *
            45;

          const finalScore =
            extraScore +
            fuzzyBonus;

          return {
            product,
            finalScore,
            fuzzyScore,
          };

        }
      )
      /*
      ==================================================
      FILTRE DE PERTINENCE
      ==================================================
      */

      .filter(
        (item) => {

          /*
          ------------------------------------------------
          Aucun vrai match textuel :
          on refuse le produit.
          ------------------------------------------------
          */

          if (
            item.finalScore < 45
          ) {
            return false;
          }

          return true;

        }
      )

      /*
      ==================================================
      TRI
      ==================================================
      */

      .sort(
        (a, b) =>
          b.finalScore -
          a.finalScore
      );

  /*
  ========================================================
  LOG DEBUG
  ========================================================
  */

  console.log(
    "=== CLASSEMENT RECHERCHE ==="
  );

  ranked.forEach(
    (item, index) => {

      console.log(
        `${index + 1}. ${item.product.nom} | score=${item.finalScore.toFixed(1)}`
      );

    }
  );

  console.log(
    "============================"
  );

  /*
  ========================================================
  RETOUR
  ========================================================
  */

  return ranked.map(
    (item) =>
      item.product
  );
}

