
/**
 * 🧠 MARKETSEV — MOTEUR INTELLIGENT DE CLASSIFICATION
 *
 * Le moteur analyse :
 * - la catégorie du produit
 * - le nom du produit
 * - la description
 *
 * Il retourne :
 * - une grande catégorie
 * - une sous-catégorie
 * - un score
 *
 * Les données originales du produit ne sont jamais modifiées.
 */

export type RadarCategory =
  | "Téléphones"
  | "Mode"
  | "Maison"
  | "Alimentation"
  | "Automobile"
  | "Électronique"
  | "Beauté"
  | "Services"
  | "Autres";

export type ProductClassification = {
  category: RadarCategory;
  subcategory: string | null;
  score: number;
};

type ProductInput = {
  categorie?: string | null;
  nom?: string | null;
  description?: string | null;
};

/* =========================================================
   NORMALISATION
========================================================= */

function normalizeText(value: string | null | undefined): string {
  return (value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/* =========================================================
   MOTS-CLÉS
========================================================= */

const CATEGORY_KEYWORDS: Record<
  RadarCategory,
  string[]
> = {
  "Téléphones": [
    "telephone",
    "telephones",
    "smartphone",
    "smartphones",
    "phone",
    "portable",
    "iphone",
    "ipad",
    "samsung galaxy",
    "tecno",
    "infinix",
    "itel",
    "xiaomi",
    "redmi",
    "oppo",
    "huawei",
    "oneplus",
    "pixel",
    "android",
  ],

  Mode: [
    "mode",
    "vetement",
    "vetements",
    "habit",
    "habits",
    "habillement",
    "robe",
    "jupe",
    "pantalon",
    "chemise",
    "tshirt",
    "t shirt",
    "tee shirt",
    "pull",
    "veste",
    "manteau",
    "costume",
    "short",
    "jean",
    "blouse",
    "uniforme",
    "tenue",
    "chaussure",
    "chaussures",
    "soulier",
    "souliers",
    "sandale",
    "sandales",
    "basket",
    "baskets",
    "sac",
    "sacs",
    "sac a main",
    "montre",
    "montres",
  ],

  Maison: [
    "maison",
    "meuble",
    "meubles",
    "salon",
    "canape",
    "fauteuil",
    "chaise",
    "chaises",
    "table",
    "tables",
    "lit",
    "lits",
    "matelas",
    "armoire",
    "commode",
    "bureau",
    "etagere",
    "bibliotheque",
    "decoration",
    "decor",
    "rideau",
    "rideaux",
    "tapis",
    "cuisine",
    "vaisselle",
    "assiette",
    "verre",
    "casserole",
    "poele",
    "ustensile",
    "lampe",
    "ampoule",
  ],

  Alimentation: [
    "aliment",
    "alimentation",
    "nourriture",
    "nourritures",
    "repas",
    "restaurant",
    "restaurants",
    "manger",
    "boisson",
    "boissons",
    "eau",
    "jus",
    "soda",
    "pain",
    "riz",
    "farine",
    "sucre",
    "sel",
    "huile",
    "viande",
    "poisson",
    "poulet",
    "oeuf",
    "oeufs",
    "legume",
    "legumes",
    "fruit",
    "fruits",
    "lait",
    "fromage",
    "gateau",
    "gateaux",
    "biscuit",
    "biscuits",
  ],

  Automobile: [
    "automobile",
    "voiture",
    "voitures",
    "auto",
    "moto",
    "motos",
    "motocyclette",
    "vehicule",
    "vehicules",
    "camion",
    "camions",
    "bus",
    "taxi",
    "pneu",
    "pneus",
    "moteur",
    "moteurs",
    "frein",
    "freins",
    "huile moteur",
    "garage",
    "piece auto",
    "pieces auto",
    "accessoire auto",
    "accessoires auto",
    "batterie voiture",
  ],

  Électronique: [
    "electronique",
    "ordinateur",
    "ordinateurs",
    "laptop",
    "pc",
    "macbook",
    "tablette",
    "tablettes",
    "television",
    "televisions",
    "tv",
    "ecran",
    "moniteur",
    "clavier",
    "souris",
    "imprimante",
    "imprimantes",
    "camera",
    "appareil photo",
    "projecteur",
    "projecteur",
    "console",
    "playstation",
    "xbox",
    "nintendo",
    "chargeur",
    "chargeurs",
    "cable",
    "cables",
    "ecouteur",
    "ecouteurs",
    "casque",
    "haut parleur",
    "enceinte",
    "microphone",
    "micro",
    "routeur",
    "wifi",
    "modem",
  ],

  Beauté: [
    "beaute",
    "cosmetique",
    "cosmetiques",
    "maquillage",
    "parfum",
    "parfums",
    "creme",
    "cremes",
    "lotion",
    "shampoing",
    "shampooing",
    "savon",
    "gel",
    "cheveux",
    "coiffure",
    "coiffeur",
    "coiffeuse",
    "barbier",
    "ongle",
    "ongles",
    "manucure",
    "pedicure",
    "rouge a levres",
    "fond de teint",
    "mascara",
  ],

  Services: [
    "service",
    "services",
    "reparation",
    "reparations",
    "reparer",
    "maintenance",
    "couture",
    "tailleur",
    "photographie",
    "photographe",
    "impression",
    "imprimerie",
    "formation",
    "cours",
    "enseignement",
    "education",
    "transport",
    "livraison",
    "nettoyage",
    "menage",
    "location",
    "location voiture",
    "coaching",
    "consultation",
    "consultant",
    "informatique",
    "developpeur",
    "internet",
  ],

  Autres: [],
};

/* =========================================================
   SOUS-CATÉGORIES MODE
========================================================= */

const MODE_SUBCATEGORIES = {
  Femme: [
    "femme",
    "femmes",
    "dame",
    "dames",
    "fille",
    "filles",
    "robe",
    "jupe",
    "blouse",
    "soutien gorge",
  ],

  Homme: [
    "homme",
    "hommes",
    "masculin",
    "garcon",
    "garcons",
    "chemise",
    "costume",
    "cravate",
    "pantalon homme",
  ],

  Enfant: [
    "enfant",
    "enfants",
    "bebe",
    "bebes",
    "garcon",
    "garcons",
    "fille",
    "filles",
    "adolescent",
    "adolescente",
    "scolaire",
  ],

  Chaussures: [
    "chaussure",
    "chaussures",
    "soulier",
    "souliers",
    "sandale",
    "sandales",
    "basket",
    "baskets",
    "botte",
    "bottes",
  ],

  Sacs: [
    "sac",
    "sacs",
    "sac a main",
    "sac a dos",
    "cartable",
    "valise",
  ],

  Montres: [
    "montre",
    "montres",
    "watch",
  ],
};

/* =========================================================
   UTILITAIRES
========================================================= */

function containsKeyword(
  text: string,
  keyword: string
): boolean {
  const normalizedKeyword = normalizeText(keyword);

  if (!normalizedKeyword) {
    return false;
  }

  return text.includes(normalizedKeyword);
}

function countMatches(
  text: string,
  keywords: string[]
): number {
  let count = 0;

  for (const keyword of keywords) {
    if (containsKeyword(text, keyword)) {
      count++;
    }
  }

  return count;
}

/* =========================================================
   CLASSIFICATION
========================================================= */

export function classifyProduct(
  product: ProductInput
): ProductClassification {
  const categorie = normalizeText(product.categorie);
  const nom = normalizeText(product.nom);
  const description = normalizeText(
    product.description
  );

  /*
   * On donne plus d'importance à la catégorie,
   * mais le nom et la description peuvent corriger
   * ou compléter cette information.
   */

  const scores: Record<RadarCategory, number> = {
    Téléphones: 0,
    Mode: 0,
    Maison: 0,
    Alimentation: 0,
    Automobile: 0,
    Électronique: 0,
    Beauté: 0,
    Services: 0,
    Autres: 0,
  };

  for (const category of Object.keys(
    CATEGORY_KEYWORDS
  ) as RadarCategory[]) {
    const keywords = CATEGORY_KEYWORDS[category];

    if (category === "Autres") {
      continue;
    }

    // -------------------------------------------------------
    // Catégorie du vendeur
    // -------------------------------------------------------

    const categoryMatches = countMatches(
      categorie,
      keywords
    );

    scores[category] += categoryMatches * 6;

    // Correspondance directe de la catégorie
    if (
      keywords.some((keyword) =>
        containsKeyword(categorie, keyword)
      )
    ) {
      scores[category] += 8;
    }

    // -------------------------------------------------------
    // Nom du produit
    // -------------------------------------------------------

    const nameMatches = countMatches(
      nom,
      keywords
    );

    scores[category] += nameMatches * 5;

    // -------------------------------------------------------
    // Description
    // -------------------------------------------------------

    const descriptionMatches = countMatches(
      description,
      keywords
    );

    scores[category] += descriptionMatches * 2;
  }

  /*
   * Cas spécial :
   *
   * Une catégorie comme "Mode femme" contient déjà
   * des informations très fortes sur la grande catégorie.
   */

  if (
    categorie.includes("mode") ||
    categorie.includes("vetement") ||
    categorie.includes("habit") ||
    categorie.includes("habillement")
  ) {
    scores.Mode += 15;
  }

  /*
   * Si le nom contient un vêtement évident,
   * on renforce Mode.
   */

  const obviousModeWords = [
    "robe",
    "jupe",
    "chemise",
    "pantalon",
    "tshirt",
    "t shirt",
    "vetement",
    "habit",
    "chaussure",
    "soulier",
    "sandale",
    "basket",
    "costume",
    "veste",
  ];

  if (
    obviousModeWords.some((word) =>
      containsKeyword(nom, word)
    )
  ) {
    scores.Mode += 10;
  }

  /*
   * Si aucun signal sérieux n'existe,
   * le produit reste dans Autres.
   */

  const sortedCategories = (
    Object.entries(scores) as [
      RadarCategory,
      number
    ][]
  ).sort((a, b) => b[1] - a[1]);

  const [bestCategory, bestScore] =
    sortedCategories[0];

  if (bestScore <= 0) {
    return {
      category: "Autres",
      subcategory: null,
      score: 0,
    };
  }

  let subcategory: string | null = null;

  /*
   * ---------------------------------------------------------
   * SOUS-CATÉGORIE MODE
   * ---------------------------------------------------------
   */

  if (bestCategory === "Mode") {
    const modeText =
      `${categorie} ${nom} ${description}`;

    const subcategoryScores: Record<
      string,
      number
    > = {
      Femme: 0,
      Homme: 0,
      Enfant: 0,
      Chaussures: 0,
      Sacs: 0,
      Montres: 0,
    };

    for (const [
      subcategoryName,
      keywords,
    ] of Object.entries(
      MODE_SUBCATEGORIES
    )) {
      for (const keyword of keywords) {
        if (
          containsKeyword(
            modeText,
            keyword
          )
        ) {
          subcategoryScores[
            subcategoryName
          ] += 1;
        }
      }
    }

    const bestSubcategory =
      (
        Object.entries(
          subcategoryScores
        ) as [string, number][]
      ).sort(
        (a, b) => b[1] - a[1]
      )[0];

    if (bestSubcategory[1] > 0) {
      subcategory = bestSubcategory[0];
    }
  }

  return {
    category: bestCategory,
    subcategory,
    score: bestScore,
  };
}

/* =========================================================
   RACCOURCI POUR LE RADAR
========================================================= */

export function getRadarCategory(
  product: ProductInput
): RadarCategory {
  return classifyProduct(product).category;
}

/* =========================================================
   TEST / DEBUG
========================================================= */

export function debugClassifyProduct(
  product: ProductInput
) {
  const result = classifyProduct(product);

  console.log(
    "🧠 MARKETSEV CLASSIFICATION",
    {
      produit: product.nom,
      categorieOriginale: product.categorie,
      classification: result,
    }
  );

  return result;
}

