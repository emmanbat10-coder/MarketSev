"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Loader2,
  RefreshCw,
  FolderTree,
  AlertCircle,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

type Category = {
  id: number;
  name: string;
};

export default function CategoriesPage() {
  const router = useRouter();

  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    checkAccess();
  }, []);

  async function checkAccess() {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.user) {
      router.replace("/auth/login");
      return;
    }

    const { data } = await supabase
      .from("roles")
      .select("role,status,is_suspended")
      .eq("user_id", session.user.id)
      .maybeSingle();

    const allowed =
      (data?.role === "admin" || data?.role === "super_admin") &&
      data?.status !== "inactive" &&
      data?.is_suspended !== true;

    if (!allowed) {
      router.replace("/");
      return;
    }

    loadCategories();
  }

  async function loadCategories() {
    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("categories")
      .select("id,name")
      .order("name", { ascending: true });

    if (error) {
      console.error(error);
      setError("Impossible de charger les catégories.");
    } else {
      setCategories((data || []) as Category[]);
    }

    setLoading(false);
  }

  function openCreate() {
    setEditing(null);
    setName("");
    setError("");
    setModalOpen(true);
  }

  function openEdit(category: Category) {
    setEditing(category);
    setName(category.name);
    setError("");
    setModalOpen(true);
  }

  async function saveCategory() {
    const value = name.trim();

    if (!value) {
      setError("Le nom de la catégorie est obligatoire.");
      return;
    }

    if (value.length > 100) {
      setError("Le nom est trop long.");
      return;
    }

    const duplicate = categories.some(
      (category) =>
        category.id !== editing?.id &&
        category.name.trim().toLowerCase() === value.toLowerCase()
    );

    if (duplicate) {
      setError("Cette catégorie existe déjà.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      if (editing) {
        const { error } = await supabase
          .from("categories")
          .update({ name: value })
          .eq("id", editing.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("categories")
          .insert({ name: value });

        if (error) throw error;
      }

      setModalOpen(false);
      await loadCategories();
    } catch (err) {
      console.error(err);
      setError(
        "Impossible d'enregistrer la catégorie. Vérifie qu'elle n'existe pas déjà."
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteCategory(category: Category) {
    const confirmed = window.confirm(
      `Supprimer la catégorie "${category.name}" ?`
    );

    if (!confirmed) return;

    try {
      const { error } = await supabase
        .from("categories")
        .delete()
        .eq("id", category.id);

      if (error) throw error;

      setCategories((current) =>
        current.filter((item) => item.id !== category.id)
      );
    } catch (err) {
      console.error(err);
      window.alert(
        "Impossible de supprimer cette catégorie. Elle est peut-être utilisée par des produits."
      );
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    if (!q) return categories;

    return categories.filter((category) =>
      category.name.toLowerCase().includes(q)
    );
  }, [categories, search]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2
          size={25}
          className="animate-spin text-green-500"
        />
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-7">
          <div>
            <p className="text-green-600 text-sm font-bold uppercase">
              Administration
            </p>
            <h1 className="text-3xl font-bold text-slate-900">
              Catégories
            </h1>
            <p className="text-slate-500 mt-1">
              Organisez les produits de MARCHIVA.
            </p>
          </div>

          <button
            onClick={openCreate}
            className="px-4 py-2.5 bg-green-500 hover:bg-green-600 text-white rounded-xl font-semibold flex items-center justify-center gap-2"
          >
            <Plus size={18} />
            Nouvelle catégorie
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <p className="text-sm text-slate-500">
              Total catégories
            </p>
            <p className="text-3xl font-bold text-slate-900 mt-1">
              {categories.length}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <p className="text-sm text-slate-500">
              Résultats
            </p>
            <p className="text-3xl font-bold text-green-600 mt-1">
              {filtered.length}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-5 flex gap-3">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher une catégorie..."
              className="w-full h-12 pl-11 pr-4 rounded-xl bg-slate-50 border border-slate-200 outline-none focus:border-green-500"
            />
          </div>

          <button
            onClick={loadCategories}
            className="w-12 h-12 rounded-xl border border-slate-200 flex items-center justify-center hover:bg-slate-50"
          >
            <RefreshCw size={18} />
          </button>
        </div>

        {error && (
          <div className="mb-5 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 flex gap-2">
            <AlertCircle size={19} />
            {error}
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-12 text-center">
              <FolderTree
                size={40}
                className="mx-auto text-slate-300 mb-3"
              />
              <p className="font-semibold text-slate-700">
                Aucune catégorie
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filtered.map((category) => (
                <div
                  key={category.id}
                  className="p-4 sm:p-5 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-green-50 text-green-600 flex items-center justify-center shrink-0">
                      <FolderTree size={19} />
                    </div>

                    <div>
                      <p className="font-semibold text-slate-900">
                        {category.name}
                      </p>
                      <p className="text-xs text-slate-400">
                        ID : {category.id}
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => openEdit(category)}
                      className="w-10 h-10 rounded-xl bg-slate-50 text-slate-600 flex items-center justify-center hover:bg-slate-100"
                    >
                      <Pencil size={17} />
                    </button>

                    <button
                      onClick={() => deleteCategory(category)}
                      className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center hover:bg-red-100"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-xl font-bold text-slate-900">
                {editing
                  ? "Modifier la catégorie"
                  : "Nouvelle catégorie"}
              </h2>

              <button
                onClick={() => setModalOpen(false)}
                className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center"
              >
                <X size={18} />
              </button>
            </div>

            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Nom
            </label>

            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") saveCategory();
              }}
              autoFocus
              placeholder="Ex. Téléphones"
              className="w-full h-12 px-4 rounded-xl border border-slate-200 outline-none focus:border-green-500"
            />

            {error && (
              <p className="text-sm text-red-600 mt-3">
                {error}
              </p>
            )}

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setModalOpen(false)}
                className="flex-1 h-11 rounded-xl border border-slate-200 font-semibold"
              >
                Annuler
              </button>

              <button
                onClick={saveCategory}
                disabled={saving}
                className="flex-1 h-11 rounded-xl bg-green-500 text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {saving && (
                  <Loader2
                    size={17}
                    className="animate-spin"
                  />
                )}
                Enregistrer
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}