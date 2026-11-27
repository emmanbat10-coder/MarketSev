"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Search,
  Radar,
  Store,
  User,
} from "lucide-react";

const navigation = [
  {
    href: "/",
    label: "Accueil",
    icon: Home,
  },
  {
    href: "/recherche",
    label: "Recherche",
    icon: Search,
  },
  {
    href: "/autour-de-moi",
    label: "Radar",
    icon: Radar,
  },
  {
    href: "/boutiques",
    label: "Boutiques",
    icon: Store,
  },
  {
    href: "/profil",
    label: "Profil",
    icon: User,
  },
];

export default function MobileNavigation() {
  const pathname = usePathname();

  function isActive(href: string) {
    if (href === "/") {
      return pathname === "/";
    }

    if (href === "/autour-de-moi") {
      return (
        pathname === "/autour-de-moi" ||
        pathname.startsWith("/autour-de-moi/")
      );
    }

    return (
      pathname === href ||
      pathname.startsWith(`${href}/`)
    );
  }

  return (
    <>
      {/* =========================
          NAVIGATION DESKTOP
      ========================== */}
      <nav className="fixed bottom-5 left-1/2 z-[100] hidden w-[min(760px,calc(100%-32px))] -translate-x-1/2 md:block">
        <div className="rounded-[24px] border border-slate-200 bg-white/95 p-2 shadow-[0_8px_35px_rgba(15,23,42,0.12)] backdrop-blur-xl">
          <div className="grid grid-cols-5 gap-1">
            {navigation.map((item) => {
              const active = isActive(item.href);
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex min-h-[58px] items-center justify-center gap-2 rounded-[18px] px-4 transition-all duration-200 ${
                    active
                      ? "bg-green-50 text-green-600"
                      : "text-slate-500 hover:bg-slate-50 hover:text-green-600"
                  }`}
                >
                  <Icon
                    size={20}
                    strokeWidth={active ? 2.7 : 2}
                  />

                  <span
                    className={`text-sm ${
                      active
                        ? "font-extrabold"
                        : "font-semibold"
                    }`}
                  >
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      {/* =========================
          NAVIGATION MOBILE
      ========================== */}
      <nav className="fixed bottom-2 left-1/2 z-[100] w-[calc(100%-12px)] max-w-xl -translate-x-1/2 md:hidden">
        <div className="rounded-[22px] border border-slate-200 bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] pt-2 shadow-[0_-4px_25px_rgba(15,23,42,0.10)] backdrop-blur-xl">
          <div className="grid grid-cols-5">
            {navigation.map((item) => {
              const active = isActive(item.href);
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex min-h-[56px] flex-col items-center justify-center rounded-2xl transition-all duration-200 ${
                    active
                      ? "text-green-500"
                      : "text-slate-500 hover:text-green-500"
                  }`}
                >
                  <span
                    className={`flex h-7 items-center justify-center transition-transform ${
                      active ? "scale-105" : ""
                    }`}
                  >
                    <Icon
                      size={22}
                      strokeWidth={active ? 2.7 : 2}
                    />
                  </span>

                  <span
                    className={`mt-1 text-[10px] ${
                      active
                        ? "font-extrabold text-green-500"
                        : "font-semibold text-slate-500"
                    }`}
                  >
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </nav>
    </>
  );
}