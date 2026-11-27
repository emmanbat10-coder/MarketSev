"use client";

import { useEffect, useState } from "react";
import {
  ArrowRight,
  Compass,
  MapPin,
  Search,
  ShoppingBag,
  Sparkles,
  Store,
} from "lucide-react";

const STORAGE_KEY = "marchiva_welcome_seen";

const rotatingWords = [
  "un téléphone",
  "une robe",
  "un bon plan",
  "une boutique",
];

export default function WelcomeGate() {
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const alreadySeen = localStorage.getItem(STORAGE_KEY);
      setVisible(!alreadySeen);
    } catch {
      setVisible(false);
    }

    setReady(true);
  }, []);

  function enterMarchiva() {
    try {
      localStorage.setItem(STORAGE_KEY, "true");
    } catch {
      // L'accueil reste accessible même si le stockage est indisponible.
    }

    setVisible(false);
  }

  if (!ready || !visible) return null;

  return (
    <div className="wg-root fixed inset-0 z-[9999] overflow-y-auto">
      <style jsx global>{`
        @keyframes wg-rise {
          from { opacity: 0; transform: translateY(26px) scale(.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes wg-blob {
          0%, 100% { transform: translate(0, 0) scale(1); }
          33% { transform: translate(60px, -40px) scale(1.15); }
          66% { transform: translate(-40px, 30px) scale(.92); }
        }
        @keyframes wg-float {
          0%, 100% { transform: translateY(0) rotate(var(--r, 0deg)); }
          50% { transform: translateY(-14px) rotate(var(--r, 0deg)); }
        }
        @keyframes wg-sheen {
          0% { transform: translateX(-160%) skewX(-20deg); }
          55%, 100% { transform: translateX(240%) skewX(-20deg); }
        }
        @keyframes wg-words {
          0%, 20% { transform: translateY(0); }
          25%, 45% { transform: translateY(-1.25em); }
          50%, 70% { transform: translateY(-2.5em); }
          75%, 95% { transform: translateY(-3.75em); }
          100% { transform: translateY(-5em); }
        }
        @keyframes wg-caret {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }
        @keyframes wg-ping {
          0% { transform: scale(1); opacity: .7; }
          80%, 100% { transform: scale(2.8); opacity: 0; }
        }
        @keyframes wg-spin { to { transform: rotate(360deg); } }
        @keyframes wg-glow {
          0%, 100% { box-shadow: 0 14px 40px -8px rgba(255,255,255,.35); }
          50% { box-shadow: 0 18px 54px -6px rgba(255,255,255,.7); }
        }
        @keyframes wg-text {
          to { background-position: 300% 0; }
        }

        .wg-root {
          background:
            radial-gradient(1000px 600px at 10% -10%, #a3e635 0%, transparent 55%),
            radial-gradient(900px 600px at 100% 10%, #22d3ee 0%, transparent 55%),
            radial-gradient(800px 600px at 80% 110%, #fb923c 0%, transparent 55%),
            linear-gradient(135deg, #10b981 0%, #14b8a6 50%, #06b6d4 100%);
        }

        .wg-rise { animation: wg-rise .9s cubic-bezier(.2,.8,.2,1) both; }
        .wg-blob { animation: wg-blob 18s ease-in-out infinite; }
        .wg-float { animation: wg-float 6s ease-in-out infinite; }
        .wg-ping { animation: wg-ping 2s ease-out infinite; }
        .wg-orbit { animation: wg-spin 40s linear infinite; }

        /* ---------- Liquid glass ---------- */
        .wg-glass {
          position: relative;
          background: linear-gradient(
            135deg,
            rgba(255,255,255,.34) 0%,
            rgba(255,255,255,.12) 45%,
            rgba(255,255,255,.2) 100%
          );
          -webkit-backdrop-filter: blur(26px) saturate(180%);
          backdrop-filter: blur(26px) saturate(180%);
          border: 1px solid rgba(255,255,255,.5);
          box-shadow:
            inset 0 1.5px 0 rgba(255,255,255,.75),
            inset 0 -1.5px 0 rgba(255,255,255,.15),
            inset 1.5px 0 0 rgba(255,255,255,.3),
            0 30px 60px -20px rgba(6,78,59,.45);
        }
        .wg-glass::before {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: inherit;
          background:
            radial-gradient(120% 80% at 0% 0%, rgba(255,255,255,.55), transparent 45%),
            radial-gradient(90% 60% at 100% 100%, rgba(255,255,255,.2), transparent 50%);
          pointer-events: none;
          opacity: .75;
        }
        .wg-glass-soft {
          background: linear-gradient(135deg, rgba(255,255,255,.3), rgba(255,255,255,.1));
          -webkit-backdrop-filter: blur(18px) saturate(170%);
          backdrop-filter: blur(18px) saturate(170%);
          border: 1px solid rgba(255,255,255,.45);
          box-shadow:
            inset 0 1px 0 rgba(255,255,255,.7),
            0 14px 30px -12px rgba(6,78,59,.4);
        }

        .wg-grain {
          background-image: radial-gradient(rgba(255,255,255,.22) 1px, transparent 1px);
          background-size: 24px 24px;
          mask-image: radial-gradient(ellipse at 50% 30%, black 20%, transparent 75%);
          -webkit-mask-image: radial-gradient(ellipse at 50% 30%, black 20%, transparent 75%);
        }

        /* ---------- Texte ---------- */
        .wg-shimmer {
          background: linear-gradient(90deg, #fef9c3, #ffffff, #d9f99d, #ffffff, #fef9c3);
          background-size: 300% 100%;
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          animation: wg-text 6s linear infinite;
        }
        .wg-words {
          display: inline-block;
          height: 1.25em;
          overflow: hidden;
          vertical-align: bottom;
        }
        .wg-words-track { display: block; animation: wg-words 10s cubic-bezier(.7,0,.2,1) infinite; }
        .wg-words-track span { display: block; height: 1.25em; line-height: 1.25em; }
        .wg-caret { animation: wg-caret 1s steps(1) infinite; }

        /* ---------- Bouton ---------- */
        .wg-cta {
          position: relative;
          overflow: hidden;
          animation: wg-glow 3.2s ease-in-out infinite;
          transition: transform .25s ease, background .25s ease;
        }
        .wg-cta:hover { transform: translateY(-3px) scale(1.02); }
        .wg-cta:active { transform: scale(.97); }
        .wg-cta::after {
          content: "";
          position: absolute;
          inset: 0;
          background: linear-gradient(110deg, transparent 35%, rgba(16,185,129,.28) 50%, transparent 65%);
          transform: translateX(-160%) skewX(-20deg);
          animation: wg-sheen 4.5s ease-in-out infinite;
          pointer-events: none;
        }

        .wg-chip { transition: transform .3s cubic-bezier(.2,.8,.2,1), background .3s ease; }
        .wg-chip:hover { transform: translateY(-4px); background: rgba(255,255,255,.95); }

        @media (prefers-reduced-motion: reduce) {
          .wg-root *, .wg-root *::before, .wg-root *::after {
            animation-duration: .01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: .01ms !important;
          }
          .wg-words-track { animation: none !important; }
        }
      `}</style>

      <div className="relative flex min-h-[100dvh] flex-col overflow-hidden text-white">
        {/* Fond animé */}
        <div className="wg-grain pointer-events-none absolute inset-0" />
        <div className="wg-blob pointer-events-none absolute -left-24 top-1/4 h-80 w-80 rounded-full bg-lime-300/50 blur-3xl" />
        <div
          className="wg-blob pointer-events-none absolute -right-20 -top-20 h-96 w-96 rounded-full bg-cyan-300/50 blur-3xl"
          style={{ animationDelay: "-6s" }}
        />
        <div
          className="wg-blob pointer-events-none absolute -bottom-32 right-1/4 h-96 w-96 rounded-full bg-orange-300/50 blur-3xl"
          style={{ animationDelay: "-12s" }}
        />

        {/* En-tête */}
        <header className="wg-rise relative z-10 flex items-center justify-between px-5 py-5 sm:px-10">
          <div className="flex items-center gap-3">
            <div className="wg-glass-soft flex h-12 w-12 items-center justify-center rounded-2xl text-white">
              <ShoppingBag size={25} strokeWidth={2.4} />
            </div>
            <div>
              <p className="text-xl font-black tracking-tight drop-shadow-sm">
                MARCHIVA
              </p>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/85">
                Le marché à portée de main
              </p>
            </div>
          </div>

          <span className="wg-glass-soft inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-bold text-white">
            <span className="relative flex h-2 w-2">
              <span className="wg-ping absolute inline-flex h-full w-full rounded-full bg-lime-300" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-lime-300" />
            </span>
            Bienvenue
          </span>
        </header>

        <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-5 pb-10 pt-4 sm:px-10 sm:pb-14">
          <div className="grid w-full items-center gap-12 md:grid-cols-2 md:gap-14">
            {/* ------------------ Texte ------------------ */}
            <section className="text-center md:text-left">
              <div
                className="wg-rise wg-glass-soft mx-auto mb-6 inline-flex max-w-fit items-center gap-2 rounded-full px-4 py-2 md:mx-0"
                style={{ animationDelay: "100ms" }}
              >
                <Sparkles size={15} className="text-yellow-200" />
                <span className="text-xs font-bold">Votre marché, autrement</span>
              </div>

              <h1
                className="wg-rise text-4xl font-black leading-[1.1] tracking-tight drop-shadow-sm sm:text-5xl lg:text-6xl"
                style={{ animationDelay: "180ms" }}
              >
                Tout ce que vous cherchez,
                <span className="wg-shimmer mt-2 block">près de vous.</span>
              </h1>

              <p
                className="wg-rise mx-auto mt-5 max-w-lg text-base leading-7 text-white/90 sm:text-lg md:mx-0"
                style={{ animationDelay: "260ms" }}
              >
                Découvrez des produits, comparez les prix et trouvez des
                boutiques autour de vous avec MARCHIVA.
              </p>

              {/* Mot qui change : donne envie de cliquer */}
              <p
                className="wg-rise mt-5 inline-flex items-center gap-2 text-sm font-semibold text-white/95 sm:text-base"
                style={{ animationDelay: "320ms" }}
              >
                <Search size={17} className="text-yellow-200" />
                <span>Et si vous trouviez</span>
                <span className="wg-words font-black text-yellow-200">
                  <span className="wg-words-track">
                    {rotatingWords.map((word) => (
                      <span key={word}>{word}</span>
                    ))}
                    <span>{rotatingWords[0]}</span>
                  </span>
                </span>
                <span className="wg-caret font-black text-yellow-200">?</span>
              </p>

              <div
                className="wg-rise"
                style={{ animationDelay: "400ms" }}
              >
                <button
                  type="button"
                  onClick={enterMarchiva}
                  className="wg-cta group mt-8 inline-flex w-full items-center justify-center gap-3 rounded-2xl bg-white px-7 py-4 text-base font-extrabold text-emerald-700 sm:w-auto"
                >
                  Découvrir MARCHIVA
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500 text-white transition-transform duration-300 group-hover:translate-x-1">
                    <ArrowRight size={18} />
                  </span>
                </button>

                <p className="mt-4 text-sm text-white/80">
                  Explorez les produits et les boutiques sans inscription
                  obligatoire.
                </p>
              </div>
            </section>

            {/* ------------------ Visuel verre liquide ------------------ */}
            <section
              aria-label="Découverte de MARCHIVA"
              className="wg-rise relative mx-auto w-full max-w-md"
              style={{ animationDelay: "250ms" }}
            >
              <div className="wg-orbit pointer-events-none absolute -inset-6 rounded-full border border-dashed border-white/30" />

              {/* Pastilles flottantes */}
              <div
                className="wg-float wg-glass-soft absolute -left-4 top-10 z-20 hidden items-center gap-2 rounded-2xl px-3 py-2.5 sm:flex"
                style={{ ["--r" as string]: "-5deg" }}
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-emerald-600">
                  <Compass size={17} />
                </span>
                <span className="text-xs font-bold">À deux pas</span>
              </div>

              <div
                className="wg-float wg-glass-soft absolute -right-3 bottom-24 z-20 hidden items-center gap-2 rounded-2xl px-3 py-2.5 sm:flex"
                style={{ ["--r" as string]: "4deg", animationDelay: "-3s" }}
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-orange-500">
                  <Sparkles size={17} />
                </span>
                <span className="text-xs font-bold">Bons plans</span>
              </div>

              {/* Carte principale */}
              <div className="wg-glass relative rounded-[2.5rem] p-5 sm:p-7">
                <div className="relative flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-white/85">
                      Bienvenue sur
                    </p>
                    <p className="text-2xl font-black">MARCHIVA</p>
                  </div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-lg">
                    <ShoppingBag size={26} />
                  </div>
                </div>

                {/* Recherche */}
                <div className="wg-glass-soft relative mt-7 flex items-center gap-3 rounded-2xl px-4 py-3.5">
                  <Search size={19} className="text-white" />
                  <span className="text-sm font-medium text-white/90">
                    Quel produit recherchez-vous ?
                  </span>
                  <span className="wg-caret ml-auto h-5 w-0.5 rounded-full bg-white" />
                </div>

                {/* Rubriques */}
                <div className="relative mt-4 grid grid-cols-3 gap-3">
                  <div className="wg-chip flex cursor-default flex-col items-center gap-2 rounded-2xl bg-white/85 px-2 py-4 shadow-lg shadow-emerald-900/10">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 text-white">
                      <ShoppingBag size={22} />
                    </span>
                    <span className="text-xs font-bold text-slate-800">
                      Produits
                    </span>
                  </div>

                  <div className="wg-chip flex cursor-default flex-col items-center gap-2 rounded-2xl bg-white/85 px-2 py-4 shadow-lg shadow-emerald-900/10">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white">
                      <Store size={22} />
                    </span>
                    <span className="text-xs font-bold text-slate-800">
                      Boutiques
                    </span>
                  </div>

                  <div className="wg-chip flex cursor-default flex-col items-center gap-2 rounded-2xl bg-white/85 px-2 py-4 shadow-lg shadow-emerald-900/10">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 to-sky-500 text-white">
                      <MapPin size={22} />
                    </span>
                    <span className="text-xs font-bold text-slate-800">
                      Autour de moi
                    </span>
                  </div>
                </div>

                {/* Bandeau recherche */}
                <div className="wg-glass-soft relative mt-4 flex items-center gap-3 rounded-2xl p-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600">
                    <Search size={19} />
                  </div>
                  <div>
                    <p className="text-sm font-bold">
                      Votre recherche commence ici
                    </p>
                    <p className="mt-0.5 text-xs text-white/80">
                      Trouvez, comparez et découvrez.
                    </p>
                  </div>
                </div>

                <p className="relative mt-5 text-center text-sm font-semibold text-white/95">
                  Votre prochain coup de cœur vous attend.
                </p>
              </div>
            </section>
          </div>
        </main>

        <footer className="relative z-10 px-5 pb-5 text-center sm:px-10">
          <p className="text-xs text-white/75">
            © {new Date().getFullYear()} MARCHIVA · Votre marché, plus simple.
          </p>
        </footer>
      </div>
    </div>
  );
}