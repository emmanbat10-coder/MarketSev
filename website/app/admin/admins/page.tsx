"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  UserCog,
  Users,
  UserX,
  Search,
  RefreshCw,
  Loader2,
  Power,
  X,
  AlertTriangle,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

type Admin = {
  user_id: string;
  role: string;
  status: string | null;
  is_suspended: boolean | null;
  nom: string | null;
  email: string | null;
};

export default function AdminsPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [search, setSearch] = useState("");
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    initialize();
  }, []);

  async function initialize() {
    const allowed = await checkSuperAdmin();

    if (allowed) {
      await loadAdmins();
    }
  }

  async function checkSuperAdmin() {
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
        data?.role !== "super_admin" ||
        data?.status === "inactive" ||
        data?.is_suspended === true
      ) {
        router.replace("/admin");
        return false;
      }

      return true;
    } catch {
      router.replace("/admin");
      return false;
    }
  }

  async function loadAdmins(showRefresh = false) {
    if (showRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const { data: roleRows, error: roleError } = await supabase
        .from("roles")
        .select("user_id,role,status,is_suspended")
        .eq("role", "admin");

      if (roleError) throw roleError;

      const userIds = (roleRows || []).map((item) => item.user_id);

      if (userIds.length === 0) {
        setAdmins([]);
        return;
      }

      const { data: profiles, error: profileError } = await supabase
        .from("profiles")
        .select("id,nom,email")
        .in("id", userIds);

      if (profileError) throw profileError;

      const profileMap = new Map(
        (profiles || []).map((profile) => [
          profile.id,
          profile,
        ])
      );

      const result: Admin[] = (roleRows || []).map((role) => {
        const profile = profileMap.get(role.user_id);

        return {
          user_id: role.user_id,
          role: role.role,
          status: role.status,
          is_suspended: role.is_suspended,
          nom: profile?.nom || null,
          email: profile?.email || null,
        };
      });

      setAdmins(result);
    } catch (err) {
      console.error("Erreur chargement admins:", err);
      setError("Impossible de charger les administrateurs.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  async function toggleAdmin(admin: Admin) {
    setMessage("");
    setError("");

    const suspended =
      admin.is_suspended === true ||
      admin.status === "inactive";

    const action = suspended ? "réactiver" : "suspendre";

    const confirmed = window.confirm(
      `Voulez-vous vraiment ${action} ${
        admin.nom || admin.email || "cet administrateur"
      } ?`
    );

    if (!confirmed) return;

    setActionLoading(admin.user_id);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        router.replace("/auth/login");
        return;
      }

      const { data: currentRole, error: currentRoleError } =
        await supabase
          .from("roles")
          .select("role,status,is_suspended")
          .eq("user_id", session.user.id)
          .maybeSingle();

      if (
        currentRoleError ||
        currentRole?.role !== "super_admin" ||
        currentRole?.status === "inactive" ||
        currentRole?.is_suspended === true
      ) {
        setError("Accès Super Admin requis.");
        return;
      }

      const { error } = await supabase
        .from("roles")
        .update(
          suspended
            ? {
                status: "active",
                is_suspended: false,
              }
            : {
                status: "inactive",
                is_suspended: true,
              }
        )
        .eq("user_id", admin.user_id)
        .eq("role", "admin");

      if (error) throw error;

      setMessage(
        suspended
          ? "Administrateur réactivé avec succès."
          : "Administrateur suspendu avec succès."
      );

      await loadAdmins(true);
    } catch (err) {
      console.error("Erreur modification admin:", err);
      setError("Impossible de modifier cet administrateur.");
    } finally {
      setActionLoading(null);
    }
  }

  const filteredAdmins = admins.filter((admin) => {
    const query = search.trim().toLowerCase();

    if (!query) return true;

    return (
      admin.nom?.toLowerCase().includes(query) ||
      admin.email?.toLowerCase().includes(query)
    );
  });

  const activeCount = admins.filter(
    (admin) =>
      admin.status !== "inactive" &&
      admin.is_suspended !== true
  ).length;

  const suspendedCount = admins.length - activeCount;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex items-center gap-2 text-slate-600">
          <Loader2 size={20} className="animate-spin" />
          Chargement des administrateurs...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-purple-600">
              Super Administration
            </p>

            <h1 className="text-3xl font-bold text-slate-900 mt-1">
              Administrateurs
            </h1>

            <p className="text-sm text-slate-500 mt-2">
              Gérez les comptes administrateurs de MARCHIVA.
            </p>
          </div>

          <button
            type="button"
            onClick={() => loadAdmins(true)}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white border border-slate-200 text-slate-700 font-semibold text-sm hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={refreshing ? "animate-spin" : ""}
            />
            Actualiser
          </button>
        </div>

        <div className="bg-gradient-to-r from-purple-600 to-purple-700 rounded-3xl p-6 md:p-8 text-white shadow-lg mb-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center">
              <ShieldCheck size={28} />
            </div>

            <div>
              <h2 className="text-2xl font-bold">
                Gestion des administrateurs
              </h2>

              <p className="text-purple-100 text-sm mt-1">
                Seul le Super Admin peut suspendre ou réactiver un administrateur.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center">
                <Users size={21} className="text-blue-600" />
              </div>

              <div>
                <p className="text-sm text-slate-500">Total</p>
                <p className="text-2xl font-bold text-slate-900">
                  {admins.length}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-green-50 flex items-center justify-center">
                <ShieldCheck size={21} className="text-green-600" />
              </div>

              <div>
                <p className="text-sm text-slate-500">Actifs</p>
                <p className="text-2xl font-bold text-slate-900">
                  {activeCount}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-red-50 flex items-center justify-center">
                <UserX size={21} className="text-red-600" />
              </div>

              <div>
                <p className="text-sm text-slate-500">Suspendus</p>
                <p className="text-2xl font-bold text-slate-900">
                  {suspendedCount}
                </p>
              </div>
            </div>
          </div>
        </div>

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
              placeholder="Rechercher un administrateur..."
              className="w-full pl-11 pr-4 py-3 rounded-xl bg-slate-50 border border-slate-200 outline-none text-sm focus:border-purple-400 focus:ring-2 focus:ring-purple-100"
            />
          </div>
        </div>

        {message && (
          <div className="mb-5 rounded-xl bg-green-50 border border-green-200 text-green-700 px-4 py-3 text-sm">
            {message}
          </div>
        )}

        {error && (
          <div className="mb-5 rounded-xl bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">
            {error}
          </div>
        )}

        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-slate-900">
            Liste des administrateurs
          </h2>

          <span className="text-sm text-slate-500">
            {filteredAdmins.length} résultat
            {filteredAdmins.length !== 1 ? "s" : ""}
          </span>
        </div>

        {filteredAdmins.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
            <UserCog
              size={42}
              className="mx-auto text-slate-300 mb-3"
            />

            <h3 className="font-semibold text-slate-900">
              Aucun administrateur trouvé
            </h3>

            <p className="text-sm text-slate-500 mt-1">
              Aucun compte ne correspond à votre recherche.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredAdmins.map((admin) => {
              const suspended =
                admin.is_suspended === true ||
                admin.status === "inactive";

              const busy = actionLoading === admin.user_id;

              return (
                <div
                  key={admin.user_id}
                  className="bg-white border border-slate-200 rounded-2xl p-5"
                >
                  <div className="flex items-start gap-4">
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                        suspended
                          ? "bg-red-50"
                          : "bg-purple-50"
                      }`}
                    >
                      {suspended ? (
                        <UserX
                          size={22}
                          className="text-red-600"
                        />
                      ) : (
                        <UserCog
                          size={22}
                          className="text-purple-600"
                        />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-slate-900">
                          {admin.nom || "Administrateur"}
                        </h3>

                        <span
                          className={`px-2 py-1 rounded-full text-[11px] font-bold ${
                            suspended
                              ? "bg-red-50 text-red-700"
                              : "bg-green-50 text-green-700"
                          }`}
                        >
                          {suspended ? "SUSPENDU" : "ACTIF"}
                        </span>
                      </div>

                      <p className="text-sm text-slate-500 mt-1 break-all">
                        {admin.email || "Email non disponible"}
                      </p>

                      <p className="text-xs text-slate-400 mt-2 font-mono break-all">
                        {admin.user_id}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => toggleAdmin(admin)}
                      disabled={busy}
                      className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-semibold text-sm transition disabled:opacity-50 ${
                        suspended
                          ? "bg-green-50 text-green-700 hover:bg-green-100"
                          : "bg-red-50 text-red-700 hover:bg-red-100"
                      }`}
                    >
                      {busy ? (
                        <Loader2
                          size={18}
                          className="animate-spin"
                        />
                      ) : (
                        <Power size={18} />
                      )}

                      {suspended
                        ? "Réactiver"
                        : "Suspendre"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-8 bg-amber-50 border border-amber-200 rounded-2xl p-5">
          <div className="flex gap-3">
            <AlertTriangle
              size={20}
              className="text-amber-600 shrink-0 mt-0.5"
            />

            <div>
              <h3 className="font-semibold text-amber-900">
                Attention
              </h3>

              <p className="text-sm text-amber-800 mt-1 leading-6">
                La suspension d'un administrateur lui retire
                immédiatement son accès à l'espace d'administration.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 text-center text-xs text-slate-400">
          <ShieldCheck size={14} className="inline mr-1" />
          MARCHIVA • Super Administration
        </div>
      </div>
    </div>
  );
}