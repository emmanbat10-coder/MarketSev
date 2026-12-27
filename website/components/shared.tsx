
"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  Loader2,
  Search,
  Store,
  Package,
  Heart,
  Settings,
  ShieldCheck,
  Plus,
  ArrowUpRight,
} from "lucide-react";

/* =========================================
   PAGE LOADER
========================================= */

export function PageLoader({
  text = "Chargement...",
}: {
  text?: string;
}) {
  return (
    <div className="flex min-h-[400px] items-center justify-center bg-white">
      <div className="flex flex-col items-center gap-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50">
          <Loader2 className="h-7 w-7 animate-spin text-emerald-500" />
        </div>
        <p className="text-sm font-medium text-slate-500">{text}</p>
      </div>
    </div>
  );
}

/* =========================================
   EMPTY STATE
========================================= */

export function EmptyState({
  icon: Icon = Package,
  title,
  description,
  action,
  actionHref,
}: {
  icon?: React.ElementType;
  title: string;
  description?: string;
  action?: string;
  actionHref?: string;
}) {
  return (
    <div className="w-full rounded-3xl bg-white px-6 py-12 text-center shadow-[0_4px_24px_rgba(15,23,42,0.04)] sm:px-10">
      <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50">
        <Icon className="h-8 w-8 text-emerald-600" strokeWidth={1.8} />
      </div>

      <h3 className="text-lg font-bold tracking-tight text-slate-900">
        {title}
      </h3>

      {description && (
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
          {description}
        </p>
      )}

      {action && actionHref && (
        <Link
          href={actionHref}
          className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-emerald-200/50 transition hover:bg-emerald-600 active:scale-[0.98]"
        >
          {action}
          <ArrowRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}

/* =========================================
   SECTION TITLE
========================================= */

export function SectionTitle({
  title,
  description,
  href,
  actionLabel = "Voir tout",
}: {
  title: string;
  description?: string;
  href?: string;
  actionLabel?: string;
}) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div className="min-w-0">
        <h2 className="text-xl font-bold tracking-tight text-slate-900">
          {title}
        </h2>

        {description && (
          <p className="mt-1 text-sm leading-5 text-slate-500">
            {description}
          </p>
        )}
      </div>

      {href && (
        <Link
          href={href}
          className="hidden shrink-0 items-center gap-1.5 text-sm font-semibold text-emerald-600 transition hover:text-emerald-700 sm:inline-flex"
        >
          {actionLabel}
          <ChevronRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}

/* =========================================
   STAT CARD
========================================= */

export function StatCard({
  icon: Icon,
  label,
  value,
  href,
}: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  href?: string;
}) {
  const content = (
    <div className="group h-full rounded-3xl bg-white p-5 shadow-[0_4px_24px_rgba(15,23,42,0.045)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_10px_30px_rgba(15,23,42,0.08)]">
      <div className="flex items-center justify-between">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 transition group-hover:bg-emerald-500 group-hover:text-white">
          <Icon className="h-5 w-5" strokeWidth={2} />
        </div>

        {href && (
          <ArrowUpRight className="h-5 w-5 text-slate-300 transition group-hover:text-emerald-500" />
        )}
      </div>

      <p className="mt-5 text-3xl font-extrabold tracking-tight text-slate-900">
        {value}
      </p>

      <p className="mt-1 text-sm font-medium text-slate-500">
        {label}
      </p>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block h-full">
        {content}
      </Link>
    );
  }

  return content;
}

/* =========================================
   QUICK ACTION
========================================= */

export function QuickAction({
  icon: Icon,
  title,
  description,
  href,
}: {
  icon: React.ElementType;
  title: string;
  description?: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="group flex min-h-[84px] items-center gap-4 rounded-2xl bg-white p-4 shadow-[0_3px_18px_rgba(15,23,42,0.04)] transition duration-200 hover:-translate-y-0.5 hover:bg-emerald-50/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
    >
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 transition group-hover:bg-emerald-500 group-hover:text-white">
        <Icon className="h-5 w-5" strokeWidth={2} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="font-bold text-slate-900">{title}</p>

        {description && (
          <p className="mt-1 truncate text-xs leading-5 text-slate-500">
            {description}
          </p>
        )}
      </div>

      <ChevronRight className="h-5 w-5 shrink-0 text-slate-300 transition group-hover:translate-x-1 group-hover:text-emerald-600" />
    </Link>
  );
}

/* =========================================
   DASHBOARD HEADER
========================================= */

export function DashboardHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-emerald-600">
            {eyebrow}
          </p>
        )}

        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          {title}
        </h1>

        {description && (
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
            {description}
          </p>
        )}
      </div>

      {action && (
        <div className="shrink-0">
          {action}
        </div>
      )}
    </div>
  );
}

/* =========================================
   PRIMARY BUTTON
========================================= */

export function PrimaryButton({
  children,
  href,
  onClick,
  type = "button",
  disabled = false,
}: {
  children: React.ReactNode;
  href?: string;
  onClick?: () => void;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
}) {
  const className =
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-white shadow-sm shadow-emerald-200/50 transition hover:bg-emerald-600 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50";

  if (href) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  }

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={className}
    >
      {children}
    </button>
  );
}

/* =========================================
   SECONDARY BUTTON
========================================= */

export function SecondaryButton({
  children,
  href,
  onClick,
}: {
  children: React.ReactNode;
  href?: string;
  onClick?: () => void;
}) {
  const className =
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-slate-100 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-700 active:scale-[0.98]";

  if (href) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={className}
    >
      {children}
    </button>
  );
}

/* =========================================
   DASHBOARD NAVIGATION
========================================= */

export function DashboardNavigation({
  role = "merchant",
}: {
  role?: "merchant" | "admin";
}) {
  const merchantLinks = [
    { href: "/merchant", label: "Tableau de bord", icon: Store },
    { href: "/produits", label: "Mes produits", icon: Package },
    { href: "/profil", label: "Mon profil", icon: Heart },
    { href: "/profil/parametres", label: "Paramètres", icon: Settings },
  ];

  const adminLinks = [
    { href: "/admin", label: "Administration", icon: ShieldCheck },
    { href: "/admin/settings", label: "Paramètres", icon: Settings },
  ];

  const links = role === "admin" ? adminLinks : merchantLinks;

  return (
    <nav className="flex flex-wrap items-center gap-2">
      {links.map((item) => {
        const Icon = item.icon;

        return (
          <Link
            key={item.href}
            href={item.href}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-emerald-50 hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <Icon className="h-4 w-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

/* =========================================
   ADD BUTTON
========================================= */

export function AddButton({
  href,
  children = "Ajouter",
}: {
  href: string;
  children?: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-emerald-200/50 transition hover:bg-emerald-600 active:scale-[0.98]"
    >
      <Plus className="h-4 w-4" strokeWidth={2.5} />
      {children}
    </Link>
  );
}

/* =========================================
   SEARCH BOX
========================================= */

export function SearchBox({
  placeholder = "Rechercher...",
}: {
  placeholder?: string;
}) {
  return (
    <div className="relative w-full max-w-md">
      <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

      <input
        type="search"
        placeholder={placeholder}
        className="h-12 w-full rounded-2xl bg-white pl-11 pr-4 text-sm font-medium text-slate-900 shadow-[0_3px_16px_rgba(15,23,42,0.04)] outline-none transition placeholder:font-normal placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500/20"
      />
    </div>
  );
}

/* =========================================
   STATUS BADGE
========================================= */

export function StatusBadge({
  status,
  children,
}: {
  status: "active" | "inactive" | "warning" | "suspended";
  children?: React.ReactNode;
}) {
  const styles = {
    active: "bg-emerald-50 text-emerald-700",
    inactive: "bg-slate-100 text-slate-600",
    warning: "bg-amber-50 text-amber-700",
    suspended: "bg-red-50 text-red-700",
  };

  const labels = {
    active: "Actif",
    inactive: "Inactif",
    warning: "En attente",
    suspended: "Suspendu",
  };

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${styles[status]}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {children || labels[status]}
    </span>
  );
}
