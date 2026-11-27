"use client";

import React, { ChangeEvent, FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ImagePlus,
  Loader2,
  PackagePlus,
  Save,
  X,
} from "lucide-react";
import { supabase } from "../../../../lib/supabase";

type StoreData = {
  id: number;
  nom_boutique: string | null;
};

const categories = [
  "Téléphones",
  "Ordinateurs",
  "Télévisions",
  "Électronique",
  "Mode homme",
  "Mode femme",
  "Chaussures",
  "Beauté",
  "Alimentation",
  "Maison",
  "Services",
  "Autre",
];

export default function NouveauProduitPage() {
  const router = useRouter();

  const [store, setStore] = useState<StoreData | null>(null);

  const [nom, setNom] = useState("");
  const [prix, setPrix] = useState("");
  const [prixCdf, setPrixCdf] = useState("");
  const [monnaie, setMonnaie] = useState("BOTH");
  const [categorie, setCategorie] = useState("");
  const [description, setDescription] = useState("");

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");

  const [disponible, setDisponible] = useState(true);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    loadStore();
  }, []);

  async function loadStore() {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/connexion");
        return;
      }

      const { data, error: storeError } = await supabase
        .from("stores")
        .select("id, nom_boutique")
        .eq("user_id", user.id)
        .maybeSingle();

      if (storeError) {
        throw storeError;
      }

      if (!data) {
        setError(
          "Aucune boutique n'est associée à votre compte. Créez d'abord votre boutique."
        );
        return;
      }

      setStore(data as StoreData);
    } catch (err) {
      console.error(err);
      setError("Impossible de charger votre boutique.");
    } finally {
      setLoading(false);
    }
  }

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Veuillez sélectionner une image.");
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      setError("L'image ne doit pas dépasser 8 Mo.");
      return;
    }

    setError("");
    setImageFile(file);

    const previewUrl = URL.createObjectURL(file);
    setImagePreview(previewUrl);
  }

  function removeImage() {
    setImageFile(null);
    setImagePreview("");
  }

  async function uploadProductImage(
    file: File,
    productId: number
  ): Promise<string> {
    const extension =
      file.name.split(".").pop()?.toLowerCase() || "jpg";

    const filePath = `store_${store?.id}_${productId}_${Date.now()}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from("products")
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type,
      });

    if (uploadError) {
      throw uploadError;
    }

    const { data } = supabase.storage
      .from("products")
      .getPublicUrl(filePath);

    return data.publicUrl;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!store) {
      setError("Boutique introuvable.");
      return;
    }

    if (!nom.trim()) {
      setError("Le nom du produit est obligatoire.");
      return;
    }

    if (!imageFile) {
      setError("L'image du produit est obligatoire.");
      return;
    }

    if (
      (monnaie === "USD" || monnaie === "BOTH") &&
      (!prix.trim() || Number(prix) <= 0)
    ) {
      setError("Veuillez entrer un prix USD valide.");
      return;
    }

    if (
      (monnaie === "CDF" || monnaie === "BOTH") &&
      (!prixCdf.trim() || Number(prixCdf) <= 0)
    ) {
      setError("Veuillez entrer un prix CDF valide.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/connexion");
        return;
      }

      /*
       * On crée d'abord le produit sans image.
       * Ensuite on récupère son ID pour construire
       * un chemin unique dans Storage.
       */
      const { data: product, error: insertError } = await supabase
        .from("products")
        .insert({
          store_id: store.id,
          nom: nom.trim(),
          prix:
            monnaie === "CDF"
              ? null
              : Number(prix),
          prix_cdf:
            monnaie === "USD"
              ? null
              : Number(prixCdf),
          monnaie,
          categorie: categorie.trim() || null,
          description: description.trim() || null,
          disponible,
          status: disponible ? "active" : "inactive",
        })
        .select("id")
        .single();

      if (insertError) {
        throw insertError;
      }

      if (!product) {
        throw new Error("Le produit n'a pas été créé.");
      }

      let imageUrl = "";

      try {
        imageUrl = await uploadProductImage(
          imageFile,
          product.id
        );
      } catch (uploadError) {
        /*
         * Si l'image échoue, on supprime le produit
         * qui vient d'être créé afin d'éviter un produit
         * incomplet dans la base.
         */
        await supabase
          .from("products")
          .delete()
          .eq("id", product.id)
          .eq("store_id", store.id);

        throw uploadError;
      }

      const { error: updateError } = await supabase
        .from("products")
        .update({
          image1: imageUrl,
        })
        .eq("id", product.id)
        .eq("store_id", store.id);

      if (updateError) {
        throw updateError;
      }

      router.push("/marchand/produits");
      router.refresh();
    } catch (err: any) {
      console.error("ERREUR CREATION PRODUIT :", err);

      setError(
        err?.message ||
          "Une erreur est survenue lors de la création du produit."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50">
        <div className="flex min-h-screen items-center justify-center">
          <div className="flex items-center gap-3 text-slate-600">
            <Loader2 className="h-6 w-6 animate-spin" />
            Chargement...
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">

        {/* HEADER */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/marchand/produits"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>

            <div>
              <p className="text-sm font-medium text-green-600">
                {store?.nom_boutique || "Ma boutique"}
              </p>

              <h1 className="text-2xl font-bold text-slate-900">
                Ajouter un produit
              </h1>
            </div>
          </div>
        </div>

        {/* ERROR */}
        {error && (
          <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {!store ? (
          <div className="rounded-3xl bg-white p-8 text-center shadow-sm">
            <PackagePlus className="mx-auto mb-4 h-12 w-12 text-slate-300" />

            <h2 className="mb-2 text-xl font-bold text-slate-900">
              Boutique introuvable
            </h2>

            <p className="mb-6 text-slate-500">
              Vous devez avoir une boutique pour ajouter des produits.
            </p>

            <Link
              href="/marchand/boutique"
              className="inline-flex items-center rounded-xl bg-green-500 px-5 py-3 font-semibold text-white transition hover:bg-green-600"
            >
              Gérer ma boutique
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>

            {/* IMAGE */}
            <section className="mb-6 rounded-3xl bg-white p-5 shadow-sm sm:p-7">
              <div className="mb-5">
                <h2 className="text-lg font-bold text-slate-900">
                  Image du produit
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Ajoutez une image claire de votre produit.
                </p>
              </div>

              {imagePreview ? (
                <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                  <img
                    src={imagePreview}
                    alt="Aperçu du produit"
                    className="h-72 w-full object-cover sm:h-96"
                  />

                  <button
                    type="button"
                    onClick={removeImage}
                    className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-black/70 text-white transition hover:bg-black"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              ) : (
                <label className="flex min-h-64 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-5 text-center transition hover:border-green-400 hover:bg-green-50">
                  <ImagePlus className="mb-3 h-12 w-12 text-slate-400" />

                  <span className="font-semibold text-slate-700">
                    Ajouter une image
                  </span>

                  <span className="mt-1 text-sm text-slate-500">
                    JPG, PNG ou WEBP — maximum 8 Mo
                  </span>

                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleImageChange}
                  />
                </label>
              )}
            </section>

            {/* INFORMATIONS */}
            <section className="mb-6 rounded-3xl bg-white p-5 shadow-sm sm:p-7">
              <h2 className="mb-5 text-lg font-bold text-slate-900">
                Informations du produit
              </h2>

              <div className="space-y-5">

                {/* NOM */}
                <div>
                  <label
                    htmlFor="nom"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Nom du produit *
                  </label>

                  <input
                    id="nom"
                    type="text"
                    value={nom}
                    onChange={(e) => setNom(e.target.value)}
                    placeholder="Ex. Samsung Galaxy A15"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-100"
                  />
                </div>

                {/* CATEGORIE */}
                <div>
                  <label
                    htmlFor="categorie"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Catégorie
                  </label>

                  <select
                    id="categorie"
                    value={categorie}
                    onChange={(e) => setCategorie(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-100"
                  >
                    <option value="">
                      Sélectionner une catégorie
                    </option>

                    {categories.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                {/* DESCRIPTION */}
                <div>
                  <label
                    htmlFor="description"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Description
                  </label>

                  <textarea
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Décrivez votre produit..."
                    rows={5}
                    className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-100"
                  />
                </div>
              </div>
            </section>

            {/* PRIX */}
            <section className="mb-6 rounded-3xl bg-white p-5 shadow-sm sm:p-7">
              <h2 className="mb-5 text-lg font-bold text-slate-900">
                Prix
              </h2>

              <div className="mb-5">
                <label
                  htmlFor="monnaie"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Monnaie
                </label>

                <select
                  id="monnaie"
                  value={monnaie}
                  onChange={(e) => setMonnaie(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-100"
                >
                  <option value="BOTH">
                    USD + CDF
                  </option>

                  <option value="USD">
                    USD uniquement
                  </option>

                  <option value="CDF">
                    CDF uniquement
                  </option>
                </select>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">

                {(monnaie === "USD" || monnaie === "BOTH") && (
                  <div>
                    <label
                      htmlFor="prix"
                      className="mb-2 block text-sm font-semibold text-slate-700"
                    >
                      Prix USD *
                    </label>

                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 font-semibold text-slate-400">
                        $
                      </span>

                      <input
                        id="prix"
                        type="number"
                        min="0"
                        step="0.01"
                        value={prix}
                        onChange={(e) => setPrix(e.target.value)}
                        placeholder="0.00"
                        className="w-full rounded-xl border border-slate-200 py-3 pl-9 pr-4 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-100"
                      />
                    </div>
                  </div>
                )}

                {(monnaie === "CDF" || monnaie === "BOTH") && (
                  <div>
                    <label
                      htmlFor="prix_cdf"
                      className="mb-2 block text-sm font-semibold text-slate-700"
                    >
                      Prix CDF *
                    </label>

                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
                        FC
                      </span>

                      <input
                        id="prix_cdf"
                        type="number"
                        min="0"
                        step="1"
                        value={prixCdf}
                        onChange={(e) =>
                          setPrixCdf(e.target.value)
                        }
                        placeholder="0"
                        className="w-full rounded-xl border border-slate-200 py-3 pl-12 pr-4 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-100"
                      />
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* DISPONIBILITE */}
            <section className="mb-6 rounded-3xl bg-white p-5 shadow-sm sm:p-7">
              <h2 className="mb-2 text-lg font-bold text-slate-900">
                Disponibilité
              </h2>

              <p className="mb-5 text-sm text-slate-500">
                Déterminez si le produit doit être visible immédiatement.
              </p>

              <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-slate-200 p-4">
                <div>
                  <p className="font-semibold text-slate-900">
                    Produit disponible
                  </p>

                  <p className="text-sm text-slate-500">
                    Le produit sera visible sur MARCHIVA.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setDisponible(!disponible)}
                  className={`relative h-7 w-12 rounded-full transition ${
                    disponible
                      ? "bg-green-500"
                      : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition ${
                      disponible
                        ? "left-6"
                        : "left-1"
                    }`}
                  />
                </button>
              </label>
            </section>

            {/* ACTIONS */}
            <div className="flex flex-col-reverse gap-3 pb-10 sm:flex-row sm:justify-end">
              <Link
                href="/marchand/produits"
                className="flex items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-3 font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                Annuler
              </Link>

              <button
                type="submit"
                disabled={saving}
                className="flex items-center justify-center gap-2 rounded-xl bg-green-500 px-6 py-3 font-semibold text-white shadow-sm transition hover:bg-green-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Enregistrement...
                  </>
                ) : (
                  <>
                    <Save className="h-5 w-5" />
                    Ajouter le produit
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}