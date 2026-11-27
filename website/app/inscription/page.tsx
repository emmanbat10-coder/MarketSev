"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Lock,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
  User,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function RegisterPage() {
  const router = useRouter();

  const [nom, setNom] = useState("");
  const [telephone, setTelephone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [verificationStep, setVerificationStep] = useState(false);

  const [errorMessage, setErrorMessage] = useState("");

  async function createAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setErrorMessage("");

    if (
      !nom.trim() ||
      !telephone.trim() ||
      !email.trim() ||
      !password.trim()
    ) {
      setErrorMessage("Veuillez remplir tous les champs.");
      return;
    }

    if (password.length < 6) {
      setErrorMessage(
        "Le mot de passe doit contenir au moins 6 caractères."
      );
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanNom = nom.trim();
    const cleanTelephone = telephone.trim();

    try {
      setLoading(true);

      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            full_name: cleanNom,
            role: "client",
          },
        },
      });

      if (error) {
        throw error;
      }

      if (!data.user) {
        throw new Error("Impossible de créer le compte.");
      }

      /*
       * Création du profil client.
       * Si l'insertion échoue, le compte Auth existe quand même.
       * La vérification email reste prioritaire.
       */
      const { error: profileError } = await supabase
        .from("profiles")
        .insert({
          id: data.user.id,
          nom: cleanNom,
          email: cleanEmail,
          telephone: cleanTelephone,
          role: "client",
        });

      if (profileError) {
        console.error(
          "Erreur création profil :",
          profileError
        );
      }

      setEmail(cleanEmail);
      setVerificationStep(true);
    } catch (error: unknown) {
      console.error("Erreur création compte :", error);

      let message =
        error instanceof Error
          ? error.message
          : "Impossible de créer votre compte.";

      const lowerMessage = message.toLowerCase();

      if (
        lowerMessage.includes("already registered") ||
        lowerMessage.includes("user already registered") ||
        lowerMessage.includes("already exists")
      ) {
        message =
          "Cette adresse email est déjà utilisée. Essayez de vous connecter.";
      }

      setErrorMessage(message);
    } finally {
      setLoading(false);
    }
  }

  async function resendVerificationEmail() {
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      setErrorMessage("Adresse email introuvable.");
      return;
    }

    try {
      setResending(true);
      setErrorMessage("");

      const { error } = await supabase.auth.resend({
        type: "signup",
        email: cleanEmail,
      });

      if (error) {
        throw error;
      }

      setErrorMessage("");
      alert(
        "Un nouvel email de confirmation a été envoyé. Vérifiez également votre dossier spam."
      );
    } catch (error: unknown) {
      console.error("Erreur renvoi email :", error);

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Impossible de renvoyer l'email."
      );
    } finally {
      setResending(false);
    }
  }

  function openEmailApp() {
    window.location.href = "mailto:";
  }

  function goBackToRegister() {
    setVerificationStep(false);
    setErrorMessage("");
  }

  if (verificationStep) {
    return (
      <main className="min-h-screen bg-[#F5F9FF] px-5 py-6">
        <div className="mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-2xl flex-col">
          {/* RETOUR */}
          <button
            type="button"
            onClick={goBackToRegister}
            className="flex h-11 w-11 items-center justify-center rounded-[14px] border border-[#E2E8F0] bg-white text-[#0F172A] shadow-sm transition hover:bg-slate-50"
            aria-label="Retour"
          >
            <ArrowLeft size={22} />
          </button>

          <div className="flex flex-1 flex-col items-center pt-8">
            {/* ICÔNE EMAIL */}
            <div className="flex h-[88px] w-[88px] items-center justify-center rounded-[27px] bg-[#DCFCE7]">
              <Mail
                size={43}
                className="text-[#22C55E]"
              />
            </div>

            {/* TITRE */}
            <h1 className="mt-5 text-center text-[27px] font-extrabold tracking-tight text-[#0F172A]">
              Vérifiez votre email
            </h1>

            <p className="mt-2 text-center text-sm leading-6 text-[#64748B]">
              Nous avons envoyé un lien de
              <br />
              confirmation à :
            </p>

            {/* EMAIL */}
            <div className="mt-[18px] flex w-full items-center justify-center rounded-[15px] border border-[#BBF7D0] bg-[#ECFDF5] px-4 py-3.5">
              <Mail
                size={20}
                className="shrink-0 text-[#22C55E]"
              />

              <span className="ml-2 break-all text-center text-sm font-bold text-[#166534]">
                {email}
              </span>
            </div>

            {/* INSTRUCTIONS */}
            <div className="mt-5 w-full rounded-[18px] border border-[#E2E8F0] bg-white p-4 shadow-sm">
              <div className="flex gap-3">
                <div className="flex h-[43px] w-[43px] shrink-0 items-center justify-center rounded-[13px] bg-[#ECFDF5]">
                  <ShieldCheck
                    size={22}
                    className="text-[#22C55E]"
                  />
                </div>

                <div>
                  <h2 className="text-[15px] font-extrabold text-[#0F172A]">
                    Comment faire ?
                  </h2>

                  <p className="mt-2 text-[13px] leading-5 text-[#64748B]">
                    1. Ouvrez votre boîte mail.
                    <br />
                    <br />
                    2. Recherchez l&apos;email envoyé
                    par MARCHIVA.
                    <br />
                    <br />
                    3. Cliquez sur le lien de
                    confirmation.
                    <br />
                    <br />
                    4. Revenez ensuite sur le site.
                  </p>
                </div>
              </div>
            </div>

            {/* OUVRIR EMAIL */}
            <button
              type="button"
              onClick={openEmailApp}
              className="mt-[18px] flex h-[54px] w-full items-center justify-center rounded-[15px] border-[1.5px] border-[#BFDBFE] bg-white text-[#208AEF] transition hover:bg-blue-50"
            >
              <Mail size={20} />

              <span className="mx-2 text-sm font-extrabold">
                Ouvrir ma boîte mail
              </span>

              <ExternalLink size={18} />
            </button>

            {/* J'AI VÉRIFIÉ */}
            <button
              type="button"
              onClick={() => router.replace("/auth/login")}
              className="mt-3 flex h-14 w-full items-center justify-center rounded-[15px] bg-[#22C55E] text-white shadow-sm transition hover:bg-[#1FAF5A]"
            >
              <CheckCircle2 size={21} />

              <span className="ml-2 text-[15px] font-extrabold">
                J&apos;ai vérifié mon email
              </span>
            </button>

            {/* RENVOYER */}
            <button
              type="button"
              onClick={resendVerificationEmail}
              disabled={resending}
              className="mt-1 flex h-[52px] items-center justify-center px-4 text-[#22C55E] transition hover:opacity-70 disabled:opacity-50"
            >
              {resending ? (
                <Loader2
                  size={18}
                  className="animate-spin"
                />
              ) : (
                <RefreshCw size={18} />
              )}

              <span className="ml-2 text-sm font-bold">
                {resending
                  ? "Envoi en cours..."
                  : "Renvoyer l'email"}
              </span>
            </button>

            {/* ERREUR */}
            {errorMessage && (
              <div className="mt-2 w-full rounded-[14px] border border-red-200 bg-red-50 px-4 py-3 text-center text-sm text-red-600">
                {errorMessage}
              </div>
            )}

            {/* AIDE */}
            <p className="mt-3 max-w-md px-4 text-center text-xs leading-[18px] text-[#64748B]">
              Vous ne trouvez pas l&apos;email ?
              Vérifiez votre dossier spam ou
              courrier indésirable.
            </p>

            {/* SÉCURITÉ */}
            <p className="mt-6 max-w-md px-3 text-center text-[11px] leading-[17px] text-[#94A3B8]">
              🔒 Votre compte est protégé par
              la vérification de votre adresse
              email.
            </p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F5F9FF] px-5 py-6">
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-2xl flex-col">
        {/* RETOUR */}
        <button
          type="button"
          onClick={() => router.back()}
          className="flex h-11 w-11 items-center justify-center rounded-[14px] border border-[#E2E8F0] bg-white text-[#0F172A] shadow-sm transition hover:bg-slate-50"
          aria-label="Retour"
        >
          <ArrowLeft size={22} />
        </button>

        <div className="flex flex-1 flex-col justify-center pb-10 pt-6">
          {/* LOGO */}
          <div className="mb-4 flex justify-center">
            <div className="flex h-[88px] w-[88px] items-center justify-center overflow-hidden rounded-[27px] border border-[#E2E8F0] bg-white shadow-sm">
              <img
                src="/logo-marchiva.jpeg"
                alt="MARCHIVA"
                className="h-[70px] w-[70px] object-contain"
              />
            </div>
          </div>

          <p className="text-center text-[17px] font-extrabold text-[#22C55E]">
            MARCHIVA
          </p>

          {/* TITRE */}
          <h1 className="mt-3 text-center text-[28px] font-extrabold tracking-tight text-[#0F172A]">
            Créer un compte
          </h1>

          <p className="mx-auto mt-2 max-w-md text-center text-sm leading-[21px] text-[#64748B]">
            Rejoignez MARCHIVA et découvrez les
            produits disponibles près de vous.
          </p>

          {/* FORMULAIRE */}
          <form
            onSubmit={createAccount}
            className="mt-7 rounded-[22px] border border-[#E2E8F0] bg-white p-[18px] shadow-sm"
          >
            {/* NOM */}
            <label
              htmlFor="nom"
              className="mb-2 block text-[13px] font-bold text-[#334155]"
            >
              Nom complet
            </label>

            <div className="mb-4 flex min-h-[55px] items-center rounded-[15px] border border-[#E2E8F0] bg-[#F8FAFC] focus-within:border-[#22C55E]">
              <div className="flex w-12 shrink-0 items-center justify-center">
                <User
                  size={20}
                  className="text-[#22C55E]"
                />
              </div>

              <input
                id="nom"
                type="text"
                placeholder="Nom complet"
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                autoComplete="name"
                className="h-[53px] min-w-0 flex-1 bg-transparent pr-3 text-[15px] text-[#111827] outline-none placeholder:text-[#94A3B8]"
              />
            </div>

            {/* TELEPHONE */}
            <label
              htmlFor="telephone"
              className="mb-2 block text-[13px] font-bold text-[#334155]"
            >
              Téléphone
            </label>

            <div className="mb-4 flex min-h-[55px] items-center rounded-[15px] border border-[#E2E8F0] bg-[#F8FAFC] focus-within:border-[#22C55E]">
              <div className="flex w-12 shrink-0 items-center justify-center">
                <Phone
                  size={20}
                  className="text-[#22C55E]"
                />
              </div>

              <input
                id="telephone"
                type="tel"
                placeholder="Téléphone"
                value={telephone}
                onChange={(e) =>
                  setTelephone(e.target.value)
                }
                autoComplete="tel"
                className="h-[53px] min-w-0 flex-1 bg-transparent pr-3 text-[15px] text-[#111827] outline-none placeholder:text-[#94A3B8]"
              />
            </div>

            {/* EMAIL */}
            <label
              htmlFor="email"
              className="mb-2 block text-[13px] font-bold text-[#334155]"
            >
              Email
            </label>

            <div className="mb-4 flex min-h-[55px] items-center rounded-[15px] border border-[#E2E8F0] bg-[#F8FAFC] focus-within:border-[#22C55E]">
              <div className="flex w-12 shrink-0 items-center justify-center">
                <Mail
                  size={20}
                  className="text-[#22C55E]"
                />
              </div>

              <input
                id="email"
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                className="h-[53px] min-w-0 flex-1 bg-transparent pr-3 text-[15px] text-[#111827] outline-none placeholder:text-[#94A3B8]"
              />
            </div>

            {/* MOT DE PASSE */}
            <label
              htmlFor="password"
              className="mb-2 block text-[13px] font-bold text-[#334155]"
            >
              Mot de passe
            </label>

            <div className="flex min-h-[55px] items-center rounded-[15px] border border-[#E2E8F0] bg-[#F8FAFC] focus-within:border-[#22C55E]">
              <div className="flex w-12 shrink-0 items-center justify-center">
                <Lock
                  size={20}
                  className="text-[#22C55E]"
                />
              </div>

              <input
                id="password"
                type="password"
                placeholder="Mot de passe"
                value={password}
                onChange={(e) =>
                  setPassword(e.target.value)
                }
                autoComplete="new-password"
                className="h-[53px] min-w-0 flex-1 bg-transparent pr-3 text-[15px] text-[#111827] outline-none placeholder:text-[#94A3B8]"
              />
            </div>

            {/* ERREUR */}
            {errorMessage && (
              <div className="mt-4 rounded-[14px] border border-red-200 bg-red-50 px-4 py-3 text-sm leading-5 text-red-600">
                {errorMessage}
              </div>
            )}

            {/* BOUTON */}
            <button
              type="submit"
              disabled={loading}
              className="mt-5 flex min-h-[56px] w-full items-center justify-center rounded-[16px] bg-[#22C55E] px-4 text-base font-extrabold text-white shadow-sm transition hover:bg-[#1FAF5A] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? (
                <Loader2
                  size={21}
                  className="animate-spin"
                />
              ) : (
                "Créer mon compte"
              )}
            </button>

            {/* SÉCURITÉ */}
            <div className="mt-4 flex items-center justify-center gap-2">
              <ShieldCheck
                size={17}
                className="text-[#22C55E]"
              />

              <span className="text-xs text-[#64748B]">
                Votre inscription est sécurisée
              </span>
            </div>
          </form>

          {/* CONNEXION */}
          <div className="mt-6 text-center">
            <span className="text-sm text-[#64748B]">
              J&apos;ai déjà un compte ?{" "}
            </span>

            <Link
              href="/auth/login"
              className="text-sm font-bold text-[#1565C0] hover:underline"
            >
              Se connecter
            </Link>
          </div>

          {/* FOOTER */}
          <div className="mt-8 text-center">
            <p className="text-xs font-bold text-[#22C55E]">
              MARCHIVA 🇨🇩
            </p>

            <p className="mt-1 text-[11px] text-[#94A3B8]">
              Votre marché en ligne en RDC
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}