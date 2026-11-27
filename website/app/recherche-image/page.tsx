"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Camera,
  Image as ImageIcon,
  Search,
  Loader2,
  Sparkles,
  X,
  Store,
} from "lucide-react";
import { supabase } from "../../lib/supabase";

type SearchResult = {
  category?: string;
  query?: string;
  terms?: string[];
};

type Product = {
  id: number;
  nom: string | null;
  prix: number | null;
  prix_cdf: string | null;
  monnaie: string | null;
  categorie: string | null;
  description: string | null;
  image1: string | null;
  store_id: number | null;
  shop_name: string | null;
};

function formatPrice(product: Product) {
  if (product.monnaie === "CDF" && product.prix_cdf) {
    return `${Number(product.prix_cdf).toLocaleString("fr-FR")} FC`;
  }

  if (product.prix != null) {
    return `$${Number(product.prix).toLocaleString("fr-FR")}`;
  }

  if (product.prix_cdf) {
    return `${Number(product.prix_cdf).toLocaleString("fr-FR")} FC`;
  }

  return "Prix non indiqué";
}

export default function ImageSearchPage() {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [preview, setPreview] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  const [analysis, setAnalysis] = useState<SearchResult | null>(null);
  const [products, setProducts] = useState<Product[]>([]);

  async function fileToBase64(file: File) {
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = () => {
        const result = reader.result;

        if (typeof result !== "string") {
          reject(new Error("Impossible de lire l'image."));
          return;
        }

        resolve(result);
      };

      reader.onerror = () => {
        reject(new Error("Impossible de lire l'image."));
      };

      reader.readAsDataURL(file);
    });
  }

  async function handleFile(file: File) {
    setError("");
    setAnalysis(null);
    setProducts([]);

    if (!file.type.startsWith("image/")) {
      setError("Veuillez sélectionner une image.");
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);

    setSearching(true);

    try {
      const base64 = await fileToBase64(file);

      const { data, error: functionError } =
        await supabase.functions.invoke("analyze-product-image", {
          body: {
            image: base64,
          },
        });

      if (functionError) {
        console.error(
          "Erreur analyse image :",
          functionError
        );
        throw new Error(
          "L'analyse de l'image a échoué."
        );
      }

      const result: SearchResult = {
        category: data?.category || "",
        query: data?.query || "",
        terms: Array.isArray(data?.terms)
          ? data.terms
          : [],
      };

      setAnalysis(result);

      const searchTerms = [
        result.query,
        ...(result.terms || []),
        result.category,
      ]
        .filter(Boolean)
        .join(" ");

      if (!searchTerms.trim()) {
        return;
      }

      const pattern = `%${searchTerms.trim()}%`;

      const { data: foundProducts, error: searchError } =
        await supabase
          .from("products")
          .select(`
            id,
            nom,
            prix,
            prix_cdf,
            monnaie,
            categorie,
            description,
            image1,
            store_id,
            shop_name
          `)
          .eq("disponible", true)
          .eq("status", "active")
          .or(
            `nom.ilike.${pattern},categorie.ilike.${pattern},description.ilike.${pattern},shop_name.ilike.${pattern}`
          )
          .limit(20);

      if (searchError) {
        console.error(
          "Erreur recherche produits :",
          searchError
        );
        throw new Error(
          "Impossible de rechercher les produits correspondants."
        );
      }

      setProducts(foundProducts || []);
    } catch (err: any) {
      console.error(err);
      setError(
        err?.message ||
          "Une erreur est survenue pendant la recherche."
      );
    } finally {
      setSearching(false);
    }
  }

  function handleInputChange(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    if (file) {
      handleFile(file);
    }

    event.target.value = "";
  }

  function clearSearch() {
    setPreview(null);
    setAnalysis(null);
    setProducts([]);
    setError("");
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      {/* HEADER */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-5 sm:px-6">
          <Link
            href="/"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 transition hover:bg-slate-200"
          >
            <ArrowLeft size={20} />
          </Link>

          <div>
            <p className="text-sm font-bold tracking-[0.25em] text-green-600">
              MARCHIVA
            </p>
            <h1 className="text-xl font-bold sm:text-2xl">
              Trouver ce produit
            </h1>
          </div>
        </div>
      </header>

      {/* MAIN */}
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
        <section className="mx-auto max-w-3xl text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-green-100 text-green-600">
            <Sparkles size={38} />
          </div>

          <h2 className="mt-6 text-3xl font-black sm:text-4xl">
            Trouvez un produit avec une photo
          </h2>

          <p className="mx-auto mt-3 max-w-xl text-slate-500">
            Prenez une photo ou choisissez une image. MARCHIVA
            analyse automatiquement le produit et recherche des
            produits similaires disponibles.
          </p>
        </section>

        {/* UPLOAD AREA */}
        <section className="mx-auto mt-10 max-w-3xl">
          {!preview ? (
            <div
              onClick={() => inputRef.current?.click()}
              className="cursor-pointer rounded-3xl border-2 border-dashed border-slate-300 bg-white p-8 text-center transition hover:border-green-400 hover:bg-green-50/30 sm:p-14"
            >
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-slate-100">
                <ImageIcon
                  size={38}
                  className="text-slate-500"
                />
              </div>

              <h3 className="mt-6 text-xl font-bold">
                Ajoutez une photo
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                PNG, JPG, WEBP ou autre image compatible
              </p>

              <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                <button
                  type="button"
                  className="flex items-center justify-center gap-2 rounded-xl bg-green-500 px-6 py-3 font-bold text-white transition hover:bg-green-600"
                >
                  <ImageIcon size={19} />
                  Choisir une image
                </button>

                <button
                  type="button"
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 font-bold transition hover:bg-slate-50"
                >
                  <Camera size={19} />
                  Prendre une photo
                </button>
              </div>
            </div>
          ) : (
            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
              <div className="relative">
                <img
                  src={preview}
                  alt="Image sélectionnée"
                  className="max-h-[500px] w-full object-contain bg-slate-100"
                />

                <button
                  onClick={clearSearch}
                  className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur transition hover:bg-black/80"
                >
                  <X size={20} />
                </button>
              </div>

              {searching && (
                <div className="flex items-center justify-center gap-3 p-6 text-green-600">
                  <Loader2
                    className="animate-spin"
                    size={22}
                  />
                  <span className="font-semibold">
                    Analyse de votre image...
                  </span>
                </div>
              )}
            </div>
          )}

          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleInputChange}
          />

          {error && (
            <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
              {error}
            </div>
          )}
        </section>

        {/* ANALYSIS */}
        {analysis && (
          <section className="mx-auto mt-8 max-w-3xl rounded-3xl border border-green-200 bg-green-50 p-6">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-green-500 text-white">
                <Sparkles size={24} />
              </div>

              <div className="min-w-0">
                <p className="text-sm font-semibold text-green-700">
                  Analyse MARCHIVA
                </p>

                <h3 className="mt-1 text-xl font-black text-slate-900">
                  {analysis.query || "Produit identifié"}
                </h3>

                {analysis.category && (
                  <p className="mt-1 text-sm text-slate-600">
                    Catégorie :{" "}
                    <strong>{analysis.category}</strong>
                  </p>
                )}

                {analysis.terms &&
                  analysis.terms.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {analysis.terms.map((term) => (
                        <span
                          key={term}
                          className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600"
                        >
                          {term}
                        </span>
                      ))}
                    </div>
                  )}
              </div>
            </div>
          </section>
        )}

        {/* RESULTS */}
        {analysis && (
          <section className="mt-10">
            <div className="mb-5 flex items-end justify-between">
              <div>
                <h3 className="text-2xl font-black">
                  Produits similaires
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  {products.length > 0
                    ? `${products.length} produit(s) trouvé(s)`
                    : "Aucun produit correspondant pour le moment."}
                </p>
              </div>

              <Link
                href="/produits"
                className="hidden text-sm font-bold text-green-600 hover:underline sm:block"
              >
                Tous les produits
              </Link>
            </div>

            {products.length === 0 ? (
              <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center">
                <Search
                  className="mx-auto mb-4 text-slate-400"
                  size={38}
                />

                <h4 className="font-bold">
                  Aucun résultat trouvé
                </h4>

                <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
                  Essayez une autre photo ou consultez directement
                  tous les produits disponibles sur MARCHIVA.
                </p>

                <Link
                  href="/produits"
                  className="mt-6 inline-flex rounded-xl bg-green-500 px-6 py-3 font-bold text-white hover:bg-green-600"
                >
                  Explorer les produits
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
                {products.map((product) => (
                  <Link
                    key={product.id}
                    href={`/produits/${product.id}`}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div className="aspect-square bg-slate-100">
                      {product.image1 ? (
                        <img
                          src={product.image1}
                          alt={product.nom || "Produit"}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-slate-400">
                          <Store size={40} />
                        </div>
                      )}
                    </div>

                    <div className="p-4">
                      <h4 className="truncate font-bold">
                        {product.nom || "Produit"}
                      </h4>

                      <p className="mt-1 font-bold text-green-600">
                        {formatPrice(product)}
                      </p>

                      <p className="mt-1 truncate text-xs text-slate-500">
                        {product.shop_name ||
                          "Boutique MARCHIVA"}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        )}

        {/* FOOTER INFO */}
        <section className="mx-auto mt-14 max-w-3xl rounded-3xl bg-slate-900 p-6 text-white sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-bold">
                Recherche intelligente MARCHIVA
              </p>
              <p className="mt-1 text-sm text-slate-400">
                Utilisez une photo pour découvrir rapidement des
                produits similaires.
              </p>
            </div>

            <Link
              href="/autour-de-moi"
              className="inline-flex items-center justify-center rounded-xl bg-white px-5 py-3 font-bold text-slate-900 transition hover:bg-slate-100"
            >
              <Search size={18} className="mr-2" />
              Autour de moi
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}