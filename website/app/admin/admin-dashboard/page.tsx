
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Users,
  Store,
  Package,
  Tags,
  Bell,
  ShieldCheck,
  LogOut,
  Loader2,
  ChevronRight,
  ArrowUpRight,
  Sparkles,
  LockKeyhole,
  Activity,
  LayoutGrid,
  CheckCircle2,
  Zap,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

type Profile = {
  nom: string | null;
  email: string | null;
};

const sections = [
  {
    title: "Utilisateurs",
    description: "Gérez les comptes utilisateurs et leurs autorisations.",
    href: "/admin/users",
    icon: Users,
    number: "01",
    theme: "mint",
  },
  {
    title: "Boutiques",
    description: "Gérez les boutiques et les marchands de la plateforme.",
    href: "/admin/merchants",
    icon: Store,
    number: "02",
    theme: "blue",
  },
  {
    title: "Produits",
    description: "Contrôlez les produits publiés sur la plateforme.",
    href: "/admin/products",
    icon: Package,
    number: "03",
    theme: "amber",
  },
  {
    title: "Catégories",
    description: "Organisez les catégories et sous-catégories.",
    href: "/admin/categories",
    icon: Tags,
    number: "04",
    theme: "violet",
  },
  {
    title: "Notifications",
    description: "Gérez les communications destinées aux utilisateurs.",
    href: "/admin/notifications",
    icon: Bell,
    number: "05",
    theme: "rose",
  },
] as const;

export default function AdminDashboardPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError) throw sessionError;

        if (!session?.user) {
          router.replace("/auth/login");
          return;
        }

        const { data: roleData, error: roleError } = await supabase
          .from("roles")
          .select("role,status,is_suspended")
          .eq("user_id", session.user.id)
          .maybeSingle();

        if (roleError) throw roleError;

        if (!roleData) {
          router.replace("/");
          return;
        }

        if (roleData.role === "super_admin") {
          router.replace("/admin/dashboard");
          return;
        }

        if (
          roleData.role !== "admin" ||
          roleData.status !== "active" ||
          roleData.is_suspended === true
        ) {
          router.replace("/");
          return;
        }

        const { data: profileData, error: profileError } =
          await supabase
            .from("profiles")
            .select("nom,email")
            .eq("id", session.user.id)
            .maybeSingle();

        if (profileError) throw profileError;

        if (active) {
          setProfile({
            nom: profileData?.nom ?? null,
            email: profileData?.email ?? session.user.email ?? null,
          });
        }
      } catch (error) {
        console.error("Erreur de chargement du tableau de bord :", error);
        router.replace("/auth/login");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();

    return () => {
      active = false;
    };
  }, [router]);

  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      const { error } = await supabase.auth.signOut();

      if (error) throw error;

      router.replace("/auth/login");
    } catch (error) {
      console.error("Erreur de déconnexion :", error);
      setLoggingOut(false);
    }
  }

  const displayName =
    profile?.nom?.trim() ||
    profile?.email?.split("@")[0] ||
    "Administrateur";

  if (loading) {
    return (
      <main className="ms-page ms-loading-page">
        <LiquidGlassStyles />

        <div className="ms-loading-card">
          <div className="ms-logo">
            <Store size={29} />
          </div>

          <Loader2 className="ms-spinner" size={27} />

          <h1>Préparation de votre espace</h1>

          <p>Vérification sécurisée de votre session...</p>

          <div className="ms-loading-line" />
        </div>
      </main>
    );
  }

  return (
    <main className="ms-page">
      <LiquidGlassStyles />

      <div className="ms-container">
        {/* EN-TÊTE DU SITE */}
        <header className="ms-header">
          <div className="ms-brand">
            <div className="ms-logo">
              <Store size={28} strokeWidth={1.8} />
            </div>

            <div>
              <h1>MARCHIVA</h1>
              <p>Espace administrateur</p>
            </div>
          </div>

          <div className="ms-header-right">
            <div className="ms-status">
              <span className="ms-status-dot" />
              <span>Connecté</span>
            </div>

            <div className="ms-profile">
              <div className="ms-avatar">
                {displayName.charAt(0).toUpperCase()}
              </div>

              <div className="ms-profile-info">
                <strong>{displayName}</strong>
                <span>Administrateur</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="ms-logout"
            >
              {loggingOut ? (
                <Loader2 size={17} className="ms-spinner" />
              ) : (
                <LogOut size={17} />
              )}
              <span>
                {loggingOut ? "Déconnexion..." : "Déconnexion"}
              </span>
            </button>
          </div>
        </header>

        {/* BANNIÈRE LIQUID GLASS */}
        <section className="ms-hero">
          <div className="ms-hero-decoration ms-orb-one" />
          <div className="ms-hero-decoration ms-orb-two" />
          <div className="ms-hero-decoration ms-ring" />

          <div className="ms-hero-content">
            <div className="ms-hero-label">
              <Sparkles size={15} />
              ESPACE ADMINISTRATEUR
            </div>

            <p className="ms-greeting">Bonjour,</p>

            <h2>
              {displayName}
              <span className="ms-wave"> 👋</span>
            </h2>

            <p className="ms-hero-description">
              Bienvenue dans votre espace d’administration MARCHIVA.
              Gérez votre plateforme avec simplicité, visibilité et
              sécurité.
            </p>

            <div className="ms-hero-features">
              <div className="ms-feature">
                <div className="ms-feature-icon">
                  <ShieldCheck size={23} />
                </div>
                <div>
                  <strong>Accès sécurisé</strong>
                  <span>Espace administrateur</span>
                </div>
              </div>

              <div className="ms-feature">
                <div className="ms-feature-icon">
                  <Zap size={23} />
                </div>
                <div>
                  <strong>Gestion simplifiée</strong>
                  <span>Tous vos outils réunis</span>
                </div>
              </div>

              <div className="ms-feature">
                <div className="ms-feature-icon">
                  <Activity size={23} />
                </div>
                <div>
                  <strong>Votre plateforme</strong>
                  <span>Un espace centralisé</span>
                </div>
              </div>
            </div>
          </div>

          <div className="ms-hero-art" aria-hidden="true">
            <div className="ms-art-circle ms-art-circle-one" />
            <div className="ms-art-circle ms-art-circle-two" />

            <div className="ms-art-main">
              <ShieldCheck size={72} strokeWidth={1.35} />
            </div>

            <div className="ms-art-floating ms-art-top">
              <Activity size={26} />
            </div>

            <div className="ms-art-floating ms-art-bottom">
              <CheckCircle2 size={25} />
            </div>
          </div>
        </section>

        {/* TITRE */}
        <section className="ms-section-heading">
          <div className="ms-heading-left">
            <div className="ms-heading-icon">
              <LayoutGrid size={24} />
            </div>

            <div>
              <h2>Gestion de la plateforme</h2>
              <p>
                Accédez rapidement aux différentes rubriques de
                l’administration.
              </p>
            </div>
          </div>

          <div className="ms-section-count">
            <LockKeyhole size={16} />
            <span>{sections.length} rubriques disponibles</span>
          </div>
        </section>

        {/* RUBRIQUES DU SITE WEB */}
        <section className="ms-grid" aria-label="Gestion de la plateforme">
          {sections.map((section, index) => {
            const Icon = section.icon;

            return (
              <button
                key={section.href}
                type="button"
                onClick={() => router.push(section.href)}
                className={`ms-card ms-${section.theme}`}
                style={
                  {
                    "--delay": `${index * 90 + 100}ms`,
                  } as React.CSSProperties
                }
              >
                <div className="ms-card-decoration" />

                <div className="ms-card-top">
                  <div className="ms-card-icon">
                    <Icon size={30} strokeWidth={1.9} />
                  </div>

                  <span className="ms-card-number">
                    {section.number}
                  </span>
                </div>

                <div className="ms-card-content">
                  <h3>{section.title}</h3>
                  <p>{section.description}</p>
                </div>

                <div className="ms-card-action">
                  <span>Ouvrir la rubrique</span>

                  <span className="ms-arrow">
                    <ChevronRight size={19} />
                  </span>
                </div>

                <ArrowUpRight className="ms-card-corner" size={19} />
              </button>
            );
          })}
        </section>

        {/* PIED DE PAGE */}
        <footer className="ms-footer">
          <div className="ms-footer-brand">
            <div className="ms-footer-shield">
              <ShieldCheck size={25} />
            </div>

            <div>
              <strong>Votre sécurité, notre priorité</strong>
              <p>
                MARCHIVA · Espace administrateur sécurisé
              </p>
            </div>
          </div>

          <div className="ms-footer-status">
            <span className="ms-status-dot" />
            <span>Session administrateur</span>
          </div>
        </footer>

        <div className="ms-copyright">
          <strong>MARCHIVA</strong>
          <span>•</span>
          <span>Administration de la plateforme</span>
        </div>
      </div>
    </main>
  );
}

function LiquidGlassStyles() {
  return (
    <style jsx global>{`
      .ms-page {
        --ms-teal: #079f98;
        --ms-turquoise: #27dec5;
        --ms-lagoon: #006f78;
        --ms-text: #173b4d;
        --ms-muted: #688592;

        position: relative;
        isolation: isolate;
        min-height: 100vh;
        overflow: hidden;
        color: var(--ms-text);
        background:
          radial-gradient(
            ellipse at 8% 5%,
            rgba(74, 229, 213, 0.24),
            transparent 32%
          ),
          radial-gradient(
            ellipse at 95% 16%,
            rgba(117, 214, 255, 0.2),
            transparent 29%
          ),
          radial-gradient(
            ellipse at 55% 95%,
            rgba(143, 255, 220, 0.2),
            transparent 35%
          ),
          linear-gradient(145deg, #f5ffff 0%, #f7fbff 48%, #effff9 100%);
      }

      .ms-page::before,
      .ms-page::after {
        position: absolute;
        z-index: -1;
        pointer-events: none;
        content: "";
        border-radius: 50%;
      }

      .ms-page::before {
        top: 180px;
        right: -180px;
        width: 440px;
        height: 440px;
        background: rgba(33, 221, 196, 0.1);
        filter: blur(70px);
        animation: ms-drift 16s ease-in-out infinite alternate;
      }

      .ms-page::after {
        bottom: -180px;
        left: -140px;
        width: 400px;
        height: 400px;
        background: rgba(97, 190, 255, 0.12);
        filter: blur(75px);
        animation: ms-drift 19s ease-in-out infinite alternate-reverse;
      }

      .ms-container {
        width: 100%;
        max-width: 1600px;
        margin: 0 auto;
        padding: 28px 38px 20px;
      }

      .ms-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 20px;
        margin-bottom: 30px;
        animation: ms-fade 0.6s ease both;
      }

      .ms-brand {
        display: flex;
        align-items: center;
        gap: 13px;
      }

      .ms-logo {
        position: relative;
        display: grid;
        width: 54px;
        height: 54px;
        flex-shrink: 0;
        place-items: center;
        overflow: hidden;
        border: 1px solid rgba(255, 255, 255, 0.8);
        border-radius: 18px;
        color: white;
        background: linear-gradient(145deg, #45e9cb, #009b96 78%);
        box-shadow:
          0 9px 25px rgba(0, 159, 149, 0.2),
          inset 0 1px 0 rgba(255, 255, 255, 0.6);
      }

      .ms-logo::after {
        position: absolute;
        inset: 0;
        content: "";
        pointer-events: none;
        background: linear-gradient(
          125deg,
          rgba(255, 255, 255, 0.3),
          transparent 50%
        );
      }

      .ms-brand h1 {
        margin: 0;
        color: #173b4d;
        font-size: 25px;
        font-weight: 900;
        letter-spacing: -0.8px;
      }

      .ms-brand p {
        margin: 3px 0 0;
        color: #718b97;
        font-size: 13px;
      }

      .ms-header-right {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 12px;
        flex-wrap: wrap;
      }

      .ms-status,
      .ms-profile,
      .ms-section-count,
      .ms-footer {
        border: 1px solid rgba(255, 255, 255, 0.84);
        background: rgba(255, 255, 255, 0.58);
        box-shadow:
          0 8px 26px rgba(28, 118, 134, 0.055),
          inset 0 1px 0 rgba(255, 255, 255, 0.95);
        -webkit-backdrop-filter: blur(22px) saturate(155%);
        backdrop-filter: blur(22px) saturate(155%);
      }

      .ms-status {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 12px 15px;
        border-radius: 999px;
        color: #527b80;
        font-size: 12px;
        font-weight: 700;
      }

      .ms-status-dot {
        position: relative;
        display: inline-block;
        width: 8px;
        height: 8px;
        flex-shrink: 0;
        border-radius: 50%;
        background: #13b981;
        box-shadow: 0 0 0 4px rgba(19, 185, 129, 0.1);
      }

      .ms-status-dot::after {
        position: absolute;
        inset: -4px;
        content: "";
        border: 1px solid rgba(19, 185, 129, 0.5);
        border-radius: 50%;
        animation: ms-ping 2s ease-out infinite;
      }

      .ms-profile {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 7px 15px 7px 7px;
        border-radius: 999px;
      }

      .ms-avatar {
        display: grid;
        width: 39px;
        height: 39px;
        flex-shrink: 0;
        place-items: center;
        border: 1px solid rgba(255, 255, 255, 0.8);
        border-radius: 50%;
        color: white;
        background: linear-gradient(145deg, #61e9c8, #009a99);
        font-weight: 800;
        box-shadow: 0 4px 13px rgba(0, 153, 145, 0.18);
      }

      .ms-profile-info {
        display: flex;
        min-width: 0;
        flex-direction: column;
        gap: 3px;
      }

      .ms-profile-info strong {
        max-width: 180px;
        overflow: hidden;
        color: #244b5a;
        font-size: 12px;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .ms-profile-info span {
        color: #7b949d;
        font-size: 11px;
      }

      .ms-logout {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        min-height: 45px;
        padding: 0 15px;
        border: 1px solid rgba(255, 119, 119, 0.22);
        border-radius: 15px;
        color: #d64e60;
        background: rgba(255, 255, 255, 0.72);
        box-shadow: 0 5px 18px rgba(218, 75, 91, 0.045);
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        transition: 0.25s ease;
      }

      .ms-logout:hover {
        transform: translateY(-2px);
        background: #fff0f2;
        box-shadow: 0 8px 22px rgba(218, 75, 91, 0.1);
      }

      .ms-logout:disabled {
        cursor: wait;
        opacity: 0.7;
      }

      .ms-hero {
        position: relative;
        isolation: isolate;
        overflow: hidden;
        padding: 39px 42px;
        border: 1px solid rgba(255, 255, 255, 0.7);
        border-radius: 28px;
        color: white;
        background:
          radial-gradient(
            ellipse at 84% 4%,
            rgba(184, 255, 230, 0.68),
            transparent 29%
          ),
          radial-gradient(
            ellipse at 93% 105%,
            rgba(29, 245, 201, 0.75),
            transparent 40%
          ),
          linear-gradient(
            115deg,
            #006e77 0%,
            #008d91 36%,
            #08b9a8 70%,
            #35dfbd 100%
          );
        box-shadow:
          0 22px 55px rgba(0, 137, 139, 0.16),
          inset 0 1px 0 rgba(255, 255, 255, 0.45);
        animation: ms-rise 0.75s cubic-bezier(0.2, 0.8, 0.2, 1) both;
      }

      .ms-hero::before {
        position: absolute;
        z-index: -1;
        top: -220px;
        right: -80px;
        width: 530px;
        height: 530px;
        content: "";
        border: 1px solid rgba(255, 255, 255, 0.23);
        border-radius: 50%;
        background: radial-gradient(
          circle,
          rgba(255, 255, 255, 0.13),
          transparent 68%
        );
        animation: ms-drift 18s ease-in-out infinite alternate;
      }

      .ms-hero::after {
        position: absolute;
        z-index: -1;
        right: 9%;
        bottom: -290px;
        width: 650px;
        height: 390px;
        content: "";
        border: 1px solid rgba(255, 255, 255, 0.22);
        border-radius: 50%;
        background: rgba(146, 255, 228, 0.08);
        transform: rotate(-18deg);
      }

      .ms-hero-decoration {
        position: absolute;
        pointer-events: none;
        border: 1px solid rgba(255, 255, 255, 0.2);
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.06);
        -webkit-backdrop-filter: blur(9px);
        backdrop-filter: blur(9px);
      }

      .ms-orb-one {
        top: 38px;
        right: 17%;
        width: 150px;
        height: 150px;
        animation: ms-float 7s ease-in-out infinite;
      }

      .ms-orb-two {
        right: 35%;
        bottom: 23px;
        width: 43px;
        height: 43px;
        background: rgba(255, 255, 255, 0.16);
        animation: ms-float 5s ease-in-out infinite reverse;
      }

      .ms-ring {
        top: 52px;
        right: 8%;
        width: 90px;
        height: 90px;
        border-color: rgba(255, 255, 255, 0.28);
        background: transparent;
      }

      .ms-hero-content {
        position: relative;
        z-index: 2;
        max-width: 750px;
      }

      .ms-hero-label {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 8px 13px;
        border: 1px solid rgba(255, 255, 255, 0.4);
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.15);
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22);
        -webkit-backdrop-filter: blur(16px);
        backdrop-filter: blur(16px);
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 1.1px;
      }

      .ms-greeting {
        margin: 24px 0 0;
        color: rgba(255, 255, 255, 0.85);
        font-size: 19px;
      }

      .ms-hero h2 {
        margin: 3px 0 0;
        color: white;
        font-size: clamp(30px, 4vw, 47px);
        font-weight: 900;
        letter-spacing: -1.6px;
        line-height: 1.18;
        overflow-wrap: anywhere;
      }

      .ms-wave {
        display: inline-block;
        font-size: 0.75em;
        animation: ms-wave 2.8s ease-in-out infinite;
        transform-origin: 70% 80%;
      }

      .ms-hero-description {
        max-width: 590px;
        margin: 15px 0 0;
        color: rgba(255, 255, 255, 0.88);
        font-size: 14px;
        line-height: 1.85;
      }

      .ms-hero-features {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        margin-top: 27px;
      }

      .ms-feature {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 10px 13px;
        border: 1px solid rgba(255, 255, 255, 0.3);
        border-radius: 17px;
        background: rgba(255, 255, 255, 0.13);
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2);
        -webkit-backdrop-filter: blur(18px);
        backdrop-filter: blur(18px);
      }

      .ms-feature-icon {
        display: grid;
        width: 39px;
        height: 39px;
        flex-shrink: 0;
        place-items: center;
        border: 1px solid rgba(255, 255, 255, 0.25);
        border-radius: 12px;
        background: rgba(255, 255, 255, 0.17);
      }

      .ms-feature strong,
      .ms-feature span {
        display: block;
      }

      .ms-feature strong {
        font-size: 11px;
        font-weight: 800;
      }

      .ms-feature span {
        margin-top: 4px;
        color: rgba(255, 255, 255, 0.76);
        font-size: 10px;
      }

      .ms-hero-art {
        position: absolute;
        top: 0;
        right: 1%;
        display: flex;
        width: 34%;
        height: 100%;
        align-items: center;
        justify-content: center;
        pointer-events: none;
      }

      .ms-art-circle {
        position: absolute;
        border: 1px solid rgba(255, 255, 255, 0.25);
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.055);
      }

      .ms-art-circle-one {
        width: 250px;
        height: 250px;
        box-shadow: inset 0 0 40px rgba(255, 255, 255, 0.08);
      }

      .ms-art-circle-two {
        width: 180px;
        height: 180px;
        background: rgba(255, 255, 255, 0.07);
        -webkit-backdrop-filter: blur(12px);
        backdrop-filter: blur(12px);
      }

      .ms-art-main {
        position: relative;
        display: grid;
        width: 116px;
        height: 116px;
        place-items: center;
        border: 1px solid rgba(255, 255, 255, 0.55);
        border-radius: 32px;
        background: rgba(255, 255, 255, 0.2);
        box-shadow:
          0 22px 60px rgba(0, 63, 75, 0.17),
          inset 0 1px 0 rgba(255, 255, 255, 0.65);
        -webkit-backdrop-filter: blur(28px);
        backdrop-filter: blur(28px);
        animation: ms-float 6s ease-in-out infinite;
      }

      .ms-art-floating {
        position: absolute;
        display: grid;
        width: 54px;
        height: 54px;
        place-items: center;
        border: 1px solid rgba(255, 255, 255, 0.55);
        border-radius: 18px;
        background: rgba(255, 255, 255, 0.2);
        box-shadow: 0 12px 30px rgba(0, 70, 80, 0.1);
        -webkit-backdrop-filter: blur(22px);
        backdrop-filter: blur(22px);
      }

      .ms-art-top {
        top: 18%;
        right: 4%;
        animation: ms-float 5s ease-in-out infinite;
      }

      .ms-art-bottom {
        bottom: 16%;
        left: 7%;
        animation: ms-float 6s ease-in-out infinite reverse;
      }

      .ms-section-heading {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 18px;
        margin: 34px 0 20px;
        animation: ms-fade 0.7s ease 0.12s both;
      }

      .ms-heading-left {
        display: flex;
        align-items: center;
        gap: 14px;
      }

      .ms-heading-icon {
        display: grid;
        width: 47px;
        height: 47px;
        flex-shrink: 0;
        place-items: center;
        border: 1px solid rgba(255, 255, 255, 0.9);
        border-radius: 16px;
        color: white;
        background: linear-gradient(145deg, #45e5c6, #009f99);
        box-shadow: 0 8px 22px rgba(0, 159, 149, 0.16);
      }

      .ms-heading-left h2 {
        margin: 0;
        color: #173b4d;
        font-size: 21px;
        font-weight: 900;
        letter-spacing: -0.55px;
      }

      .ms-heading-left p {
        margin: 6px 0 0;
        color: #718b97;
        font-size: 12px;
        line-height: 1.7;
      }

      .ms-section-count {
        display: flex;
        align-items: center;
        gap: 9px;
        padding: 12px 15px;
        border-radius: 999px;
        color: #188e87;
        font-size: 11px;
        font-weight: 800;
        white-space: nowrap;
      }

      .ms-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 20px;
      }

      .ms-card {
        --accent: #00bda0;
        --accent-soft: #d5fff1;
        --accent-glow: rgba(15, 212, 174, 0.17);
        --accent-border: rgba(0, 181, 147, 0.16);
        --icon-bg: linear-gradient(145deg, #c3ffec, #42d9b0);
        --icon-color: #007e69;

        position: relative;
        isolation: isolate;
        display: flex;
        min-width: 0;
        min-height: 255px;
        flex-direction: column;
        overflow: hidden;
        padding: 24px;
        border: 1px solid rgba(255, 255, 255, 0.92);
        border-radius: 25px;
        color: var(--ms-text);
        text-align: left;
        background: linear-gradient(
          145deg,
          rgba(255, 255, 255, 0.94),
          rgba(255, 255, 255, 0.58)
        );
        box-shadow:
          0 12px 35px rgba(31, 113, 132, 0.065),
          inset 0 1px 0 #fff;
        -webkit-backdrop-filter: blur(23px) saturate(150%);
        backdrop-filter: blur(23px) saturate(150%);
        cursor: pointer;
        transition:
          transform 0.35s cubic-bezier(0.2, 0.8, 0.2, 1),
          box-shadow 0.35s ease,
          border-color 0.35s ease;
        animation: ms-rise 0.7s cubic-bezier(0.2, 0.8, 0.2, 1) both;
        animation-delay: var(--delay, 0ms);
      }

      .ms-card::before {
        position: absolute;
        z-index: -1;
        top: -65px;
        right: -70px;
        width: 185px;
        height: 185px;
        content: "";
        border-radius: 50%;
        background: var(--accent-glow);
        filter: blur(4px);
        transition: transform 0.5s ease;
      }

      .ms-card::after {
        position: absolute;
        z-index: -1;
        right: -45px;
        bottom: -100px;
        width: 220px;
        height: 155px;
        content: "";
        border: 1px solid var(--accent-border);
        border-radius: 50%;
        transform: rotate(-25deg);
      }

      .ms-card:hover {
        transform: translateY(-7px);
        border-color: white;
        box-shadow:
          0 24px 52px rgba(18, 125, 139, 0.13),
          0 0 0 1px var(--accent-border),
          inset 0 1px 0 white;
      }

      .ms-card:hover::before {
        transform: scale(1.25);
      }

      .ms-card:focus-visible,
      .ms-logout:focus-visible {
        outline: 3px solid rgba(0, 172, 159, 0.55);
        outline-offset: 4px;
      }

      .ms-mint {
        --accent: #00bda0;
        --accent-soft: #d5fff1;
        --accent-glow: rgba(15, 212, 174, 0.19);
        --accent-border: rgba(0, 181, 147, 0.17);
        --icon-bg: linear-gradient(145deg, #c3ffec, #42d9b0);
        --icon-color: #007e69;
      }

      .ms-blue {
        --accent: #1689f7;
        --accent-soft: #d9efff;
        --accent-glow: rgba(55, 180, 255, 0.2);
        --accent-border: rgba(37, 148, 255, 0.17);
        --icon-bg: linear-gradient(145deg, #d1f0ff, #79caff);
        --icon-color: #0877c9;
      }

      .ms-amber {
        --accent: #f59e0b;
        --accent-soft: #fff0cc;
        --accent-glow: rgba(255, 191, 91, 0.23);
        --accent-border: rgba(245, 158, 11, 0.17);
        --icon-bg: linear-gradient(145deg, #fff0cc, #ffc76b);
        --icon-color: #b96b00;
      }

      .ms-violet {
        --accent: #9560ed;
        --accent-soft: #eee0ff;
        --accent-glow: rgba(183, 143, 255, 0.22);
        --accent-border: rgba(139, 92, 246, 0.17);
        --icon-bg: linear-gradient(145deg, #eee0ff, #c5a2ff);
        --icon-color: #7842cc;
      }

      .ms-rose {
        --accent: #ed4f8c;
        --accent-soft: #ffe0eb;
        --accent-glow: rgba(255, 139, 179, 0.23);
        --accent-border: rgba(244, 63, 133, 0.16);
        --icon-bg: linear-gradient(145deg, #ffe0eb, #ff9dbf);
        --icon-color: #d83270;
      }

      .ms-card-decoration {
        position: absolute;
        z-index: -1;
        top: 85px;
        right: -35px;
        width: 130px;
        height: 130px;
        border: 1px solid var(--accent-border);
        border-radius: 50%;
        background: var(--accent-glow);
        opacity: 0.5;
        transition: transform 0.5s ease;
      }

      .ms-card:hover .ms-card-decoration {
        transform: scale(1.2);
      }

      .ms-card-top {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
      }

      .ms-card-icon {
        display: grid;
        width: 65px;
        height: 65px;
        flex-shrink: 0;
        place-items: center;
        border: 1px solid rgba(255, 255, 255, 0.9);
        border-radius: 19px;
        color: var(--icon-color);
        background: var(--icon-bg);
        box-shadow:
          0 9px 22px var(--accent-glow),
          inset 0 1px 0 rgba(255, 255, 255, 0.75);
        transition:
          transform 0.35s ease,
          box-shadow 0.35s ease;
      }

      .ms-card:hover .ms-card-icon {
        transform: translateY(-3px) rotate(-3deg) scale(1.04);
        box-shadow: 0 14px 28px var(--accent-glow);
      }

      .ms-card-number {
        color: #b8cdd5;
        font-size: 29px;
        font-weight: 900;
        letter-spacing: -1px;
        line-height: 1;
      }

      .ms-card-content {
        margin: 22px 0 24px;
      }

      .ms-card-content h3 {
        margin: 0;
        color: #244657;
        font-size: 19px;
        font-weight: 900;
        letter-spacing: -0.4px;
      }

      .ms-card-content p {
        max-width: 330px;
        margin: 8px 0 0;
        color: #718b97;
        font-size: 12px;
        line-height: 1.8;
      }

      .ms-card-action {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        margin-top: auto;
        padding: 9px 10px 9px 14px;
        border: 1px solid rgba(255, 255, 255, 0.92);
        border-radius: 999px;
        color: #47717d;
        background: rgba(255, 255, 255, 0.7);
        box-shadow:
          0 4px 13px rgba(30, 130, 140, 0.035),
          inset 0 1px 0 #fff;
        font-size: 12px;
        font-weight: 700;
        transition:
          background 0.25s ease,
          color 0.25s ease;
      }

      .ms-card:hover .ms-card-action {
        color: var(--icon-color);
        background: var(--accent-soft);
      }

      .ms-arrow {
        display: grid;
        width: 31px;
        height: 31px;
        flex-shrink: 0;
        place-items: center;
        border: 1px solid rgba(255, 255, 255, 0.75);
        border-radius: 50%;
        color: white;
        background: linear-gradient(
          145deg,
          var(--accent),
          var(--icon-color)
        );
        box-shadow: 0 5px 14px var(--accent-glow);
        transition: transform 0.25s ease;
      }

      .ms-card:hover .ms-arrow {
        transform: translateX(3px);
      }

      .ms-card-corner {
        position: absolute;
        top: 98px;
        right: 24px;
        color: var(--accent);
        opacity: 0.6;
        transition:
          transform 0.25s ease,
          opacity 0.25s ease;
      }

      .ms-card:hover .ms-card-corner {
        transform: translate(2px, -2px);
        opacity: 1;
      }

      .ms-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 20px;
        margin-top: 30px;
        padding: 18px 22px;
        border-radius: 21px;
      }

      .ms-footer-brand {
        display: flex;
        align-items: center;
        gap: 12px;
      }

      .ms-footer-shield {
        display: grid;
        width: 43px;
        height: 43px;
        flex-shrink: 0;
        place-items: center;
        border: 1px solid rgba(255, 255, 255, 0.85);
        border-radius: 14px;
        color: white;
        background: linear-gradient(145deg, #43e3c3, #00a19b);
        box-shadow: 0 6px 17px rgba(0, 159, 149, 0.13);
      }

      .ms-footer-brand strong {
        color: #244657;
        font-size: 12px;
      }

      .ms-footer-brand p {
        margin: 5px 0 0;
        color: #8199a2;
        font-size: 11px;
      }

      .ms-footer-status {
        display: flex;
        align-items: center;
        gap: 10px;
        color: #66858b;
        font-size: 11px;
        font-weight: 700;
      }

      .ms-copyright {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 9px;
        padding: 20px 0 4px;
        color: #8aa2aa;
        font-size: 11px;
      }

      .ms-copyright strong {
        color: #328e8a;
        font-weight: 900;
        letter-spacing: 1.3px;
      }

      .ms-loading-page {
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px;
      }

      .ms-loading-card {
        display: flex;
        width: 100%;
        max-width: 390px;
        flex-direction: column;
        align-items: center;
        padding: 38px 25px;
        border: 1px solid rgba(255, 255, 255, 0.9);
        border-radius: 28px;
        background: rgba(255, 255, 255, 0.66);
        box-shadow: 0 15px 50px rgba(24, 123, 139, 0.09);
        -webkit-backdrop-filter: blur(24px);
        backdrop-filter: blur(24px);
      }

      .ms-loading-card h1 {
        margin: 15px 0 0;
        color: #244657;
        font-size: 17px;
        font-weight: 800;
      }

      .ms-loading-card p {
        margin: 9px 0 0;
        color: #718b97;
        font-size: 12px;
        text-align: center;
      }

      .ms-spinner {
        color: #079f98;
        animation: ms-spin 1s linear infinite;
      }

      .ms-loading-line {
        width: 145px;
        height: 5px;
        margin-top: 24px;
        overflow: hidden;
        border-radius: 999px;
        background: linear-gradient(
          90deg,
          #a9f7e3,
          #00b9a9,
          #8aeedb
        );
        background-size: 200% 100%;
        animation: ms-shimmer 1.5s linear infinite;
      }

      @keyframes ms-rise {
        from {
          opacity: 0;
          transform: translateY(22px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      @keyframes ms-fade {
        from {
          opacity: 0;
        }
        to {
          opacity: 1;
        }
      }

      @keyframes ms-float {
        0%,
        100% {
          transform: translateY(0);
        }
        50% {
          transform: translateY(-11px);
        }
      }

      @keyframes ms-drift {
        from {
          transform: translate3d(-8px, 0, 0) rotate(0deg);
        }
        to {
          transform: translate3d(15px, 12px, 0) rotate(8deg);
        }
      }

      @keyframes ms-wave {
        0%,
        60%,
        100% {
          transform: rotate(0deg);
        }
        10%,
        30% {
          transform: rotate(14deg);
        }
        20% {
          transform: rotate(-8deg);
        }
        40% {
          transform: rotate(8deg);
        }
      }

      @keyframes ms-ping {
        0% {
          transform: scale(0.8);
          opacity: 0.9;
        }
        100% {
          transform: scale(1.8);
          opacity: 0;
        }
      }

      @keyframes ms-shimmer {
        from {
          background-position: 100% 0;
        }
        to {
          background-position: -100% 0;
        }
      }

      @keyframes ms-spin {
        to {
          transform: rotate(360deg);
        }
      }

      @media (max-width: 1100px) {
        .ms-container {
          padding-right: 24px;
          padding-left: 24px;
        }

        .ms-hero {
          padding-right: 30px;
          padding-left: 30px;
        }

        .ms-hero-art {
          right: -5%;
          width: 30%;
          opacity: 0.65;
        }

        .ms-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }

      @media (max-width: 760px) {
        .ms-container {
          padding: 20px 16px;
        }

        .ms-header {
          align-items: flex-start;
          flex-direction: column;
        }

        .ms-header-right {
          width: 100%;
          justify-content: flex-start;
        }

        .ms-profile {
          flex: 1;
        }

        .ms-hero {
          padding: 29px 23px;
          border-radius: 23px;
        }

        .ms-hero-art {
          right: -12%;
          width: 35%;
          opacity: 0.2;
        }

        .ms-hero h2 {
          font-size: 34px;
          letter-spacing: -1px;
        }

        .ms-hero-features {
          flex-direction: column;
          align-items: flex-start;
        }

        .ms-feature {
          width: 100%;
          max-width: 300px;
        }

        .ms-section-heading {
          align-items: flex-start;
          flex-direction: column;
        }

        .ms-heading-left h2 {
          font-size: 19px;
        }

        .ms-grid {
          grid-template-columns: 1fr;
          gap: 15px;
        }

        .ms-card {
          min-height: 235px;
          padding: 21px;
        }

        .ms-footer {
          align-items: flex-start;
          flex-direction: column;
        }
      }

      @media (max-width: 420px) {
        .ms-brand h1 {
          font-size: 22px;
        }

        .ms-status {
          padding: 10px 11px;
        }

        .ms-logout {
          padding: 0 11px;
        }

        .ms-logout span {
          font-size: 11px;
        }

        .ms-hero h2 {
          font-size: 29px;
        }

        .ms-section-count {
          font-size: 10px;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .ms-page *,
        .ms-page *::before,
        .ms-page *::after {
          animation-duration: 0.01ms !important;
          animation-iteration-count: 1 !important;
          scroll-behavior: auto !important;
          transition-duration: 0.01ms !important;
        }
      }
    `}</style>
  );
}
