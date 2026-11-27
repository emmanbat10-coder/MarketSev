"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Store,
  Package,
  Tags,
  Bell,
  CreditCard,
  Settings,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  ChevronRight,
  Loader2,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

type UserRole = "admin" | "super_admin" | null;

type MenuItem = {
  label: string;
  href: string;
  icon: React.ComponentType<{
    size?: number;
    strokeWidth?: number;
  }>;
  superAdminOnly?: boolean;
};

const commonMenu: MenuItem[] = [
  {
    label: "Utilisateurs",
    href: "/admin/users",
    icon: Users,
  },
  {
    label: "Boutiques",
    href: "/admin/merchants",
    icon: Store,
  },
  {
    label: "Produits",
    href: "/admin/products",
    icon: Package,
  },
  {
    label: "Catégories",
    href: "/admin/categories",
    icon: Tags,
  },
  {
    label: "Notifications",
    href: "/admin/notifications",
    icon: Bell,
  },
];

const superAdminMenu: MenuItem[] = [
  {
    label: "Dashboard",
    href: "/admin/dashboard",
    icon: LayoutDashboard,
    superAdminOnly: true,
  },
  {
    label: "Administrateurs",
    href: "/admin/admins",
    icon: ShieldCheck,
    superAdminOnly: true,
  },
  {
    label: "Paiements",
    href: "/admin/payments",
    icon: CreditCard,
    superAdminOnly: true,
  },
  {
    label: "Paramètres",
    href: "/admin/settings",
    icon: Settings,
    superAdminOnly: true,
  },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const [role, setRole] = useState<UserRole>(null);
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    checkAccess();
  }, [pathname]);

  async function checkAccess() {
    setLoading(true);
    setDenied(false);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        router.replace("/auth/login");
        return;
      }

      const { data, error } = await supabase
        .from("roles")
        .select("role,status,is_suspended")
        .eq("user_id", session.user.id)
        .maybeSingle();

      if (error) {
        console.error("Erreur récupération rôle:", error);
        setDenied(true);
        return;
      }

      if (!data) {
        console.error("Aucun rôle trouvé pour cet utilisateur.");
        setDenied(true);
        return;
      }

      console.log("Rôle MARCHIVA détecté:", data);

      const detectedRole =
        data.role === "super_admin"
          ? "super_admin"
          : data.role === "admin"
            ? "admin"
            : null;

      if (!detectedRole) {
        console.error("Rôle non autorisé:", data.role);
        setDenied(true);
        return;
      }

      /*
       * On bloque uniquement les comptes explicitement
       * inactifs ou suspendus.
       *
       * Si status est null ou absent, on ne bloque pas
       * automatiquement un compte administrateur.
       */
      if (data.status === "inactive" || data.is_suspended === true) {
        console.error("Compte administrateur suspendu/inactif:", data);
        setDenied(true);
        return;
      }

      setRole(detectedRole);

      if (detectedRole === "super_admin") {
        if (pathname === "/admin" || pathname === "/admin/") {
          router.replace("/admin/dashboard");
          return;
        }
      }

      if (detectedRole === "admin") {
        const forbiddenForAdmin = [
          "/admin/dashboard",
          "/admin/admins",
          "/admin/payments",
          "/admin/settings",
        ];

        if (forbiddenForAdmin.includes(pathname)) {
          router.replace("/admin/admin-dashboard");
          return;
        }

        if (pathname === "/admin" || pathname === "/admin/") {
          router.replace("/admin/admin-dashboard");
          return;
        }
      }
    } catch (error) {
      console.error("Erreur accès administration:", error);
      setDenied(true);
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.replace("/auth/login");
  }

  function closeMobileMenu() {
    setMobileMenuOpen(false);
  }

  const menuItems =
    role === "super_admin"
      ? [...superAdminMenu, ...commonMenu]
      : commonMenu;

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-green-500 flex items-center justify-center shadow-lg">
            <ShieldCheck
              size={28}
              className="text-white"
              strokeWidth={2.2}
            />
          </div>

          <div className="flex items-center gap-2 text-slate-600">
            <Loader2 size={18} className="animate-spin" />
            <span className="text-sm font-medium">
              Vérification des accès...
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (denied || !role) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-100 p-8 text-center">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-red-50 flex items-center justify-center mb-5">
            <ShieldCheck
              size={32}
              className="text-red-500"
              strokeWidth={2}
            />
          </div>

          <h1 className="text-2xl font-bold text-slate-900">
            Accès refusé
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            Vous n'avez pas les autorisations nécessaires pour accéder à
            l'espace d'administration.
          </p>

          <button
            type="button"
            onClick={() => router.replace("/")}
            className="mt-6 w-full rounded-xl bg-green-500 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-green-600"
          >
            Retour à l'accueil
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="lg:hidden fixed top-0 left-0 right-0 z-50 h-16 bg-white border-b border-slate-200">
        <div className="h-full px-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-700 hover:bg-slate-100"
            aria-label="Ouvrir le menu"
          >
            <Menu size={22} />
          </button>

          <Link
            href={
              role === "super_admin"
                ? "/admin/dashboard"
                : "/admin/admin-dashboard"
            }
            className="flex items-center gap-2"
          >
            <div className="w-9 h-9 rounded-xl bg-green-500 flex items-center justify-center">
              <ShieldCheck
                size={20}
                className="text-white"
                strokeWidth={2.2}
              />
            </div>

            <div>
              <div className="text-sm font-bold text-slate-900">
                MARCHIVA
              </div>
              <div className="text-[10px] text-slate-500">
                Administration
              </div>
            </div>
          </Link>

          <div className="w-10" />
        </div>
      </header>

      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-[60] bg-slate-950/40"
          onClick={closeMobileMenu}
        >
          <aside
            className="absolute left-0 top-0 bottom-0 w-[290px] max-w-[85vw] bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="h-16 px-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-green-500 flex items-center justify-center">
                  <ShieldCheck
                    size={20}
                    className="text-white"
                    strokeWidth={2.2}
                  />
                </div>

                <div>
                  <div className="font-bold text-slate-900">
                    MARCHIVA
                  </div>

                  <div className="text-[10px] text-slate-500">
                    {role === "super_admin"
                      ? "Super Administration"
                      : "Administration"}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={closeMobileMenu}
                className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-slate-100"
                aria-label="Fermer le menu"
              >
                <X size={20} />
              </button>
            </div>

            <nav className="p-4 space-y-1.5 overflow-y-auto h-[calc(100%-130px)]">
              {menuItems.map((item) => {
                const Icon = item.icon;

                const active =
                  pathname === item.href ||
                  (item.href !== "/admin/dashboard" &&
                    pathname.startsWith(`${item.href}/`));

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={closeMobileMenu}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
                      active
                        ? "bg-green-50 text-green-700"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <Icon
                      size={19}
                      strokeWidth={active ? 2.3 : 2}
                    />

                    <span className="flex-1">{item.label}</span>

                    {active && <ChevronRight size={16} />}
                  </Link>
                );
              })}
            </nav>

            <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-slate-100 bg-white">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50 transition"
              >
                <LogOut size={19} />
                Déconnexion
              </button>
            </div>
          </aside>
        </div>
      )}

      <aside className="hidden lg:flex fixed inset-y-0 left-0 z-40 w-72 bg-white border-r border-slate-200 flex-col">
        <div className="h-20 px-6 border-b border-slate-100 flex items-center">
          <Link
            href={
              role === "super_admin"
                ? "/admin/dashboard"
                : "/admin/admin-dashboard"
            }
            className="flex items-center gap-3"
          >
            <div className="w-11 h-11 rounded-2xl bg-green-500 flex items-center justify-center shadow-sm">
              <ShieldCheck
                size={24}
                className="text-white"
                strokeWidth={2.2}
              />
            </div>

            <div>
              <div className="text-lg font-bold text-slate-900">
                MARCHIVA
              </div>

              <div className="text-xs text-slate-500">
                {role === "super_admin"
                  ? "Super Administration"
                  : "Administration"}
              </div>
            </div>
          </Link>
        </div>

        <div className="px-5 pt-5">
          <div className="rounded-2xl bg-slate-50 border border-slate-100 px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-green-100 flex items-center justify-center">
                <ShieldCheck
                  size={18}
                  className="text-green-600"
                />
              </div>

              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
                  Compte
                </div>

                <div className="text-sm font-semibold text-slate-800 truncate">
                  {role === "super_admin"
                    ? "Super Admin"
                    : "Administrateur"}
                </div>
              </div>

              <span className="ml-auto w-2.5 h-2.5 rounded-full bg-green-500" />
            </div>
          </div>
        </div>

        <nav className="flex-1 px-4 py-6 overflow-y-auto">
          <div className="px-3 mb-3 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Navigation
          </div>

          <div className="space-y-1.5">
            {menuItems.map((item) => {
              const Icon = item.icon;

              const active =
                pathname === item.href ||
                (item.href !== "/admin/dashboard" &&
                  pathname.startsWith(`${item.href}/`));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`group flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition ${
                    active
                      ? "bg-green-50 text-green-700 font-semibold"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium"
                  }`}
                >
                  <Icon
                    size={19}
                    strokeWidth={active ? 2.3 : 2}
                  />

                  <span className="flex-1">{item.label}</span>

                  {active && (
                    <ChevronRight
                      size={16}
                      className="text-green-500"
                    />
                  )}
                </Link>
              );
            })}
          </div>
        </nav>

        <div className="p-4 border-t border-slate-100">
          <div className="mb-3 px-3 text-[11px] text-slate-400 leading-5">
            MARCHIVA • Administration
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50 transition"
          >
            <LogOut size={19} />
            Déconnexion
          </button>
        </div>
      </aside>

      <div className="lg:pl-72">
        <main className="pt-16 lg:pt-0 min-h-screen">
          {children}
        </main>
      </div>
    </div>
  );
}