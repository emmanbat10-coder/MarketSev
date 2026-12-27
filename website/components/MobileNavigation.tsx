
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

    return (
      pathname === href ||
      pathname.startsWith(`${href}/`)
    );
  }

  return (
    <>
      {/* NAVIGATION DESKTOP */}
      <nav
        aria-label="Navigation principale"
        className="fixed bottom-5 left-1/2 z-[100] hidden w-[min(780px,calc(100%-40px))] -translate-x-1/2 md:block"
      >
        <div className="rounded-[26px] bg-white/95 p-2 shadow-[0_12px_40px_rgba(15,23,42,0.10)] ring-1 ring-slate-200/70 backdrop-blur-2xl">
          <div className="grid grid-cols-5 gap-1">
            {navigation.map((item) => {
              const active = isActive(item.href);
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`group relative flex min-h-[62px] items-center justify-center gap-2.5 rounded-[19px] px-3 transition-all duration-200 ${
                    active
                      ? "bg-emerald-50 text-emerald-600"
                      : "text-slate-500 hover:bg-slate-50 hover:text-emerald-600"
                  }`}
                >
                  <Icon
                    size={20}
                    strokeWidth={active ? 2.5 : 1.9}
                    className="shrink-0 transition-transform duration-200 group-hover:scale-110"
                  />

                  <span
                    className={`text-[13px] ${
                      active ? "font-extrabold" : "font-semibold"
                    }`}
                  >
                    {item.label}
                  </span>

                  {active && (
                    <span className="absolute bottom-1.5 h-[3px] w-5 rounded-full bg-emerald-500" />
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      {/* NAVIGATION MOBILE */}
      <nav
        aria-label="Navigation mobile"
        className="fixed bottom-0 left-0 z-[100] w-full px-3 pb-[max(8px,env(safe-area-inset-bottom))] pt-2 md:hidden"
      >
        <div className="mx-auto max-w-xl rounded-[24px] bg-white/95 px-1.5 pt-2 shadow-[0_-5px_30px_rgba(15,23,42,0.09)] ring-1 ring-slate-200/70 backdrop-blur-2xl">
          <div className="grid grid-cols-5">
            {navigation.map((item) => {
              const active = isActive(item.href);
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex min-h-[57px] flex-col items-center justify-center gap-1 rounded-2xl transition-all duration-200 ${
                    active
                      ? "text-emerald-600"
                      : "text-slate-400 hover:text-emerald-600"
                  }`}
                >
                  <span
                    className={`flex h-7 w-9 items-center justify-center rounded-xl transition-all duration-200 ${
                      active
                        ? "bg-emerald-50"
                        : "bg-transparent"
                    }`}
                  >
                    <Icon
                      size={21}
                      strokeWidth={active ? 2.6 : 1.9}
                    />
                  </span>

                  <span
                    className={`text-[10px] leading-none ${
                      active
                        ? "font-extrabold text-emerald-600"
                        : "font-semibold text-slate-500"
                    }`}
                  >
                    {item.label}
                  </span>

                  {active && (
                    <span className="absolute -top-2 h-[3px] w-7 rounded-full bg-emerald-500" />
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      </nav>
    </>
  );
}
