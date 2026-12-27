"use client";

import { ChangeEvent, FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, CheckCircle2, ImagePlus, Loader2, Save, X } from "lucide-react";
import { supabase } from "../../../../lib/supabase";

type Product = {
  id: number;
  store_id: number | null;
  nom: string | null;
  prix: number | null;
  prix_cdf: number | null;
  monnaie: string | null;
  categorie: string | null;
  description: string | null;
  image1: string | null;
  disponible: boolean | null;
  status: string | null;
};

type StoreData = { id: number; nom_boutique: string | null };

const CATEGORIES = [
  "Téléphones", "Ordinateurs", "Télévisions", "Électronique", "Électroménager",
  "Mode homme", "Mode femme", "Chaussures", "Sacs", "Montres", "Beauté",
  "Alimentation", "Maison", "Services", "Autre",
];

const CURRENCIES = [
  { value: "BOTH", label: "USD + FC" },
  { value: "USD", label: "USD seul" },
  { value: "CDF", label: "FC seul" },
];

const inputClass =
  "w-full rounded-xl border-2 border-neutral-200 bg-white px-4 py-3 text-base outline-none focus:border-emerald-600";
const cardClass = "rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6";

// Réduit la photo avant l'envoi : moins de data et affichage plus rapide
async function compressImage(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d");
    if (!context) return file;
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], "produit.jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}

export default function ModifierProduitPage() {
  const router = useRouter();
  const params = useParams();
  const productId = Number(params.id);

  const [store, setStore] = useState<StoreData | null>(null);
  const [product, setProduct] = useState<Product | null>(null);
  const [nom, setNom] = useState("");
  const [prix, setPrix] = useState("");
  const [prixCdf, setPrixCdf] = useState("");
  const [monnaie, setMonnaie] = useState("BOTH");
  const [categorie, setCategorie] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [disponible, setDisponible] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadProduct = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/connexion");
        return;
      }

      const { data: storeData, error: storeError } = await supabase
        .from("stores")
        .select("id, nom_boutique")
        .eq("user_id", user.id)
        .maybeSingle();

      if (storeError) throw storeError;
      if (!storeData) {
        setError("Aucune boutique n'est associée à votre compte.");
        return;
      }
      setStore(storeData as StoreData);

      // Le produit doit appartenir à la boutique du marchand
      const { data, error: productError } = await supabase
        .from("products")
        .select("id, store_id, nom, prix, prix_cdf, monnaie, categorie, description, image1, disponible, status")
        .eq("id", productId)
        .eq("store_id", storeData.id)
        .maybeSingle();

      if (productError) throw productError;
      if (!data) {
        setError("Produit introuvable ou ce produit ne vous appartient pas.");
        return;
      }

      const current = data as Product;
      setProduct(current);
      setNom(current.nom ?? "");
      setPrix(current.prix != null ? String(current.prix) : "");
      setPrixCdf(current.prix_cdf != null ? String(current.prix_cdf) : "");
      setMonnaie(current.monnaie || "BOTH");
      setCategorie(current.categorie ?? "");
      setDescription(current.description ?? "");
      setImageUrl(current.image1 ?? "");
      setImagePreview(current.image1 ?? "");
      setDisponible(current.disponible === true);
    } catch (err) {
      console.error("ERREUR CHARGEMENT PRODUIT :", err);
      setError((err as { message?: string })?.message || "Impossible de charger le produit.");
    } finally {
      setLoading(false);
    }
  }, [productId, router]);

  useEffect(() => {
    if (!productId) {
      setError("Identifiant du produit invalide.");
      setLoading(false);
      return;
    }
    void loadProduct();
  }, [productId, loadProduct]);

  // Libère la mémoire des aperçus temporaires
  useEffect(() => {
    return () => {
      if (imagePreview.startsWith("blob:")) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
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
    setSuccess("");
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  function removeImage() {
    setImageFile(null);
    setImagePreview("");
    setImageUrl("");
  }

  async function uploadProductImage(file: File): Promise<string> {
    if (!store || !product) throw new Error("Boutique ou produit introuvable.");

    const image = await compressImage(file);
    const extension = image.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `store_${store.id}_${product.id}_${Date.now()}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from("products")
      .upload(path, image, { cacheControl: "31536000", upsert: false, contentType: image.type });

    if (uploadError) throw uploadError;
    return supabase.storage.from("products").getPublicUrl(path).data.publicUrl;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSuccess("");

    const needsUsd = monnaie === "USD" || monnaie === "BOTH";
    const needsCdf = monnaie === "CDF" || monnaie === "BOTH";

    let problem = "";
    if (!store || !product) problem = "Produit introuvable.";
    else if (!nom.trim()) problem = "Le nom du produit est obligatoire.";
    else if (needsUsd && !(Number(prix) > 0)) problem = "Veuillez entrer un prix USD valide.";
    else if (needsCdf && !(Number(prixCdf) > 0)) problem = "Veuillez entrer un prix FC valide.";
    else if (!imageFile && !imageUrl) problem = "Le produit doit avoir une image.";

    if (problem || !store || !product) {
      setError(problem);
      return;
    }

    setSaving(true);
    setError("");

    try {
      const finalImageUrl = imageFile ? await uploadProductImage(imageFile) : imageUrl;

      const { data, error: updateError } = await supabase
        .from("products")
        .update({
          nom: nom.trim(),
          prix: monnaie === "CDF" ? null : Number(prix),
          prix_cdf: monnaie === "USD" ? null : Number(prixCdf),
          monnaie,
          categorie: categorie.trim() || null,
          description: description.trim() || null,
          image1: finalImageUrl,
          disponible,
          status: disponible ? "active" : "inactive",
        })
        .eq("id", product.id)
        .eq("store_id", store.id)
        .select("id");

      if (updateError) throw updateError;
      if (!data?.length) throw new Error("La modification a été refusée.");

      setImageUrl(finalImageUrl);
      setImageFile(null);
      setSuccess("Produit modifié avec succès.");

      setTimeout(() => {
        router.push("/marchand/produits");
        router.refresh();
      }, 800);
    } catch (err) {
      console.error("ERREUR MODIFICATION PRODUIT :", err);
      setError((err as { message?: string })?.message || "Une erreur est survenue lors de la modification.");
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center gap-3 bg-[#f6fbf8] text-neutral-700">
        <Loader2 className="animate-spin text-emerald-600" />
        Chargement du produit...
      </main>
    );
  }

  if (!product) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f6fbf8] px-4 text-neutral-900">
        <div className={`${cardClass} w-full max-w-md text-center`}>
          <h1 className="text-xl font-extrabold">Produit introuvable</h1>
          <p className="mt-2 text-neutral-600">{error || "Ce produit n'existe pas ou ne vous appartient pas."}</p>
          <Link href="/marchand/produits" className="mt-5 inline-flex rounded-xl bg-emerald-600 px-5 py-3 font-bold text-white">
            Retour aux produits
          </Link>
        </div>
      </main>
    );
  }

  const categoryOptions =
    categorie && !CATEGORIES.includes(categorie) ? [categorie, ...CATEGORIES] : CATEGORIES;

  const priceFields = [
    { id: "prix", label: "Prix en dollars", unit: "$", step: "0.01", value: prix, set: setPrix, show: monnaie !== "CDF" },
    { id: "prix_cdf", label: "Prix en francs", unit: "FC", step: "1", value: prixCdf, set: setPrixCdf, show: monnaie !== "USD" },
  ];

  return (
    <main className="min-h-screen bg-[#f6fbf8] pb-12 text-neutral-900 [color-scheme:only_light]">
      <header className="rounded-b-3xl bg-emerald-600 px-4 py-6">
        <div className="mx-auto flex max-w-5xl items-center gap-3">
          <Link href="/marchand/produits" aria-label="Retour" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-800">
            <ArrowLeft size={20} />
          </Link>
          <div className="min-w-0">
            <p className="truncate text-sm text-emerald-50">{store?.nom_boutique || "Ma boutique"}</p>
            <h1 className="text-2xl font-extrabold text-white">Modifier le produit</h1>
          </div>
        </div>
      </header>

      <form onSubmit={handleSubmit} noValidate className="mx-auto max-w-5xl px-4 pt-5">
        <div className="grid gap-4 lg:grid-cols-[360px_1fr] lg:items-start">
          {/* Image */}
          <section className={`${cardClass} lg:sticky lg:top-4`}>
            <h2 className="mb-3 font-extrabold">Photo du produit</h2>

            {imagePreview ? (
              <div className="relative aspect-square overflow-hidden rounded-xl border border-neutral-200 bg-white">
                <img src={imagePreview} alt={nom || "Produit"} className="h-full w-full object-contain p-2" />
                <button type="button" onClick={removeImage} aria-label="Retirer l'image" className="absolute right-2 top-2 flex h-10 w-10 items-center justify-center rounded-xl bg-white text-red-600 shadow-md">
                  <X size={19} />
                </button>
              </div>
            ) : null}

            <label
              className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50 text-sm font-bold text-emerald-800 hover:border-emerald-600 ${
                imagePreview ? "mt-3 py-3" : "aspect-square flex-col"
              }`}
            >
              <ImagePlus size={imagePreview ? 18 : 40} />
              {imagePreview ? "Remplacer la photo" : "Ajouter une photo"}
              <input type="file" accept="image/*" className="sr-only" onChange={handleImageChange} />
            </label>
            <p className="mt-2 text-center text-xs text-neutral-500">JPG, PNG ou WEBP, 8 Mo maximum</p>
          </section>

          <div className="space-y-4">
            {/* Informations */}
            <section className={`${cardClass} space-y-4`}>
              <h2 className="font-extrabold">Informations</h2>

              <label className="block text-sm font-bold">
                Nom du produit *
                <input value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Ex. Samsung Galaxy A15" className={`${inputClass} mt-1.5 font-normal`} />
              </label>

              <label className="block text-sm font-bold">
                Catégorie
                <select value={categorie} onChange={(e) => setCategorie(e.target.value)} className={`${inputClass} mt-1.5 font-normal`}>
                  <option value="">Sélectionner une catégorie</option>
                  {categoryOptions.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </label>

              <label className="block text-sm font-bold">
                Description
                <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} placeholder="Décrivez votre produit..." className={`${inputClass} mt-1.5 resize-y font-normal`} />
              </label>
            </section>

            {/* Prix */}
            <section className={cardClass}>
              <h2 className="mb-3 font-extrabold">Prix</h2>
              <div className="grid grid-cols-3 gap-2">
                {CURRENCIES.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setMonnaie(item.value)}
                    aria-pressed={monnaie === item.value}
                    className={`rounded-xl border py-2.5 text-sm font-bold ${
                      monnaie === item.value ? "border-emerald-600 bg-emerald-600 text-white" : "border-neutral-200"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {priceFields.filter((field) => field.show).map((field) => (
                  <label key={field.id} className="block text-sm font-bold">
                    {field.label} ({field.unit}) *
                    <input
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step={field.step}
                      value={field.value}
                      onChange={(e) => field.set(e.target.value)}
                      placeholder="0"
                      className={`${inputClass} mt-1.5 font-normal`}
                    />
                  </label>
                ))}
              </div>
            </section>

            {/* Disponibilité */}
            <section className={`${cardClass} flex items-center justify-between gap-4`}>
              <div>
                <h2 className="font-extrabold">Produit disponible</h2>
                <p className="text-sm text-neutral-600">{disponible ? "Visible par les clients." : "Masqué aux clients."}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={disponible}
                aria-label="Produit disponible"
                onClick={() => setDisponible((value) => !value)}
                className={`relative h-8 w-14 shrink-0 rounded-full ${disponible ? "bg-emerald-600" : "bg-neutral-300"}`}
              >
                <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${disponible ? "left-7" : "left-1"}`} />
              </button>
            </section>

            {/* Messages et actions, près du bouton */}
            {error && (
              <p role="alert" className="flex items-center gap-2 rounded-xl bg-red-50 p-4 text-sm font-semibold text-red-800">
                <AlertCircle size={19} className="shrink-0" /> {error}
              </p>
            )}
            {success && (
              <p role="status" className="flex items-center gap-2 rounded-xl bg-emerald-100 p-4 text-sm font-semibold text-emerald-900">
                <CheckCircle2 size={19} className="shrink-0" /> {success}
              </p>
            )}

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Link href="/marchand/produits" className="rounded-xl border border-neutral-200 bg-white px-6 py-3.5 text-center font-bold">
                Annuler
              </Link>
              <button type="submit" disabled={saving} className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 font-bold text-white hover:bg-emerald-700 disabled:opacity-60">
                {saving ? <Loader2 size={19} className="animate-spin" /> : <Save size={19} />}
                {saving ? "Enregistrement..." : "Enregistrer les modifications"}
              </button>
            </div>
          </div>
        </div>
      </form>
    </main>
  );
}