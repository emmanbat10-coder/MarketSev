"use client";

import { FormEvent, Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  Store,
  Loader2,
} from "lucide-react";
import { supabase } from "../../../lib/supabase";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const redirectParam =
    searchParams.get("redirect");

  const safeRedirect =
    redirectParam &&
    redirectParam.startsWith("/") &&
    !redirectParam.startsWith("//")
      ? redirectParam
      : null;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] =
    useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");

    if (!email.trim() || !password) {
      setError(
        "Veuillez remplir votre adresse email et votre mot de passe."
      );
      return;
    }

    setLoading(true);

    try {
      const cleanEmail =
        email.trim().toLowerCase();

      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

      if (loginError) {
        let message =
          loginError.message;

        if (
          message
            .toLowerCase()
            .includes("email not confirmed")
        ) {
          message =
            "Votre adresse email n'est pas encore vérifiée. Vérifiez votre boîte mail puis réessayez.";
        }

        setError(message);
        return;
      }

      const user = data.user;

      if (!user) {
        setError(
          "Utilisateur introuvable."
        );
        return;
      }

      if (!user.email_confirmed_at) {
        setError(
          "Veuillez confirmer votre adresse email avant de vous connecter."
        );

        await supabase.auth.signOut();
        return;
      }

      const {
        data: roleData,
        error: roleError,
      } = await supabase
        .from("roles")
        .select(
          "role, status, is_suspended"
        )
        .eq("user_id", user.id)
        .maybeSingle();

      if (roleError) {
        setError(
          "Impossible de vérifier les autorisations de votre compte."
        );

        await supabase.auth.signOut();
        return;
      }

      const role =
        roleData?.role || "client";

      const status =
        roleData?.status;

      const isSuspended =
        roleData?.is_suspended === true;

      if (
        isSuspended ||
        status === "suspended"
      ) {
        setError(
          "Votre compte est suspendu. Veuillez contacter MARCHIVA."
        );

        await supabase.auth.signOut();
        return;
      }

      if (
        (role === "super_admin" ||
          role === "admin") &&
        status &&
        status !== "active"
      ) {
        setError(
          "Votre compte administrateur n'est pas actif."
        );

        await supabase.auth.signOut();
        return;
      }

      /*
       * IMPORTANT :
       * Les administrateurs restent prioritaires.
       * Pour les autres comptes, on respecte la
       * destination sécurisée demandée dans l'URL.
       */

      if (role === "super_admin") {
        router.replace("/admin");
        return;
      }

      if (role === "admin") {
        router.replace("/admin");
        return;
      }

      if (safeRedirect) {
        router.replace(safeRedirect);
        return;
      }

      if (role === "merchant") {
        router.replace("/merchant");
        return;
      }

      router.replace("/profil");
    } catch (loginError) {
      console.error(
        "Erreur connexion :",
        loginError
      );

      setError(
        "Une erreur est survenue pendant la connexion. Veuillez réessayer."
      );
    } finally {
      setLoading(false);
    }
  }

  function goBack() {
    router.back();
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto flex min-h-screen w-full max-w-2xl flex-col px-5 py-6 sm:px-8 sm:py-8 lg:max-w-3xl">
        <button
          type="button"
          onClick={goBack}
          className="flex h-11 w-11 items-center justify-center rounded-[14px] border border-slate-200 bg-white text-slate-900 shadow-sm transition hover:bg-slate-50"
          aria-label="Retour"
        >
          <ArrowLeft className="h-[21px] w-[21px]" />
        </button>

        <div className="flex flex-1 flex-col items-center">
          <div className="mt-6 flex h-24 w-24 items-center justify-center rounded-[28px] border border-slate-200 bg-white shadow-sm sm:mt-8">
            <img
              src="/logo-marchiva.jpeg"
              alt="MARCHIVA"
              className="h-[75px] w-[75px] object-contain"
            />
          </div>

          <p className="mt-3.5 text-center text-[17px] font-extrabold text-green-500">
            MARCHIVA
          </p>

          <h1 className="mt-1.5 text-center text-[28px] font-extrabold tracking-tight text-slate-900">
            Bienvenue !
          </h1>

          <p className="mt-2 max-w-md px-2 text-center text-sm leading-[21px] text-slate-500">
            Connectez-vous à votre espace commerçant
            pour gérer votre boutique.
          </p>

          {safeRedirect ===
            "/merchant/create-store" && (
            <div className="mt-5 w-full rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-center text-sm font-semibold text-emerald-700">
              Connectez-vous pour créer votre boutique.
            </div>
          )}

          <div className="mt-6 w-full rounded-[22px] border border-slate-200 bg-white p-[18px] shadow-sm sm:p-6">
            <form
              onSubmit={handleLogin}
              className="w-full"
            >
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-[13px] font-bold text-slate-700"
                >
                  Adresse email
                </label>

                <div className="flex min-h-[55px] items-center rounded-[15px] border border-slate-200 bg-slate-50 transition focus-within:border-green-400 focus-within:ring-4 focus-within:ring-green-500/10">
                  <div className="flex h-[53px] w-12 items-center justify-center">
                    <Mail className="h-5 w-5 text-green-500" />
                  </div>

                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(event) =>
                      setEmail(
                        event.target.value
                      )
                    }
                    placeholder="exemple@email.com"
                    autoComplete="email"
                    autoCapitalize="none"
                    className="min-h-[53px] flex-1 bg-transparent pr-3 text-[15px] text-slate-900 outline-none placeholder:text-slate-400"
                  />
                </div>
              </div>

              <div className="mt-[17px]">
                <label
                  htmlFor="password"
                  className="mb-2 block text-[13px] font-bold text-slate-700"
                >
                  Mot de passe
                </label>

                <div className="flex min-h-[55px] items-center rounded-[15px] border border-slate-200 bg-slate-50 transition focus-within:border-green-400 focus-within:ring-4 focus-within:ring-green-500/10">
                  <div className="flex h-[53px] w-12 items-center justify-center">
                    <Lock className="h-5 w-5 text-green-500" />
                  </div>

                  <input
                    id="password"
                    type={
                      showPassword
                        ? "text"
                        : "password"
                    }
                    value={password}
                    onChange={(event) =>
                      setPassword(
                        event.target.value
                      )
                    }
                    placeholder="Votre mot de passe"
                    autoComplete="current-password"
                    className="min-h-[53px] flex-1 bg-transparent pr-1 text-[15px] text-slate-900 outline-none placeholder:text-slate-400"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword(
                        (value) => !value
                      )
                    }
                    className="flex h-[53px] w-12 items-center justify-center text-slate-500"
                    aria-label={
                      showPassword
                        ? "Masquer le mot de passe"
                        : "Afficher le mot de passe"
                    }
                  >
                    {showPassword ? (
                      <EyeOff className="h-[21px] w-[21px]" />
                    ) : (
                      <Eye className="h-[21px] w-[21px]" />
                    )}
                  </button>
                </div>

                <div className="mt-2.5 flex justify-end">
                  <Link
                    href="/auth/forgot-password"
                    className="text-xs font-semibold text-green-600 hover:text-green-700"
                  >
                    Mot de passe oublié ?
                  </Link>
                </div>
              </div>

              {error && (
                <div className="mt-4 rounded-[14px] border border-red-100 bg-red-50 px-4 py-3 text-sm leading-5 text-red-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-green-500 text-[15px] font-extrabold text-white shadow-lg shadow-green-500/20 transition hover:bg-green-600 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Connexion...
                  </>
                ) : (
                  <>
                    <LogIn className="h-5 w-5" />
                    Se connecter
                  </>
                )}
              </button>

              <div className="mt-[15px] flex items-center justify-center">
                <ShieldCheck className="h-[17px] w-[17px] text-green-500" />

                <span className="ml-1.5 text-[11px] text-slate-500">
                  Votre connexion est sécurisée
                </span>
              </div>
            </form>
          </div>

          <div className="mt-6 w-full text-center">
            <p className="mb-3 text-[13px] text-slate-500">
              Vous n&apos;avez pas encore de boutique ?
            </p>

            <Link
              href="/merchant/create-store"
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border-[1.5px] border-green-200 bg-white text-sm font-extrabold text-green-600 transition hover:bg-green-50"
            >
              <Store className="h-5 w-5" />
              Créer ma boutique
            </Link>
          </div>

          <div className="mt-8 pb-1 text-center">
            <p className="text-sm font-extrabold text-slate-900">
              MARCHIVA 🇨🇩
            </p>

            <p className="mt-1 text-[11px] text-slate-400">
              Votre marché en ligne en RDC
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-slate-50">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-green-500" />
            Chargement...
          </div>
        </main>
      }
    >
      <LoginContent />
    </Suspense>
  );
}