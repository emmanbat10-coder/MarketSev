"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  ImagePlus,
  Store,
  MapPin,
  Phone,
  Hash,
  Loader2,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function ModifierProfilPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [storeId, setStoreId] = useState<number | null>(null);

  const [image, setImage] = useState("");
  const [newImage, setNewImage] = useState<File | null>(null);

  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [commune, setCommune] = useState("");
  const [quartier, setQuartier] = useState("");
  const [avenue, setAvenue] = useState("");
  const [numeroMagasin, setNumeroMagasin] = useState("");
  const [whatsapp, setWhatsapp] = useState("");

  useEffect(() => {
    loadStore();
  }, []);

  async function loadStore() {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.push("/connexion");
        return;
      }

      const { data, error } = await supabase
        .from("stores")
        .select(`
          id,
          nom_boutique,
          ville,
          commune,
          quartier,
          avenue,
          numero_magasin,
          whatsapp,
          image
        `)
        .eq("user_id", session.user.id)
        .maybeSingle();

      if (error) {
        console.error("Erreur chargement boutique :", error);
        alert("Impossible de charger votre boutique.");
        return;
      }

      if (!data) {
        alert("Aucune boutique trouvée.");
        return;
      }

      setStoreId(Number(data.id));
      setImage(data.image || "");
      setName(data.nom_boutique || "");
      setCity(data.ville || "");
      setCommune(data.commune || "");
      setQuartier(data.quartier || "");
      setAvenue(data.avenue || "");
      setNumeroMagasin(data.numero_magasin || "");
      setWhatsapp(data.whatsapp || "");
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  function pickImage(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Veuillez sélectionner une image.");
      return;
    }

    setNewImage(file);
    setImage(URL.createObjectURL(file));
  }

  async function uploadImage() {
    if (!newImage) {
      return image;
    }

    if (!storeId) {
      return image;
    }

    const fileName = `store_${storeId}_${Date.now()}.jpg`;

    const { error } = await supabase.storage
      .from("boutiques")
      .upload(fileName, newImage, {
        contentType: newImage.type || "image/jpeg",
        upsert: true,
      });

    if (error) {
      console.error("Erreur upload image :", error);
      throw new Error(error.message);
    }

    const { data } = supabase.storage
      .from("boutiques")
      .getPublicUrl(fileName);

    return data.publicUrl;
  }

  async function saveProfile() {
    if (!storeId) {
      alert("Aucune boutique trouvée.");
      return;
    }

    if (!name.trim()) {
      alert("Veuillez renseigner le nom de la boutique.");
      return;
    }

    try {
      setSaving(true);

      let imageUrl = image;

      if (newImage) {
        imageUrl = await uploadImage();
      }

      const { error } = await supabase
        .from("stores")
        .update({
          nom_boutique: name.trim(),
          ville: city.trim(),
          commune: commune.trim(),
          quartier: quartier.trim(),
          avenue: avenue.trim(),
          numero_magasin: numeroMagasin.trim(),
          whatsapp: whatsapp.trim(),
          image: imageUrl,
        })
        .eq("id", storeId);

      if (error) {
        console.error(error);
        alert(error.message);
        return;
      }

      alert("Boutique mise à jour avec succès.");

      router.push("/profil");
      router.refresh();
    } catch (error) {
      console.error(error);
      alert(
        error instanceof Error
          ? error.message
          : "Une erreur est survenue."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-green-500 animate-spin" />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6">

        <button
          onClick={() => router.back()}
          className="w-11 h-11 rounded-full bg-white shadow-sm border border-slate-200 flex items-center justify-center hover:bg-slate-50 transition"
        >
          <ArrowLeft className="w-5 h-5 text-slate-800" />
        </button>

        <div className="mt-6 mb-8">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-green-100 flex items-center justify-center">
              <Store className="w-6 h-6 text-green-600" />
            </div>

            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
                Modifier la boutique
              </h1>
              <p className="text-slate-500 mt-1">
                Modifiez les informations de votre boutique.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-8">

          <label className="block mb-8 cursor-pointer">
            <div className="h-52 sm:h-64 rounded-3xl border-2 border-dashed border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center">

              {image ? (
                <img
                  src={image}
                  alt="Boutique"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-center">
                  <ImagePlus className="w-12 h-12 text-green-500 mx-auto" />
                  <p className="mt-3 font-semibold text-slate-600">
                    Ajouter une image
                  </p>
                </div>
              )}

            </div>

            <input
              type="file"
              accept="image/*"
              onChange={pickImage}
              className="hidden"
            />

            <div className="mt-3 text-center">
              <span className="text-sm font-semibold text-green-600">
                Changer l'image
              </span>
            </div>
          </label>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

            <Field
              label="Nom de la boutique"
              value={name}
              onChange={setName}
              placeholder="Nom boutique"
              icon={<Store className="w-5 h-5" />}
            />

            <Field
              label="Ville"
              value={city}
              onChange={setCity}
              placeholder="Ville"
              icon={<MapPin className="w-5 h-5" />}
            />

            <Field
              label="Commune"
              value={commune}
              onChange={setCommune}
              placeholder="Commune"
              icon={<MapPin className="w-5 h-5" />}
            />

            <Field
              label="Quartier"
              value={quartier}
              onChange={setQuartier}
              placeholder="Quartier"
              icon={<MapPin className="w-5 h-5" />}
            />

            <Field
              label="Avenue"
              value={avenue}
              onChange={setAvenue}
              placeholder="Avenue"
              icon={<MapPin className="w-5 h-5" />}
            />

            <Field
              label="Numéro du magasin"
              value={numeroMagasin}
              onChange={setNumeroMagasin}
              placeholder="Numéro magasin"
              icon={<Hash className="w-5 h-5" />}
            />

            <div className="md:col-span-2">
              <Field
                label="WhatsApp"
                value={whatsapp}
                onChange={setWhatsapp}
                placeholder="Numéro WhatsApp"
                icon={<Phone className="w-5 h-5" />}
                type="tel"
              />
            </div>

          </div>

          <button
            onClick={saveProfile}
            disabled={saving}
            className="w-full mt-8 h-14 rounded-2xl bg-green-500 hover:bg-green-600 disabled:opacity-60 text-white font-bold flex items-center justify-center gap-3 transition"
          >
            {saving ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Enregistrement...
              </>
            ) : (
              <>
                <Save className="w-5 h-5" />
                Enregistrer
              </>
            )}
          </button>

        </div>
      </div>
    </main>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  icon,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  icon: React.ReactNode;
  type?: string;
}) {
  return (
    <div>
      <label className="block text-sm font-semibold text-slate-700 mb-2">
        {label}
      </label>

      <div className="relative">
        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
          {icon}
        </div>

        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full h-14 rounded-2xl border border-slate-200 bg-slate-50 pl-12 pr-4 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100 transition"
        />
      </div>
    </div>
  );
}