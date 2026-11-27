"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Store,
  MapPin,
  Phone,
  FileText,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { supabase } from "../../../lib/supabase";

type StoreData = {
  id: number;
  user_id: string;
  nom_boutique: string | null;
  ville: string | null;
  commune: string | null;
  quartier: string | null;
  avenue: string | null;
  whatsapp: string | null;
  image: string | null;
  description: string | null;
};

export default function BoutiquePage() {
  const [store, setStore] = useState<StoreData | null>(null);

  const [nomBoutique, setNomBoutique] = useState("");
  const [ville, setVille] = useState("");
  const [commune, setCommune] = useState("");
  const [quartier, setQuartier] = useState("");
  const [avenue, setAvenue] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [description, setDescription] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    loadStore();
  }, []);

  async function loadStore() {
    setLoading(true);
    setErrorMessage("");

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      window.location.href = "/connexion";
      return;
    }

    const { data, error } = await supabase
      .from("stores")
      .select(
        "id, user_id, nom_boutique, ville, commune, quartier, avenue, whatsapp, image, description"
      )
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      console.error("Erreur chargement boutique :", error);
      setErrorMessage(
        "Impossible de charger les informations de votre boutique."
      );
      setLoading(false);
      return;
    }

    if (!data) {
      setErrorMessage(
        "Aucune boutique n'est encore associée à votre compte."
      );
      setLoading(false);
      return;
    }

    const boutique = data as StoreData;

    setStore(boutique);

    setNomBoutique(boutique.nom_boutique ?? "");
    setVille(boutique.ville ?? "");
    setCommune(boutique.commune ?? "");
    setQuartier(boutique.quartier ?? "");
    setAvenue(boutique.avenue ?? "");
    setWhatsapp(boutique.whatsapp ?? "");
    setDescription(boutique.description ?? "");

    setLoading(false);
  }

  async function handleSave() {
    if (!store) return;

    setSaving(true);
    setMessage("");
    setErrorMessage("");

    if (!nomBoutique.trim()) {
      setErrorMessage("Le nom de la boutique est obligatoire.");
      setSaving(false);
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      window.location.href = "/connexion";
      return;
    }

    const { error } = await supabase
      .from("stores")
      .update({
        nom_boutique: nomBoutique.trim(),
        ville: ville.trim(),
        commune: commune.trim(),
        quartier: quartier.trim(),
        avenue: avenue.trim(),
        whatsapp: whatsapp.trim(),
        description: description.trim(),
      })
      .eq("id", store.id)
      .eq("user_id", user.id);

    if (error) {
      console.error("Erreur modification boutique :", error);
      setErrorMessage(
        "Impossible d'enregistrer les modifications. Vérifiez vos informations puis réessayez."
      );
      setSaving(false);
      return;
    }

    setMessage("Les informations de votre boutique ont été enregistrées.");
    setSaving(false);

    await loadStore();

    setTimeout(() => {
      setMessage("");
    }, 4000);
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <Loader2
            size={38}
            className="animate-spin text-green-500"
          />
          <p className="font-medium text-slate-500">
            Chargement de votre boutique...
          </p>
        </div>
      </main>
    );
  }

  if (!store) {
    return (
      <main className="min-h-screen bg-slate-50">
        <header className="border-b bg-white">
          <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6">
            <div className="flex items-center gap-4">
              <Link
                href="/marchand"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition hover:bg-slate-200"
              >
                <ArrowLeft size={20} />
              </Link>

              <div>
                <div className="text-sm font-black tracking-wider text-green-600">
                  MARCHIVA
                </div>
                <h1 className="text-2xl font-black text-slate-900">
                  Ma boutique
                </h1>
              </div>
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
          <div className="rounded-3xl bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-green-100 text-green-600">
              <Store size={38} />
            </div>

            <h2 className="mt-6 text-2xl font-black text-slate-900">
              Aucune boutique trouvée
            </h2>

            <p className="mx-auto mt-3 max-w-md text-slate-500">
              Votre compte ne possède pas encore de boutique associée.
            </p>

            <Link
              href="/marchand"
              className="mt-7 inline-flex items-center justify-center rounded-2xl bg-green-500 px-6 py-3.5 font-bold text-white transition hover:bg-green-600"
            >
              Retour à l'espace marchand
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6">
          <div className="flex items-center gap-4">
            <Link
              href="/marchand"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition hover:bg-slate-200"
            >
              <ArrowLeft size={20} />
            </Link>

            <div>
              <div className="text-sm font-black tracking-wider text-green-600">
                MARCHIVA
              </div>

              <h1 className="text-2xl font-black text-slate-900">
                Ma boutique
              </h1>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="mb-8 overflow-hidden rounded-3xl bg-gradient-to-r from-green-500 to-blue-600 p-6 text-white shadow-sm">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-4 border-white/30 bg-white/15">
              {store.image ? (
                <img
                  src={store.image}
                  alt={store.nom_boutique ?? "Boutique"}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Store size={38} />
              )}
            </div>

            <div>
              <p className="text-sm font-bold uppercase tracking-wider text-white/75">
                Votre boutique MARCHIVA
              </p>

              <h2 className="mt-1 text-2xl font-black">
                {store.nom_boutique || "Ma boutique"}
              </h2>

              <p className="mt-1 text-sm text-white/85">
                Modifiez ici les informations visibles par vos clients.
              </p>
            </div>
          </div>
        </div>

        {message && (
          <div className="mb-6 flex items-center gap-3 rounded-2xl border border-green-200 bg-green-50 p-4 text-green-700">
            <CheckCircle2 size={21} className="shrink-0" />
            <p className="font-medium">{message}</p>
          </div>
        )}

        {errorMessage && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700">
            <AlertCircle size={21} className="mt-0.5 shrink-0" />
            <p className="font-medium">{errorMessage}</p>
          </div>
        )}

        <section className="rounded-3xl bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-8">
            <h2 className="text-xl font-black text-slate-900">
              Informations de la boutique
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Ces informations permettent aux clients de trouver et contacter
              votre boutique.
            </p>
          </div>

          <div className="space-y-6">
            <div>
              <label
                htmlFor="nom_boutique"
                className="mb-2 block text-sm font-bold text-slate-700"
              >
                Nom de la boutique *
              </label>

              <div className="relative">
                <Store
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  id="nom_boutique"
                  type="text"
                  value={nomBoutique}
                  onChange={(e) => setNomBoutique(e.target.value)}
                  placeholder="Ex. Boutique Hessoyam"
                  className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pl-12 pr-4 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-green-500 focus:ring-4 focus:ring-green-100"
                />
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="ville"
                  className="mb-2 block text-sm font-bold text-slate-700"
                >
                  Ville
                </label>

                <div className="relative">
                  <MapPin
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="ville"
                    type="text"
                    value={ville}
                    onChange={(e) => setVille(e.target.value)}
                    placeholder="Ex. Bukavu"
                    className="w-full rounded-2xl border border-slate-200 py-3.5 pl-12 pr-4 outline-none transition focus:border-green-500 focus:ring-4 focus:ring-green-100"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="commune"
                  className="mb-2 block text-sm font-bold text-slate-700"
                >
                  Commune
                </label>

                <input
                  id="commune"
                  type="text"
                  value={commune}
                  onChange={(e) => setCommune(e.target.value)}
                  placeholder="Ex. Bagira"
                  className="w-full rounded-2xl border border-slate-200 py-3.5 px-4 outline-none transition focus:border-green-500 focus:ring-4 focus:ring-green-100"
                />
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="quartier"
                  className="mb-2 block text-sm font-bold text-slate-700"
                >
                  Quartier
                </label>

                <input
                  id="quartier"
                  type="text"
                  value={quartier}
                  onChange={(e) => setQuartier(e.target.value)}
                  placeholder="Ex. Quartier B"
                  className="w-full rounded-2xl border border-slate-200 py-3.5 px-4 outline-none transition focus:border-green-500 focus:ring-4 focus:ring-green-100"
                />
              </div>

              <div>
                <label
                  htmlFor="avenue"
                  className="mb-2 block text-sm font-bold text-slate-700"
                >
                  Avenue
                </label>

                <input
                  id="avenue"
                  type="text"
                  value={avenue}
                  onChange={(e) => setAvenue(e.target.value)}
                  placeholder="Ex. Avenue de la Paix"
                  className="w-full rounded-2xl border border-slate-200 py-3.5 px-4 outline-none transition focus:border-green-500 focus:ring-4 focus:ring-green-100"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="whatsapp"
                className="mb-2 block text-sm font-bold text-slate-700"
              >
                WhatsApp
              </label>

              <div className="relative">
                <Phone
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  id="whatsapp"
                  type="tel"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="Ex. +243XXXXXXXXX"
                  className="w-full rounded-2xl border border-slate-200 py-3.5 pl-12 pr-4 outline-none transition focus:border-green-500 focus:ring-4 focus:ring-green-100"
                />
              </div>

              <p className="mt-2 text-xs text-slate-400">
                Ce numéro pourra être utilisé par vos clients pour vous
                contacter sur WhatsApp.
              </p>
            </div>

            <div>
              <label
                htmlFor="description"
                className="mb-2 block text-sm font-bold text-slate-700"
              >
                Description
              </label>

              <div className="relative">
                <FileText
                  size={19}
                  className="absolute left-4 top-4 text-slate-400"
                />

                <textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Présentez votre boutique, vos produits ou vos services..."
                  rows={5}
                  className="w-full resize-none rounded-2xl border border-slate-200 py-3.5 pl-12 pr-4 outline-none transition focus:border-green-500 focus:ring-4 focus:ring-green-100"
                />
              </div>
            </div>

            <div className="flex flex-col gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:justify-end">
              <Link
                href="/marchand"
                className="flex items-center justify-center rounded-2xl bg-slate-100 px-6 py-3.5 font-bold text-slate-700 transition hover:bg-slate-200"
              >
                Annuler
              </Link>

              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="flex items-center justify-center gap-2 rounded-2xl bg-green-500 px-7 py-3.5 font-black text-white shadow-sm transition hover:bg-green-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <Loader2 size={20} className="animate-spin" />
                    Enregistrement...
                  </>
                ) : (
                  <>
                    <Save size={20} />
                    Enregistrer les modifications
                  </>
                )}
              </button>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}