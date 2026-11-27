"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Users,
  Store,
  ShieldCheck,
  Search,
  Plus,
  X,
  Eye,
  UserPlus,
  Loader2,
  RefreshCw,
  Mail,
  MapPin,
  Phone,
  KeyRound,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

type UserProfile = {
  id: string;
  email: string | null;
  nom: string | null;
  role: string | null;
  created_at: string;
};

type UserRoleRow = {
  user_id: string;
  role: string | null;
};

type StoreRow = {
  id: number;
  user_id: string;
  nom_boutique: string | null;
  ville: string | null;
  commune: string | null;
  quartier: string | null;
  avenue: string | null;
  numero_magasin: string | null;
  whatsapp: string | null;
};

type UserWithStore = UserProfile & {
  store?: StoreRow;
};

export default function UsersPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [users, setUsers] = useState<UserWithStore[]>([]);
  const [search, setSearch] = useState("");

  const [isSuperAdmin, setIsSuperAdmin] = useState(false);

  const [selectedUser, setSelectedUser] =
    useState<UserWithStore | null>(null);
  const [detailsVisible, setDetailsVisible] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [creating, setCreating] = useState(false);

  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    initialize();
  }, []);

  async function initialize() {
    const allowed = await checkAccess();

    if (allowed) {
      await loadUsers();
    }
  }

  async function checkAccess() {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        router.replace("/auth/login");
        return false;
      }

      const { data, error } = await supabase
        .from("roles")
        .select("role,status,is_suspended")
        .eq("user_id", session.user.id)
        .maybeSingle();

      if (
        error ||
        !data ||
        data.status === "inactive" ||
        data.is_suspended === true
      ) {
        router.replace("/");
        return false;
      }

      setIsSuperAdmin(data.role === "super_admin");

      if (data.role !== "admin" && data.role !== "super_admin") {
        router.replace("/");
        return false;
      }

      return true;
    } catch (error) {
      console.error("Erreur accès utilisateurs:", error);
      router.replace("/");
      return false;
    }
  }

  async function loadUsers(showRefresh = false) {
    if (showRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const [profilesResult, rolesResult, storesResult] =
        await Promise.all([
          supabase
            .from("profiles")
            .select("id,email,nom,role,created_at")
            .order("created_at", { ascending: false }),

          supabase
            .from("roles")
            .select("user_id,role"),

          supabase
            .from("stores")
            .select(
              "id,user_id,nom_boutique,ville,commune,quartier,avenue,numero_magasin,whatsapp"
            ),
        ]);

      if (profilesResult.error) {
        throw profilesResult.error;
      }

      if (rolesResult.error) {
        throw rolesResult.error;
      }

      if (storesResult.error) {
        throw storesResult.error;
      }

      const roleMap = new Map<string, string>();

      (rolesResult.data || []).forEach(
        (item: UserRoleRow) => {
          if (item.user_id) {
            roleMap.set(item.user_id, item.role || "client");
          }
        }
      );

      const storeMap = new Map<string, StoreRow>();

      (storesResult.data || []).forEach(
        (store: StoreRow) => {
          if (store.user_id) {
            storeMap.set(store.user_id, store);
          }
        }
      );

      const merged: UserWithStore[] = (
        profilesResult.data || []
      )
        .map((profile: UserProfile) => ({
          ...profile,
          role: roleMap.get(profile.id) || profile.role || "client",
          store: storeMap.get(profile.id),
        }))
        .filter((user) => user.role !== "super_admin")
        .sort((a, b) => {
          if (a.store && !b.store) return -1;
          if (!a.store && b.store) return 1;

          return (
            new Date(b.created_at).getTime() -
            new Date(a.created_at).getTime()
          );
        });

      setUsers(merged);
    } catch (error) {
      console.error("Erreur chargement utilisateurs:", error);
      setErrorMessage(
        "Impossible de charger les utilisateurs."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return users;

    return users.filter((user) => {
      const values = [
        user.nom,
        user.email,
        user.role,
        user.store?.nom_boutique,
        user.store?.ville,
        user.store?.commune,
        user.store?.quartier,
        user.store?.whatsapp,
      ];

      return values.some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(query)
      );
    });
  }, [users, search]);

  const totalUsers = users.length;

  const merchantUsers = users.filter(
    (user) => user.store
  ).length;

  const adminUsers = users.filter(
    (user) => user.role === "admin"
  ).length;

  function openDetails(user: UserWithStore) {
    setSelectedUser(user);
    setDetailsVisible(true);
  }

  function openCreateAdmin() {
    if (!isSuperAdmin) return;

    setNom("");
    setEmail("");
    setPassword("");
    setMessage("");
    setErrorMessage("");
    setShowPassword(false);
    setModalVisible(true);
  }

  async function createAdmin() {
    if (!isSuperAdmin) return;

    setMessage("");
    setErrorMessage("");

    const cleanNom = nom.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanNom) {
      setErrorMessage("Veuillez entrer le nom.");
      return;
    }

    if (!cleanEmail || !cleanEmail.includes("@")) {
      setErrorMessage("Veuillez entrer une adresse email valide.");
      return;
    }

    if (password.length < 6) {
      setErrorMessage(
        "Le mot de passe doit contenir au moins 6 caractères."
      );
      return;
    }

    setCreating(true);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        router.replace("/auth/login");
        return;
      }

      const { data: currentRole, error: roleError } =
        await supabase
          .from("roles")
          .select("role,status,is_suspended")
          .eq("user_id", session.user.id)
          .maybeSingle();

      if (
        roleError ||
        currentRole?.role !== "super_admin" ||
        currentRole?.status === "inactive" ||
        currentRole?.is_suspended === true
      ) {
        setErrorMessage("Accès super administrateur requis.");
        return;
      }

      const { data, error } =
        await supabase.functions.invoke("create-admin", {
          body: {
            nom: cleanNom,
            email: cleanEmail,
            password,
          },
        });

      if (error) {
        throw error;
      }

      if (!data?.success) {
        throw new Error(
          data?.error || "La création de l'administrateur a échoué."
        );
      }

      setMessage("Administrateur créé avec succès.");

      await loadUsers(true);

      setTimeout(() => {
        setModalVisible(false);
        setMessage("");
      }, 1200);
    } catch (error: any) {
      console.error("Erreur création admin:", error);

      setErrorMessage(
        error?.message ||
          "Impossible de créer l'administrateur."
      );
    } finally {
      setCreating(false);
    }
  }

  function formatDate(date: string) {
    try {
      return new Intl.DateTimeFormat("fr-FR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }).format(new Date(date));
    } catch {
      return date;
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex items-center gap-2 text-slate-600">
          <Loader2 size={20} className="animate-spin" />
          Chargement des utilisateurs...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-green-600">
              Administration
            </p>

            <h1 className="text-3xl font-bold text-slate-900 mt-1">
              Utilisateurs
            </h1>

            <p className="text-sm text-slate-500 mt-2">
              Gérez les comptes utilisateurs de MARCHIVA.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => loadUsers(true)}
              disabled={refreshing}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white border border-slate-200 text-slate-700 font-semibold text-sm hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                size={17}
                className={refreshing ? "animate-spin" : ""}
              />
              Actualiser
            </button>

            {isSuperAdmin && (
              <button
                type="button"
                onClick={openCreateAdmin}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-green-500 text-white font-semibold text-sm hover:bg-green-600 shadow-sm"
              >
                <Plus size={18} />
                Nouvel admin
              </button>
            )}
          </div>
        </div>

        {/* Hero */}
        <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-3xl p-6 md:p-8 text-white shadow-lg mb-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center">
              <Users size={28} />
            </div>

            <div>
              <h2 className="text-2xl font-bold">
                Gestion des utilisateurs
              </h2>

              <p className="text-green-50 text-sm mt-1">
                Consultez les comptes et les boutiques associées.
              </p>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center">
                <Users size={21} className="text-blue-600" />
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Utilisateurs
                </p>
                <p className="text-2xl font-bold text-slate-900">
                  {totalUsers}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-green-50 flex items-center justify-center">
                <Store size={21} className="text-green-600" />
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Marchands
                </p>
                <p className="text-2xl font-bold text-slate-900">
                  {merchantUsers}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-purple-50 flex items-center justify-center">
                <ShieldCheck size={21} className="text-purple-600" />
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Administrateurs
                </p>
                <p className="text-2xl font-bold text-slate-900">
                  {adminUsers}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-6">
          <div className="relative">
            <Search
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher par nom, email, boutique, ville..."
              className="w-full pl-11 pr-4 py-3 rounded-xl bg-slate-50 border border-slate-200 outline-none text-sm text-slate-900 placeholder:text-slate-400 focus:border-green-400 focus:ring-2 focus:ring-green-100"
            />
          </div>
        </div>

        {errorMessage && !modalVisible && (
          <div className="mb-6 rounded-xl bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">
            {errorMessage}
          </div>
        )}

        {/* Result */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-slate-900">
            Liste des comptes
          </h2>

          <span className="text-sm text-slate-500">
            {filteredUsers.length} résultat
            {filteredUsers.length !== 1 ? "s" : ""}
          </span>
        </div>

        {filteredUsers.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
            <Users
              size={40}
              className="mx-auto text-slate-300 mb-3"
            />

            <h3 className="font-semibold text-slate-900">
              Aucun utilisateur trouvé
            </h3>

            <p className="text-sm text-slate-500 mt-1">
              Essayez une autre recherche.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredUsers.map((user) => (
              <div
                key={user.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 hover:shadow-md transition"
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                    {user.store ? (
                      <Store
                        size={22}
                        className="text-green-600"
                      />
                    ) : (
                      <Users
                        size={22}
                        className="text-slate-500"
                      />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-slate-900 truncate">
                        {user.nom || "Sans nom"}
                      </h3>

                      <span
                        className={`px-2 py-1 rounded-full text-[11px] font-bold ${
                          user.role === "admin"
                            ? "bg-purple-50 text-purple-700"
                            : user.role === "merchant"
                              ? "bg-green-50 text-green-700"
                              : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {user.role === "admin"
                          ? "ADMIN"
                          : user.role === "merchant"
                            ? "MARCHAND"
                            : "CLIENT"}
                      </span>
                    </div>

                    <p className="text-sm text-slate-500 mt-1 truncate">
                      {user.email || "Email non disponible"}
                    </p>

                    {user.store ? (
                      <div className="mt-3 space-y-1.5">
                        <div className="flex items-center gap-2 text-sm text-slate-700">
                          <Store
                            size={15}
                            className="text-green-600"
                          />
                          <span className="truncate">
                            {user.store.nom_boutique ||
                              "Boutique sans nom"}
                          </span>
                        </div>

                        {user.store.ville && (
                          <div className="flex items-center gap-2 text-xs text-slate-500">
                            <MapPin size={14} />
                            <span>
                              {user.store.ville}
                              {user.store.commune
                                ? ` • ${user.store.commune}`
                                : ""}
                            </span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 mt-3">
                        Aucune boutique associée
                      </p>
                    )}

                    <p className="text-xs text-slate-400 mt-3">
                      Inscrit le {formatDate(user.created_at)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => openDetails(user)}
                    className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-600 hover:bg-green-50 hover:text-green-600 transition shrink-0"
                    aria-label="Voir les détails"
                  >
                    <Eye size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Details modal */}
      {detailsVisible && selectedUser && (
        <div className="fixed inset-0 z-[70] bg-slate-950/50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Détails du compte
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Informations utilisateur
                </p>
              </div>

              <button
                type="button"
                onClick={() => setDetailsVisible(false)}
                className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600 hover:bg-slate-200"
              >
                <X size={19} />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Compte
                </p>

                <div className="mt-3 space-y-3">
                  <div className="flex gap-3">
                    <Users size={18} className="text-slate-400 mt-0.5" />
                    <div>
                      <p className="text-xs text-slate-400">Nom</p>
                      <p className="font-semibold text-slate-900">
                        {selectedUser.nom || "Non renseigné"}
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <Mail size={18} className="text-slate-400 mt-0.5" />
                    <div>
                      <p className="text-xs text-slate-400">Email</p>
                      <p className="font-semibold text-slate-900 break-all">
                        {selectedUser.email || "Non renseigné"}
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <ShieldCheck
                      size={18}
                      className="text-slate-400 mt-0.5"
                    />
                    <div>
                      <p className="text-xs text-slate-400">Rôle</p>
                      <p className="font-semibold text-slate-900">
                        {selectedUser.role || "client"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {selectedUser.store ? (
                <div className="border-t border-slate-100 pt-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Boutique
                  </p>

                  <div className="mt-3 space-y-3">
                    <div className="flex gap-3">
                      <Store
                        size={18}
                        className="text-green-600 mt-0.5"
                      />
                      <div>
                        <p className="text-xs text-slate-400">
                          Nom de la boutique
                        </p>
                        <p className="font-semibold text-slate-900">
                          {selectedUser.store.nom_boutique ||
                            "Non renseigné"}
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <MapPin
                        size={18}
                        className="text-slate-400 mt-0.5"
                      />
                      <div>
                        <p className="text-xs text-slate-400">
                          Localisation
                        </p>
                        <p className="font-semibold text-slate-900">
                          {[
                            selectedUser.store.numero_magasin,
                            selectedUser.store.avenue,
                            selectedUser.store.quartier,
                            selectedUser.store.commune,
                            selectedUser.store.ville,
                          ]
                            .filter(Boolean)
                            .join(", ") || "Non renseignée"}
                        </p>
                      </div>
                    </div>

                    {selectedUser.store.whatsapp && (
                      <div className="flex gap-3">
                        <Phone
                          size={18}
                          className="text-slate-400 mt-0.5"
                        />
                        <div>
                          <p className="text-xs text-slate-400">
                            WhatsApp
                          </p>
                          <p className="font-semibold text-slate-900">
                            {selectedUser.store.whatsapp}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="border-t border-slate-100 pt-5">
                  <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                    Cet utilisateur n'a pas encore de boutique.
                  </div>
                </div>
              )}

              <div className="border-t border-slate-100 pt-5">
                <p className="text-xs text-slate-400">
                  ID utilisateur
                </p>
                <p className="text-xs font-mono text-slate-600 break-all mt-1">
                  {selectedUser.id}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create admin modal */}
      {modalVisible && (
        <div className="fixed inset-0 z-[80] bg-slate-950/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center">
                  <UserPlus
                    size={20}
                    className="text-purple-600"
                  />
                </div>

                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Nouvel administrateur
                  </h2>

                  <p className="text-xs text-slate-500 mt-1">
                    Réservé au Super Admin
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setModalVisible(false)}
                disabled={creating}
                className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600 hover:bg-slate-200"
              >
                <X size={19} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {errorMessage && (
                <div className="rounded-xl bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">
                  {errorMessage}
                </div>
              )}

              {message && (
                <div className="rounded-xl bg-green-50 border border-green-200 text-green-700 px-4 py-3 text-sm">
                  {message}
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Nom
                </label>

                <input
                  type="text"
                  value={nom}
                  onChange={(e) => setNom(e.target.value)}
                  placeholder="Nom de l'administrateur"
                  disabled={creating}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 outline-none text-sm focus:border-green-400 focus:ring-2 focus:ring-green-100"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Email
                </label>

                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@example.com"
                  disabled={creating}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 outline-none text-sm focus:border-green-400 focus:ring-2 focus:ring-green-100"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Mot de passe
                </label>

                <div className="relative">
                  <KeyRound
                    size={17}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) =>
                      setPassword(e.target.value)
                    }
                    placeholder="Minimum 6 caractères"
                    disabled={creating}
                    className="w-full pl-11 pr-12 py-3 rounded-xl border border-slate-200 bg-slate-50 outline-none text-sm focus:border-green-400 focus:ring-2 focus:ring-green-100"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword((value) => !value)
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500"
                  >
                    {showPassword ? "Masquer" : "Afficher"}
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={createAdmin}
                disabled={creating}
                className="w-full mt-2 flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-green-500 text-white font-bold text-sm hover:bg-green-600 disabled:opacity-60"
              >
                {creating ? (
                  <>
                    <Loader2
                      size={18}
                      className="animate-spin"
                    />
                    Création...
                  </>
                ) : (
                  <>
                    <UserPlus size={18} />
                    Créer l'administrateur
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}