"use client";

import WelcomeGate from "@/components/WelcomeGate";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDownRight,
  ArrowRight,
  Bell,
  Check,
  CheckCircle2,
  ChevronRight,
  Compass,
  Heart,
  Home,
  Laptop,
  MapPin,
  Package,
  RefreshCw,
  Search,
  Shirt,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Star,
  Store,
  TrendingUp,
  UserRound,
  WifiOff,
  X,
  Zap,
} from "lucide-react";
import { supabase } from "../lib/supabase";

type Product = {
  id: number | string;
  nom?: string | null;
  name?: string | null;
  description?: string | null;
  image1?: string | null;
  image?: string | null;
  image_url?: string | null;
  prix?: number | string | null;
  prix_cdf?: number | string | null;
  monnaie?: string | null;
  category?: string | null;
  categorie?: string | null;
  store_id?: number | string | null;
  disponible?: boolean | null;
  status?: string | null;
  created_at?: string | null;
  popularityScore?: number;
};

type StoreItem = {
  id: number | string;
  nom_boutique?: string | null;
  ville?: string | null;
  image?: string | null;
  created_at?: string | null;
  productCount?: number;
};

type Category = {
  name: string;
  image: string;
  from: string;
  to: string;
  description: string;
};

const categories: Category[] = [
  {
    name: "Montres",
    image: "/icons/icone-01.jpeg",
    from: "from-indigo-400",
    to: "to-indigo-700",
    description: "Montres et accessoires",
  },
  {
    name: "Mode",
    image: "/icons/icone-02.jpeg",
    from: "from-pink-400",
    to: "to-rose-600",
    description: "Style et vêtements",
  },
  {
    name: "Électronique",
    image: "/icons/icone-03.jpeg",
    from: "from-violet-400",
    to: "to-purple-700",
    description: "Technologie et audio",
  },
  {
    name: "Électroménager",
    image: "/icons/icone-04.jpeg",
    from: "from-cyan-400",
    to: "to-teal-600",
    description: "Équipements pratiques",
  },
  {
    name: "Chaussures",
    image: "/icons/icone-05.jpeg",
    from: "from-amber-400",
    to: "to-orange-600",
    description: "Pour chaque occasion",
  },
  {
    name: "Beauté",
    image: "/icons/icone-06.jpeg",
    from: "from-fuchsia-400",
    to: "to-purple-600",
    description: "Beauté et bien-être",
  },
  {
    name: "Téléphones",
    image: "/icons/icone-07.jpeg",
    from: "from-sky-400",
    to: "to-blue-600",
    description: "Mobiles et accessoires",
  },
  {
    name: "Alimentation",
    image: "/icons/icone-08.jpeg",
    from: "from-red-400",
    to: "to-red-600",
    description: "Produits du quotidien",
  },
  {
    name: "Sacs",
    image: "/icons/icone-09.jpeg",
    from: "from-rose-400",
    to: "to-pink-700",
    description: "Accessoires et sacs",
  },
];

function productName(product: Product) {
  return product.nom || product.name || "Produit";
}

function productImage(product: Product) {
  return product.image1 || product.image || product.image_url || "";
}

function formatPrice(product: Product) {
  const usd = Number(product.prix);
  const cdf = Number(product.prix_cdf);
  const currency = (product.monnaie || "").toUpperCase();

  const number = (value: number) =>
    new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(value);

  if (
    currency.includes("BOTH") ||
    currency.includes("USD_CDF") ||
    currency.includes("CDF_USD")
  ) {
    const prices: string[] = [];
    if (Number.isFinite(usd) && usd > 0) prices.push(`${number(usd)} $`);
    if (Number.isFinite(cdf) && cdf > 0) prices.push(`${number(cdf)} FC`);
    return prices.length ? prices.join(" · ") : "Prix sur demande";
  }

  if (currency.includes("CDF") && Number.isFinite(cdf) && cdf > 0) {
    return `${number(cdf)} FC`;
  }

  if (Number.isFinite(usd) && usd > 0) return `${number(usd)} $`;
  if (Number.isFinite(cdf) && cdf > 0) return `${number(cdf)} FC`;

  return "Prix sur demande";
}

function popularityScore(product: Product) {
  const text = [
    product.nom,
    product.name,
    product.description,
    product.category,
    product.categorie,
  ]
    .join(" ")
    .toLowerCase();

  const keywords: [string[], number][] = [
    [["iphone", "samsung", "téléphone", "telephone", "smartphone", "redmi", "tecno", "infinix"], 10],
    [["ordinateur", "laptop", "pc"], 8],
    [["vêtement", "vetement", "robe", "pantalon", "chemise", "t-shirt", "mode"], 7],
    [["chaussure", "basket", "sandale"], 6],
    [["sac", "sacoche"], 5],
    [["écouteur", "ecouteur", "casque", "headphone"], 5],
    [["télévision", "television", "tv"], 4],
    [["maison", "meuble", "canapé", "canape", "table", "chaise"], 4],
    [["frigo", "réfrigérateur", "refrigerateur", "cuisinière"], 4],
    [["nourriture", "aliment", "pain", "gâteau", "gateau"], 3],
    [["voiture", "moto", "automobile"], 3],
  ];

  return keywords.reduce(
    (score, [terms, points]) =>
      score + (terms.some((term) => text.includes(term)) ? points : 0),
    0,
  );
}

/* ---------------------------------------------------------------
   Composants visuels (aucune logique métier)
---------------------------------------------------------------- */

/** Apparition progressive au scroll */
function Reveal({
  children,
  className = "",
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    if (typeof IntersectionObserver === "undefined") {
      setShown(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -40px 0px" },
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`reveal ${shown ? "reveal-in" : ""} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

/**
 * Liste horizontale qui défile toute seule en boucle infinie.
 *
 * Fonctionne sur téléphone ET ordinateur :
 * - défilement automatique via transform (fluide, compatible tous téléphones)
 * - glissable au doigt / à la souris, avec un peu d'inertie
 * - pause quand on touche, reprise automatique après 2 secondes
 * - pause au survol de la souris (ordinateur uniquement)
 * - le défilement vertical de la page reste normal (touch-action: pan-y)
 * - loop = false : simple liste glissable, sans défilement automatique
 */
function AutoMarquee({
  children,
  speed = 0.05, // px par milliseconde (≈ 50 px/s)
  loop = true,
  className = "",
}: {
  children: ReactNode;
  speed?: number;
  loop?: boolean;
  className?: string;
}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const [copies, setCopies] = useState(2);

  const offset = useRef(0);
  const paused = useRef(false);
  const dragging = useRef(false);
  const moved = useRef(false);
  const startX = useRef(0);
  const startOffset = useRef(0);
  const lastX = useRef(0);
  const lastT = useRef(0);
  const velocity = useRef(0);
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!loop) return;

    const viewport = viewportRef.current;
    const track = trackRef.current;
    const copy = copyRef.current;
    if (!viewport || !track || !copy) return;

    // Nombre de copies nécessaires pour remplir l'écran sans trou
    const measure = () => {
      const width = copy.offsetWidth;
      if (width > 0) {
        setCopies(Math.max(2, Math.ceil(viewport.clientWidth / width) + 1));
      }
    };
    measure();

    const observer =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    observer?.observe(viewport);
    observer?.observe(copy);

    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const delta = Math.min(now - last, 50);
      last = now;

      const width = copy.offsetWidth;

      if (width > 0) {
        if (!dragging.current) {
          // Inertie après un glissement
          if (Math.abs(velocity.current) > 0.02) {
            offset.current += velocity.current * delta;
            velocity.current *= Math.pow(0.94, delta / 16);
          } else {
            velocity.current = 0;
          }

          // Défilement automatique
          if (!paused.current) {
            offset.current += delta * speed;
          }
        }

        // Boucle infinie dans les deux sens
        offset.current = ((offset.current % width) + width) % width;
        track.style.transform = `translate3d(${-offset.current}px, 0, 0)`;
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      observer?.disconnect();
      if (resumeTimer.current) clearTimeout(resumeTimer.current);
    };
  }, [loop, speed]);

  const pause = () => {
    paused.current = true;
    if (resumeTimer.current) clearTimeout(resumeTimer.current);
  };

  const resume = (delay = 2000) => {
    if (resumeTimer.current) clearTimeout(resumeTimer.current);
    resumeTimer.current = setTimeout(() => {
      paused.current = false;
    }, delay);
  };

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    dragging.current = false;

    if (moved.current) {
      // Si le doigt s'est arrêté avant de lâcher, pas d'inertie
      if (event.timeStamp - lastT.current > 80) velocity.current = 0;
      velocity.current = Math.max(-3, Math.min(3, velocity.current));
    }

    try {
      viewportRef.current?.releasePointerCapture(event.pointerId);
    } catch {
      /* rien */
    }

    resume(2000);
  };

  // Mode simple : liste glissable sans défilement automatique
  if (!loop) {
    return (
      <div className={`horizontal-scroll flex gap-3 overflow-x-auto ${className}`}>
        {children}
      </div>
    );
  }

  return (
    <div
      ref={viewportRef}
      className={`marquee-viewport ${className}`}
      onDragStart={(event) => event.preventDefault()}
      onPointerDown={(event) => {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        dragging.current = true;
        moved.current = false;
        startX.current = event.clientX;
        startOffset.current = offset.current;
        lastX.current = event.clientX;
        lastT.current = event.timeStamp;
        velocity.current = 0;
        pause();
      }}
      onPointerMove={(event) => {
        if (!dragging.current) return;

        const dx = event.clientX - startX.current;

        if (!moved.current && Math.abs(dx) > 6) {
          moved.current = true;
          try {
            viewportRef.current?.setPointerCapture(event.pointerId);
          } catch {
            /* rien */
          }
        }

        if (moved.current) {
          offset.current = startOffset.current - dx;

          const dt = event.timeStamp - lastT.current;
          if (dt > 0) {
            const instant = -(event.clientX - lastX.current) / dt;
            velocity.current = velocity.current * 0.6 + instant * 0.4;
          }
          lastX.current = event.clientX;
          lastT.current = event.timeStamp;
        }
      }}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") pause();
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse" && !dragging.current) resume(300);
      }}
      onWheel={(event) => {
        if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
          offset.current += event.deltaX;
          pause();
          resume(1500);
        }
      }}
      onClickCapture={(event) => {
        // Évite d'ouvrir une carte quand on vient de glisser
        if (moved.current) {
          event.preventDefault();
          event.stopPropagation();
          moved.current = false;
        }
      }}
    >
      <div ref={trackRef} className="flex w-max will-change-transform">
        {Array.from({ length: copies }).map((_, index) => (
          <div
            key={index}
            ref={index === 0 ? copyRef : undefined}
            aria-hidden={index > 0 ? true : undefined}
            className="flex shrink-0 gap-3 pr-3"
          >
            {children}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Icône 3D : dégradé, reflet, ombre portée et inclinaison au survol */
function Icon3D({
  icon,
  from,
  to,
  size = "md",
  className = "",
}: {
  icon: ReactNode;
  from: string;
  to: string;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}) {
  const dimensions =
    size === "xs"
      ? "h-7 w-7 rounded-lg"
      : size === "sm"
        ? "h-9 w-9 rounded-xl"
        : size === "lg"
          ? "h-16 w-16 rounded-[22px]"
          : "h-12 w-12 rounded-2xl";

  return (
    <span
      className={`icon3d relative inline-flex shrink-0 items-center justify-center bg-gradient-to-br ${from} ${to} text-white ${dimensions} ${className}`}
    >
      <span className="icon3d-gloss" />
      <span className="icon3d-glyph relative z-10 flex items-center justify-center">
        {icon}
      </span>
    </span>
  );
}

function BrandMark({
  compact = false,
  large = false,
}: {
  compact?: boolean;
  large?: boolean;
}) {
  return (
    <span
      aria-label="MARCHIVA"
      className={`brand-mark relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-gradient-to-br from-emerald-400 via-green-500 to-teal-700 font-black text-white shadow-lg shadow-emerald-600/30 ${
        compact
          ? "h-9 w-9 rounded-xl text-lg"
          : large
            ? "h-24 w-24 rounded-[30px] text-5xl"
            : "h-12 w-12 rounded-2xl text-2xl"
      }`}
    >
      <img
        src="/logo-marchiva.jpeg"
        alt="Marchiva"
        className="relative z-10 h-full w-full object-contain p-1"
      />
      <span className="icon3d-gloss" />
      <span className="brand-mark-shine absolute inset-0 bg-gradient-to-tr from-transparent via-white/40 to-transparent" />
    </span>
  );
}

function SectionHeading({
  eyebrow,
  title,
  subtitle,
  icon,
  blue = false,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  icon: ReactNode;
  blue?: boolean;
}) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3 sm:mb-4">
      <div className="group flex min-w-0 items-center gap-3.5">
        <Icon3D
          icon={icon}
          from={blue ? "from-sky-400" : "from-emerald-400"}
          to={blue ? "to-blue-600" : "to-teal-600"}
          size="md"
        />
        <div className="min-w-0">
          <p className="mb-0.5 flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[.18em] text-emerald-700 sm:text-[11px]">
            <span className="heading-dash inline-block h-[2px] w-5 rounded-full bg-emerald-500" />
            {eyebrow}
          </p>
          <h2 className="text-lg font-black tracking-tight text-slate-900 sm:text-xl">
            {title}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">{subtitle}</p>
        </div>
      </div>
    </div>
  );
}

function ProductCard({
  product,
  index = 0,
}: {
  product: Product;
  index?: number;
}) {
  const router = useRouter();
  const [imageError, setImageError] = useState(false);
  const image = productImage(product);

  const open = () => router.push(`/produits/${product.id}`);

  return (
    <article
      className="product-card group w-[205px] shrink-0 cursor-pointer overflow-hidden rounded-[25px] border sm:w-[225px]"
      style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
      onClick={open}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          open();
        }
      }}
      role="link"
      tabIndex={0}
      aria-label={`Voir le produit ${productName(product)}`}
    >
      <div className="product-photo relative m-2.5 flex h-40 items-center justify-center overflow-hidden rounded-[19px] bg-gradient-to-br from-slate-50 via-white to-emerald-50 sm:h-44">
        {image && !imageError ? (
          <img
            src={image}
            alt={productName(product)}
            loading="lazy"
            draggable={false}
            onError={() => setImageError(true)}
            className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-110"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-emerald-300">
            <Package size={42} strokeWidth={1.4} className="hero-float" />
            <span className="text-[10px] font-bold uppercase tracking-widest">
              MARCHIVA
            </span>
          </div>
        )}
        <div className="glass-chip absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[9px] font-extrabold tracking-wide text-emerald-800">
          <span className="relative flex h-2 w-2">
            <span className="pulse-ring absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          DISPONIBLE
        </div>
        <div className="product-open glass-chip absolute bottom-2.5 right-2.5 flex h-9 w-9 items-center justify-center rounded-full text-emerald-800">
          <ArrowDownRight size={17} />
        </div>
      </div>

      <div className="px-3.5 pb-4 pt-1">
        <p className="line-clamp-1 text-sm font-extrabold text-slate-800 transition-colors group-hover:text-emerald-800">
          {productName(product)}
        </p>
        <p className="mt-1.5 line-clamp-1 text-xs text-slate-500">
          {product.description ||
            product.category ||
            product.categorie ||
            "À découvrir"}
        </p>
        <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-slate-100/80 pt-3">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Prix
            </p>
            <p className="price-text mt-0.5 line-clamp-1 text-sm font-black">
              {formatPrice(product)}
            </p>
          </div>
          <span className="product-arrow flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 transition">
            <ChevronRight size={17} />
          </span>
        </div>
      </div>
    </article>
  );
}

function StoreCard({
  store,
  index = 0,
}: {
  store: StoreItem;
  index?: number;
}) {
  const router = useRouter();
  const [imageError, setImageError] = useState(false);

  return (
    <article
      className="store-card group w-[190px] shrink-0 cursor-pointer overflow-hidden rounded-[25px] border sm:w-[210px]"
      style={{ animationDelay: `${Math.min(index, 8) * 65}ms` }}
      onClick={() => router.push(`/boutiques/${store.id}`)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          router.push(`/boutiques/${store.id}`);
        }
      }}
      role="link"
      tabIndex={0}
      aria-label={`Ouvrir la boutique ${store.nom_boutique || ""}`}
    >
      <div className="store-photo relative flex h-32 items-center justify-center overflow-hidden bg-gradient-to-br from-emerald-50 via-white to-teal-100">
        {store.image && !imageError ? (
          <img
            src={store.image}
            alt={store.nom_boutique || "Boutique"}
            loading="lazy"
            draggable={false}
            onError={() => setImageError(true)}
            className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
          />
        ) : (
          <Icon3D
            icon={<Store size={30} strokeWidth={1.8} />}
            from="from-emerald-400"
            to="to-teal-600"
            size="lg"
            className="store-fallback"
          />
        )}
        <span className="glass-chip absolute left-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[9px] font-extrabold text-emerald-800">
          <span className="relative flex h-2 w-2">
            <span className="pulse-ring absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          BOUTIQUE ACTIVE
        </span>
      </div>
      <div className="p-3.5">
        <p className="line-clamp-1 text-sm font-extrabold text-slate-800 transition group-hover:text-emerald-800">
          {store.nom_boutique || "Boutique"}
        </p>
        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500">
          <MapPin size={13} className="shrink-0 text-emerald-600" />
          <span className="line-clamp-1">{store.ville || "RDC"}</span>
        </p>
        <div className="mt-3 flex items-center justify-between border-t border-slate-100/80 pt-3">
          <span className="text-xs text-slate-500">Produits disponibles</span>
          <span className="rounded-full bg-gradient-to-br from-emerald-50 to-emerald-100 px-2.5 py-1 text-xs font-black text-emerald-800">
            {store.productCount || 0}
          </span>
        </div>
      </div>
    </article>
  );
}

function SkeletonProduct() {
  return (
    <div className="glass w-[205px] shrink-0 rounded-[25px] p-2.5 sm:w-[225px]">
      <div className="marchiva-skeleton h-40 rounded-[19px] sm:h-44" />
      <div className="space-y-3 px-1.5 pb-3 pt-4">
        <div className="marchiva-skeleton h-3 w-4/5 rounded-full" />
        <div className="marchiva-skeleton h-3 w-3/5 rounded-full" />
        <div className="marchiva-skeleton mt-4 h-5 w-2/3 rounded-full" />
      </div>
    </div>
  );
}

function QuickAction({
  icon,
  title,
  description,
  href,
  from,
  to,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  href: string;
  from: string;
  to: string;
}) {
  return (
    <Link
      href={href}
      className="quick-action group relative flex min-w-0 items-center gap-3.5 overflow-hidden rounded-2xl border p-4"
    >
      <Icon3D icon={icon} from={from} to={to} size="md" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-extrabold text-slate-800">
          {title}
        </span>
        <span className="mt-1 block text-xs leading-5 text-slate-500">
          {description}
        </span>
      </span>
      <ChevronRight
        size={17}
        className="shrink-0 text-slate-300 transition group-hover:translate-x-1 group-hover:text-emerald-700"
      />
    </Link>
  );
}

function FooterLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="footer-link text-sm text-slate-500 transition hover:text-emerald-800"
    >
      {children}
    </Link>
  );
}

function MobileNavItem({
  href,
  icon,
  label,
  active = false,
}: {
  href: string;
  icon: ReactNode;
  label: string;
  active?: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`mobile-nav-item relative flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl py-2 text-[10px] font-bold transition ${
        active ? "text-emerald-800" : "text-slate-500 hover:text-emerald-700"
      }`}
    >
      {active && (
        <span className="nav-dot absolute -top-1 h-1 w-6 rounded-full bg-gradient-to-r from-emerald-400 to-teal-500" />
      )}
      <span
        className={`flex h-8 w-11 items-center justify-center rounded-xl transition ${
          active ? "bg-emerald-100/80 shadow-inner" : ""
        }`}
      >
        {icon}
      </span>
      {label}
    </Link>
  );
}

const particles = [
  { left: "8%", top: "22%", size: 6, delay: "0s", duration: "7s" },
  { left: "24%", top: "70%", size: 4, delay: "1.2s", duration: "9s" },
  { left: "46%", top: "14%", size: 5, delay: ".6s", duration: "8s" },
  { left: "62%", top: "82%", size: 7, delay: "2s", duration: "10s" },
  { left: "78%", top: "28%", size: 4, delay: "1.6s", duration: "7.5s" },
  { left: "92%", top: "64%", size: 6, delay: ".3s", duration: "9.5s" },
];

export default function HomePage() {
  const router = useRouter();

  const [popularProducts, setPopularProducts] = useState<Product[]>([]);
  const [recentProducts, setRecentProducts] = useState<Product[]>([]);
  const [stores, setStores] = useState<StoreItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [online, setOnline] = useState(true);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    setOnline(navigator.onLine);

    const onlineHandler = () => setOnline(true);
    const offlineHandler = () => setOnline(false);

    window.addEventListener("online", onlineHandler);
    window.addEventListener("offline", offlineHandler);

    return () => {
      window.removeEventListener("online", onlineHandler);
      window.removeEventListener("offline", offlineHandler);
    };
  }, []);

  const loadHomeData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const { data: activeIdsData, error: activeIdsError } =
        await supabase.rpc("get_active_store_ids");

      if (activeIdsError) {
        console.error("Erreur boutiques actives :", activeIdsError);
        setPopularProducts([]);
        setRecentProducts([]);
        setStores([]);
        setNotice("Les données ne sont pas disponibles pour le moment.");
        return;
      }

      const activeStoreIds = (activeIdsData || [])
        .map((row: { store_id?: number | string | null }) => row.store_id)
        .filter(
          (id: number | string | null | undefined): id is number | string =>
            id != null,
        );

      if (!activeStoreIds.length) {
        setPopularProducts([]);
        setRecentProducts([]);
        setStores([]);
        return;
      }

      const { data: recentData, error: recentError } = await supabase
        .from("products")
        .select("*")
        .eq("disponible", true)
        .eq("status", "active")
        .in("store_id", activeStoreIds)
        .order("created_at", { ascending: false })
        .limit(15);

      if (recentError) console.error("Erreur produits récents :", recentError);

      setRecentProducts((recentData || []) as Product[]);

      const { data: allProductsData, error: allProductsError } = await supabase
        .from("products")
        .select("*")
        .eq("disponible", true)
        .eq("status", "active")
        .in("store_id", activeStoreIds)
        .order("created_at", { ascending: false })
        .limit(100);

      if (allProductsError)
        console.error("Erreur produits populaires :", allProductsError);

      const popular = ((allProductsData || []) as Product[])
        .map((product) => ({
          ...product,
          popularityScore: popularityScore(product),
        }))
        .sort((a, b) => {
          const difference =
            (b.popularityScore || 0) - (a.popularityScore || 0);
          if (difference !== 0) return difference;
          return (
            new Date(b.created_at || 0).getTime() -
            new Date(a.created_at || 0).getTime()
          );
        })
        .slice(0, 15);

      setPopularProducts(popular);

      const { data: storeData, error: storeError } = await supabase
        .from("stores")
        .select("id, nom_boutique, ville, image, created_at")
        .in("id", activeStoreIds)
        .order("created_at", { ascending: false });

      if (storeError) console.error("Erreur boutiques :", storeError);

      const { data: countsData, error: countsError } = await supabase
        .from("products")
        .select("id, store_id")
        .eq("disponible", true)
        .eq("status", "active")
        .in("store_id", activeStoreIds);

      if (countsError) console.error("Erreur comptage produits :", countsError);

      const counts: Record<string, number> = {};

      (countsData || []).forEach(
        (product: { store_id: number | string | null }) => {
          if (product.store_id != null) {
            const key = String(product.store_id);
            counts[key] = (counts[key] || 0) + 1;
          }
        },
      );

      const orderedStores = ((storeData || []) as StoreItem[])
        .map((store) => ({
          ...store,
          productCount: counts[String(store.id)] || 0,
        }))
        .sort((a, b) => (b.productCount || 0) - (a.productCount || 0));

      setStores(orderedStores);
      setNotice("");
    } catch (error) {
      console.error("Erreur chargement accueil :", error);
      setNotice(
        "Une erreur est survenue. Vérifie ta connexion puis réessaie.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadHomeData();
  }, [loadHomeData]);

  const handleSearch = () => {
    const query = search.trim();
    router.push(
      query ? `/recherche?q=${encodeURIComponent(query)}` : "/recherche",
    );
  };

  const openCategory = (name: string) => {
    router.push(`/recherche?q=${encodeURIComponent(name)}`);
  };

  const refresh = () => {
    setNotice("");
    void loadHomeData(true);
  };

  const visibleStores = stores.slice(0, 12);

  return (
    <main className="marchiva-page relative min-h-screen overflow-x-hidden bg-[#f1f6f4] pb-24 text-slate-900 md:pb-8">
      <WelcomeGate />
      <style jsx global>{`
        /* ---------- Keyframes ---------- */
        @keyframes ms-rise {
          from {
            opacity: 0;
            transform: translateY(24px) scale(.98);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        @keyframes ms-float {
          0%, 100% {
            transform: translateY(0) rotate(0deg);
          }
          50% {
            transform: translateY(-14px) rotate(3deg);
          }
        }
        @keyframes ms-drift {
          0%, 100% {
            transform: translate(0, 0);
          }
          50% {
            transform: translate(12px, -10px);
          }
        }
        @keyframes ms-breathe {
          0%, 100% {
            transform: scale(1);
          }
          50% {
            transform: scale(1.05);
          }
        }
        @keyframes ms-glow {
          0%, 100% {
            box-shadow: 0 8px 22px rgba(16,185,129,.18);
          }
          50% {
            box-shadow: 0 14px 38px rgba(16,185,129,.42);
          }
        }
        @keyframes ms-shimmer {
          from {
            background-position: 200% 0;
          }
          to {
            background-position: -200% 0;
          }
        }
        @keyframes ms-sparkle {
          0%, 100% {
            opacity: .55;
            transform: scale(.9) rotate(0deg);
          }
          50% {
            opacity: 1;
            transform: scale(1.15) rotate(14deg);
          }
        }
        @keyframes ms-shine {
          0% {
            transform: translateX(-150%) skewX(-20deg);
          }
          55%, 100% {
            transform: translateX(180%) skewX(-20deg);
          }
        }
        @keyframes ms-spin {
          to {
            transform: rotate(360deg);
          }
        }
        @keyframes ms-spin-rev {
          to {
            transform: rotate(-360deg);
          }
        }
        @keyframes ms-bob3d {
          0%, 100% {
            transform: perspective(500px) translateY(0) rotateX(8deg) rotateY(-10deg);
          }
          50% {
            transform: perspective(500px) translateY(-14px) rotateX(-6deg) rotateY(12deg);
          }
        }
        @keyframes ms-text {
          to {
            background-position: 300% 0;
          }
        }
        @keyframes ms-pulse-ring {
          0% {
            transform: scale(1);
            opacity: .7;
          }
          80%, 100% {
            transform: scale(2.6);
            opacity: 0;
          }
        }
        @keyframes ms-aurora {
          0%, 100% {
            transform: translate(0, 0) scale(1);
          }
          33% {
            transform: translate(40px, -30px) scale(1.12);
          }
          66% {
            transform: translate(-30px, 20px) scale(.94);
          }
        }
        @keyframes ms-ring {
          0%, 100% {
            transform: rotate(0);
          }
          15% {
            transform: rotate(14deg);
          }
          30% {
            transform: rotate(-12deg);
          }
          45% {
            transform: rotate(8deg);
          }
          60% {
            transform: rotate(-6deg);
          }
        }
        @keyframes ms-particle {
          0% {
            transform: translateY(0) scale(1);
            opacity: 0;
          }
          20% {
            opacity: .9;
          }
          100% {
            transform: translateY(-120px) scale(.4);
            opacity: 0;
          }
        }
        @keyframes ms-progress {
          from {
            transform: scaleX(0);
          }
          to {
            transform: scaleX(1);
          }
        }
        @keyframes ms-underline {
          0%, 100% {
            transform: scaleX(.35);
          }
          50% {
            transform: scaleX(1);
          }
        }

        /* ---------- Glass screen ---------- */
        .glass {
          background: linear-gradient(135deg, rgba(255,255,255,.72), rgba(255,255,255,.42));
          -webkit-backdrop-filter: blur(18px) saturate(170%);
          backdrop-filter: blur(18px) saturate(170%);
          border: 1px solid rgba(255,255,255,.65);
          box-shadow:
            0 8px 32px rgba(15,23,42,.08),
            inset 0 1px 0 rgba(255,255,255,.9);
        }
        .glass-strong {
          background: linear-gradient(135deg, rgba(255,255,255,.86), rgba(255,255,255,.62));
          -webkit-backdrop-filter: blur(26px) saturate(190%);
          backdrop-filter: blur(26px) saturate(190%);
          border: 1px solid rgba(255,255,255,.8);
          box-shadow:
            0 14px 44px rgba(15,23,42,.1),
            inset 0 1px 0 rgba(255,255,255,.95);
        }
        .glass-dark {
          background: linear-gradient(135deg, rgba(255,255,255,.22), rgba(255,255,255,.08));
          -webkit-backdrop-filter: blur(20px) saturate(160%);
          backdrop-filter: blur(20px) saturate(160%);
          border: 1px solid rgba(255,255,255,.32);
          box-shadow:
            0 10px 36px rgba(2,44,34,.28),
            inset 0 1px 0 rgba(255,255,255,.35);
        }
        .glass-chip {
          background: rgba(255,255,255,.78);
          -webkit-backdrop-filter: blur(10px);
          backdrop-filter: blur(10px);
          border: 1px solid rgba(255,255,255,.85);
          box-shadow: 0 4px 14px rgba(15,23,42,.06), inset 0 1px 0 #fff;
        }

        /* ---------- Fond & barre de progression ---------- */
        .page-aurora {
          position: absolute;
          inset: 0 0 auto 0;
          height: 760px;
          overflow: hidden;
          pointer-events: none;
          z-index: 0;
        }
        .page-aurora span {
          position: absolute;
          border-radius: 9999px;
          filter: blur(80px);
          animation: ms-aurora 16s ease-in-out infinite;
        }
        .scroll-progress {
          position: fixed;
          inset: 0 0 auto 0;
          height: 3px;
          z-index: 60;
          transform-origin: left;
          transform: scaleX(0);
          background: linear-gradient(90deg, #34d399, #2dd4bf, #a3e635);
          pointer-events: none;
        }
        @supports (animation-timeline: scroll()) {
          .scroll-progress {
            animation: ms-progress linear both;
            animation-timeline: scroll(root block);
          }
        }

        /* ---------- Apparition au scroll ---------- */
        .reveal {
          opacity: 0;
          transform: translateY(34px);
          filter: blur(6px);
          transition:
            opacity .8s cubic-bezier(.2,.8,.2,1),
            transform .8s cubic-bezier(.2,.8,.2,1),
            filter .8s cubic-bezier(.2,.8,.2,1);
          will-change: opacity, transform;
        }
        /* Une fois affiché : plus de filter ni de will-change,
           sinon le backdrop-filter (verre) des cartes ne fonctionne pas */
        .reveal-in {
          opacity: 1;
          transform: none;
          filter: none;
          will-change: auto;
        }

        /* ---------- Icônes 3D ---------- */
        .icon3d {
          transform-style: preserve-3d;
          box-shadow:
            inset 0 1.5px 0 rgba(255,255,255,.7),
            inset 0 -5px 9px rgba(0,0,0,.2),
            0 1px 0 rgba(255,255,255,.5),
            0 12px 20px -8px rgba(15,23,42,.45);
          transition:
            transform .45s cubic-bezier(.2,.8,.2,1),
            box-shadow .45s ease;
        }
        .icon3d-gloss {
          position: absolute;
          inset: 0;
          border-radius: inherit;
          background: linear-gradient(155deg, rgba(255,255,255,.6) 0%, rgba(255,255,255,.08) 42%, transparent 60%);
          pointer-events: none;
        }
        .icon3d-glyph {
          filter: drop-shadow(0 3px 2px rgba(0,0,0,.3));
          transition: transform .45s cubic-bezier(.2,.8,.2,1);
        }
        .group:hover .icon3d,
        .icon3d:hover {
          transform: perspective(320px) rotateX(16deg) rotateY(-18deg) translateY(-4px) scale(1.1);
          box-shadow:
            inset 0 1.5px 0 rgba(255,255,255,.8),
            inset 0 -6px 10px rgba(0,0,0,.24),
            0 1px 0 rgba(255,255,255,.5),
            0 20px 28px -10px rgba(15,23,42,.5);
        }
        .group:hover .icon3d-glyph,
        .icon3d:hover .icon3d-glyph {
          transform: translateZ(16px) scale(1.1);
        }
        .hero-bob {
          animation: ms-bob3d 7s ease-in-out infinite;
        }

        /* ---------- Marque ---------- */
        .brand-mark {
          isolation: isolate;
          animation: ms-breathe 4s ease-in-out infinite;
        }
        .brand-mark-shine {
          z-index: 1;
          transform: translateX(-150%) skewX(-20deg);
          animation: ms-shine 5s ease-in-out infinite;
        }

        /* ---------- Hero ---------- */
        .hero-enter {
          animation: ms-rise .9s cubic-bezier(.2,.8,.2,1) both;
        }
        .hero-enter-delay {
          animation: ms-rise .9s .15s cubic-bezier(.2,.8,.2,1) both;
        }
        .hero-enter-late {
          animation: ms-rise .9s .3s cubic-bezier(.2,.8,.2,1) both;
        }
        .hero-float {
          animation: ms-float 6s ease-in-out infinite;
        }
        .hero-drift {
          animation: ms-drift 7s ease-in-out infinite;
        }
        .hero-glow {
          animation: ms-glow 3.5s ease-in-out infinite;
        }
        .hero-sparkle {
          animation: ms-sparkle 3s ease-in-out infinite;
        }
        .orbit-ring {
          animation: ms-spin 38s linear infinite;
        }
        .orbit-ring-rev {
          animation: ms-spin-rev 26s linear infinite;
        }
        .hero-particle {
          animation: ms-particle linear infinite;
        }
        .text-shimmer {
          background: linear-gradient(90deg, #d9f99d, #ffffff, #bef264, #ffffff, #d9f99d);
          background-size: 300% 100%;
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          animation: ms-text 7s linear infinite;
        }
        .underline-pulse {
          animation: ms-underline 3.2s ease-in-out infinite;
        }
        .hero-grid-pattern {
          background-image: radial-gradient(rgba(255,255,255,.18) 1px, transparent 1px);
          background-size: 22px 22px;
          mask-image: linear-gradient(to left, black, transparent 85%);
        }
        .pulse-ring {
          animation: ms-pulse-ring 2s ease-out infinite;
        }

        /* ---------- Listes qui défilent (AutoMarquee) ---------- */
        .marquee-viewport {
          overflow: hidden;
          touch-action: pan-y;
          cursor: grab;
          user-select: none;
          -webkit-user-select: none;
          -webkit-touch-callout: none;
        }
        .marquee-viewport:active {
          cursor: grabbing;
        }
        .marquee-mask {
          -webkit-mask-image: linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent);
          mask-image: linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent);
        }
        .marquee-chip {
          transition:
            transform .25s ease,
            box-shadow .25s ease;
        }
        .marquee-chip:hover {
          transform: translateY(-3px);
          box-shadow: 0 12px 24px rgba(15,23,42,.12), inset 0 1px 0 #fff;
        }
        .marquee-chip:active {
          transform: scale(.96);
        }

        /* ---------- Cartes (verre) ---------- */
        .category-card,
        .product-card,
        .store-card,
        .quick-action {
          animation: ms-rise .7s cubic-bezier(.2,.8,.2,1) both;
          background: linear-gradient(145deg, rgba(255,255,255,.9), rgba(255,255,255,.64)) !important;
          -webkit-backdrop-filter: blur(14px) saturate(160%);
          backdrop-filter: blur(14px) saturate(160%);
          border-color: rgba(255,255,255,.85) !important;
          box-shadow: 0 8px 28px rgba(15,23,42,.07), inset 0 1px 0 rgba(255,255,255,.95);
        }
        .category-card {
          position: relative;
          overflow: hidden;
          transition:
            transform .35s cubic-bezier(.2,.8,.2,1),
            box-shadow .35s ease;
        }
        .category-card:hover {
          transform: translateY(-6px);
        }
        .category-card:active {
          transform: scale(.97);
        }

        .product-card,
        .store-card {
          transition:
            transform .38s cubic-bezier(.2,.8,.2,1),
            box-shadow .38s ease,
            border-color .38s ease;
        }
        .product-card:hover,
        .store-card:hover {
          transform: translateY(-9px);
        }
        .product-card:active,
        .store-card:active {
          transform: scale(.98);
        }
        .product-card:hover,
        .store-card:hover,
        .category-card:hover,
        .quick-action:hover {
          box-shadow:
            0 26px 44px rgba(15,23,42,.14),
            0 0 0 1px rgba(16,185,129,.25),
            inset 0 1px 0 #fff;
        }
        .product-photo::after,
        .store-photo::after {
          content: "";
          position: absolute;
          inset: 0;
          background: linear-gradient(110deg, transparent 30%, rgba(255,255,255,.5) 50%, transparent 70%);
          transform: translateX(-130%);
          transition: transform .9s ease;
          pointer-events: none;
        }
        .product-card:hover .product-photo::after,
        .store-card:hover .store-photo::after {
          transform: translateX(130%);
        }

        .product-open {
          opacity: 0;
          transform: translateY(8px) scale(.8);
          transition:
            opacity .3s ease,
            transform .3s cubic-bezier(.2,.8,.2,1);
        }
        .product-card:hover .product-open,
        .product-card:focus-visible .product-open {
          opacity: 1;
          transform: translateY(0) scale(1);
        }
        .product-arrow {
          transition:
            background .25s ease,
            color .25s ease,
            transform .25s ease;
        }
        .product-card:hover .product-arrow {
          transform: translateX(3px);
          background: #059669;
          color: white;
        }
        .price-text {
          background: linear-gradient(90deg, #047857, #0d9488);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
        }
        .store-fallback {
          transition: transform .4s ease;
        }

        .quick-action {
          transition:
            transform .3s cubic-bezier(.2,.8,.2,1),
            box-shadow .3s ease,
            border-color .3s ease;
        }
        .quick-action::after {
          content: "";
          position: absolute;
          inset: 0;
          background: linear-gradient(110deg, transparent 35%, rgba(16,185,129,.1) 50%, transparent 65%);
          transform: translateX(-120%);
          transition: transform .7s ease;
          pointer-events: none;
        }
        .quick-action:hover {
          transform: translateY(-5px);
        }
        .quick-action:hover::after {
          transform: translateX(120%);
        }

        /* ---------- Boutons & liens ---------- */
        .marchiva-button {
          transition: transform .2s ease, box-shadow .2s ease, filter .2s ease;
        }
        .marchiva-button:hover {
          transform: translateY(-2px);
          filter: brightness(1.05);
          box-shadow: 0 12px 28px rgba(5,150,105,.28);
        }
        .marchiva-button:active {
          transform: scale(.96);
        }
        .heading-dash {
          animation: ms-underline 3.5s ease-in-out infinite;
          transform-origin: left;
        }

        .marchiva-skeleton {
          background: linear-gradient(100deg, #e9eef3 20%, #f9fbfc 40%, #e9eef3 60%);
          background-size: 200% 100%;
          animation: ms-shimmer 1.45s linear infinite;
        }
        .horizontal-scroll {
          scrollbar-width: none;
          -ms-overflow-style: none;
          -webkit-overflow-scrolling: touch;
        }
        .horizontal-scroll::-webkit-scrollbar {
          display: none;
        }

        .footer-link {
          position: relative;
        }
        .footer-link::after {
          content: "";
          position: absolute;
          bottom: -4px;
          left: 0;
          width: 0;
          height: 2px;
          border-radius: 99px;
          background: #10b981;
          transition: width .25s ease;
        }
        .footer-link:hover::after {
          width: 100%;
        }

        .mobile-nav-item span {
          transition: transform .2s ease, background .2s ease;
        }
        .mobile-nav-item:hover span {
          transform: translateY(-3px);
        }
        .nav-dot {
          animation: ms-rise .4s ease both;
        }

        .header-action {
          transition: transform .2s ease, background .2s ease, color .2s ease;
        }
        .header-action:hover {
          transform: translateY(-2px);
        }
        .header-bell:hover svg {
          animation: ms-ring .8s ease;
          transform-origin: top center;
        }
        .empty-state {
          transition: border-color .3s ease, transform .3s ease;
        }
        .empty-state:hover {
          border-color: rgba(16,185,129,.5);
          transform: translateY(-3px);
        }

        @media (prefers-reduced-motion: reduce) {
          *,
          *::before,
          *::after {
            animation-duration: .01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: .01ms !important;
          }
          .reveal {
            opacity: 1;
            transform: none;
            filter: none;
          }
        }
      `}</style>

      <div className="scroll-progress" aria-hidden="true" />

      <div className="page-aurora" aria-hidden="true">
        <span className="-left-24 top-10 h-96 w-96 bg-emerald-300/40" />
        <span
          className="right-0 top-0 h-[420px] w-[420px] bg-cyan-300/35"
          style={{ animationDelay: "-5s" }}
        />
        <span
          className="left-1/3 top-72 h-80 w-80 bg-lime-200/40"
          style={{ animationDelay: "-9s" }}
        />
      </div>

      <header className="glass-strong sticky top-0 z-40 border-b">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="group flex shrink-0 items-center gap-2.5"
            aria-label="MARCHIVA, accueil"
          >
            <BrandMark />
            <span className="leading-tight">
              <span className="block text-xl font-black tracking-[-.055em] text-slate-900 sm:text-[23px]">
                MARCHIVA<span className="text-emerald-500">.</span>
              </span>
              <span className="mt-1 hidden text-[9px] font-bold uppercase tracking-[.17em] text-slate-400 sm:block">
                Le marché à portée de main
              </span>
            </span>
          </Link>

          <form
            className="glass mx-auto hidden w-full max-w-xl items-center gap-2 rounded-2xl px-3 py-2 transition focus-within:border-emerald-400 focus-within:shadow-lg focus-within:shadow-emerald-500/15 md:flex"
            onSubmit={(event) => {
              event.preventDefault();
              handleSearch();
            }}
          >
            <Search size={19} className="ml-1 shrink-0 text-slate-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Rechercher un produit, une marque..."
              aria-label="Rechercher un produit ou une boutique"
              className="w-full bg-transparent py-1.5 text-sm outline-none placeholder:text-slate-400"
            />
            {search && (
              <button
                type="button"
                aria-label="Effacer la recherche"
                onClick={() => setSearch("")}
              >
                <X size={15} className="text-slate-400" />
              </button>
            )}
            <button
              type="submit"
              className="marchiva-button rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 px-4 py-2.5 text-xs font-extrabold text-white"
            >
              Rechercher
            </button>
          </form>

          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
            <Link
              href="/notifications"
              aria-label="Notifications"
              className="header-action header-bell relative flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-emerald-50/80 hover:text-emerald-800"
            >
              <Bell size={20} />
              <span className="absolute right-2 top-2 flex h-2 w-2">
                <span className="pulse-ring absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white" />
              </span>
            </Link>
            <Link
              href="/favoris"
              aria-label="Mes favoris"
              className="header-action flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-rose-50/80 hover:text-rose-700"
            >
              <Heart size={20} />
            </Link>
            <Link
              href="/profil"
              aria-label="Mon profil"
              className="header-action glass-chip flex h-10 w-10 items-center justify-center rounded-xl text-slate-700 hover:text-emerald-800"
            >
              <UserRound size={20} />
            </Link>
          </div>
        </div>

        <form
          className="flex items-center gap-2 border-t border-white/60 px-4 py-2.5 md:hidden"
          onSubmit={(event) => {
            event.preventDefault();
            handleSearch();
          }}
        >
          <Search size={18} className="shrink-0 text-slate-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Que recherchez-vous ?"
            aria-label="Rechercher"
            className="w-full bg-transparent py-1 text-sm outline-none placeholder:text-slate-400"
          />
          <button
            type="submit"
            aria-label="Lancer la recherche"
            className="marchiva-button flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white"
          >
            <ArrowRight size={17} />
          </button>
        </form>
      </header>

      {!online && (
        <div className="relative z-10 flex items-center justify-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900">
          <WifiOff size={15} />
          Vous êtes hors ligne. Certaines informations peuvent ne pas être à jour.
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="relative z-10 mx-auto mt-3 flex max-w-7xl items-center justify-between gap-3 px-4 text-sm text-amber-800"
        >
          <span>{notice}</span>
          <button onClick={() => setNotice("")} aria-label="Fermer le message">
            <X size={16} />
          </button>
        </div>
      )}

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* ------------------------------ HERO ------------------------------ */}
        <section className="hero-shell relative isolate mt-5 overflow-hidden rounded-[30px] bg-gradient-to-br from-emerald-600 via-green-700 to-teal-900 px-5 py-8 text-white shadow-2xl shadow-emerald-950/20 sm:mt-7 sm:rounded-[40px] sm:px-10 sm:py-12 lg:px-14 lg:py-14">
          <div className="hero-grid-pattern pointer-events-none absolute inset-0 -z-10 opacity-60" />
          <div className="hero-float pointer-events-none absolute -right-20 -top-28 -z-10 h-80 w-80 rounded-full bg-lime-300/25 blur-3xl" />
          <div className="hero-drift pointer-events-none absolute -bottom-28 left-[30%] -z-10 h-72 w-72 rounded-full bg-cyan-300/25 blur-3xl" />
          <Sparkles
            className="hero-sparkle pointer-events-none absolute right-[34%] top-[17%] hidden text-lime-200/80 lg:block"
            size={22}
          />

          {particles.map((particle, index) => (
            <span
              key={index}
              aria-hidden="true"
              className="hero-particle pointer-events-none absolute -z-10 rounded-full bg-white/70"
              style={{
                left: particle.left,
                top: particle.top,
                width: particle.size,
                height: particle.size,
                animationDelay: particle.delay,
                animationDuration: particle.duration,
              }}
            />
          ))}

          <div className="relative grid items-center gap-10 lg:grid-cols-[1.2fr_.8fr]">
            <div>
              <div className="glass-dark hero-enter inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-bold text-emerald-50 sm:text-sm">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-lime-300 text-emerald-950">
                  <Sparkles size={14} />
                </span>
                Découvrez une nouvelle façon de magasiner
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-lime-300" />
              </div>

              <h1 className="hero-enter mt-5 max-w-2xl text-[36px] font-black leading-[1.08] tracking-[-.045em] sm:mt-6 sm:text-5xl lg:text-[60px]">
                Le bon produit.
                <br />
                <span className="relative mt-1 inline-block">
                  <span className="text-shimmer">Le bon endroit.</span>
                  <span className="underline-pulse absolute -bottom-1 left-0 h-1 w-full origin-left rounded-full bg-lime-200/70" />
                </span>
              </h1>

              <p className="hero-enter-delay mt-5 max-w-xl text-sm leading-7 text-emerald-50/90 sm:text-base">
                Bienvenue sur MARCHIVA. Explorez les produits, découvrez les
                boutiques et comparez les offres pour trouver ce qu’il vous
                faut, près de chez vous.
              </p>

              <div className="hero-enter-delay mt-7 flex flex-wrap gap-3 sm:mt-8">
                <Link
                  href="/recherche"
                  className="marchiva-button hero-glow group inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3.5 text-sm font-extrabold text-emerald-900 shadow-lg sm:px-6"
                >
                  <Search size={18} />
                  Trouver un produit
                  <ArrowRight
                    size={16}
                    className="transition group-hover:translate-x-1"
                  />
                </Link>
                <Link
                  href="/autour-de-moi"
                  className="marchiva-button glass-dark inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-bold text-white hover:bg-white/20 sm:px-6"
                >
                  <Compass size={18} />
                  Autour de moi
                </Link>
              </div>

              <div className="hero-enter-late mt-7 flex flex-wrap items-center gap-x-5 gap-y-3 text-xs font-semibold text-emerald-50/90 sm:mt-8 sm:text-sm">
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-lime-200" />
                  Boutiques locales
                </span>
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-lime-200" />
                  Offres à découvrir
                </span>
              </div>
            </div>

            {/* Visuel 3D */}
            <div className="relative hidden min-h-[360px] items-center justify-center lg:flex">
              <div className="orbit-ring absolute h-[340px] w-[340px] rounded-full border border-dashed border-white/25" />
              <div className="orbit-ring-rev absolute h-[250px] w-[250px] rounded-full border border-white/15" />

              <div className="glass-dark hero-float relative flex h-60 w-60 items-center justify-center rounded-[48px]">
                <div className="absolute inset-4 rounded-[36px] border border-dashed border-white/25" />
                <div className="hero-drift absolute inset-9 rounded-[30px] bg-gradient-to-br from-white/20 to-transparent" />
                <div className="relative flex h-36 w-36 items-center justify-center rounded-[38px] border border-white/60 bg-white shadow-2xl shadow-emerald-950/30">
                  <BrandMark large />
                </div>

                <div className="glass-strong hero-drift absolute -left-14 top-6 flex items-center gap-2.5 rounded-2xl p-3 text-slate-800">
                  <Icon3D
                    icon={<ShoppingBag size={19} />}
                    from="from-emerald-400"
                    to="to-green-600"
                    size="sm"
                  />
                  <span>
                    <span className="block text-xs font-extrabold">
                      Vos trouvailles
                    </span>
                    <span className="mt-1 block text-[10px] text-slate-500">
                      En un seul endroit
                    </span>
                  </span>
                </div>
                <div className="glass-strong hero-float absolute -bottom-4 -right-10 flex items-center gap-2.5 rounded-2xl p-3 text-slate-800">
                  <Icon3D
                    icon={<Star size={19} />}
                    from="from-amber-300"
                    to="to-orange-500"
                    size="sm"
                  />
                  <span>
                    <span className="block text-xs font-extrabold">
                      Explorez librement
                    </span>
                    <span className="mt-1 block text-[10px] text-slate-500">
                      À votre rythme
                    </span>
                  </span>
                </div>
              </div>

              <Icon3D
                icon={<Smartphone size={24} />}
                from="from-sky-300"
                to="to-blue-600"
                size="md"
                className="hero-bob absolute left-4 top-4"
              />
              <Icon3D
                icon={<Shirt size={24} />}
                from="from-pink-300"
                to="to-rose-600"
                size="md"
                className="hero-bob absolute right-2 top-14"
              />
              <Icon3D
                icon={<Laptop size={22} />}
                from="from-violet-300"
                to="to-purple-700"
                size="sm"
                className="hero-bob absolute bottom-8 left-0"
              />
              <Icon3D
                icon={<Heart size={22} />}
                from="from-red-300"
                to="to-red-600"
                size="sm"
                className="hero-bob absolute bottom-2 right-16"
              />
              <div className="hero-sparkle absolute right-5 top-0 text-lime-200">
                <Sparkles size={25} />
              </div>
              <div className="hero-float absolute bottom-16 left-24 flex h-10 w-10 items-center justify-center rounded-2xl bg-white/10 text-white backdrop-blur-sm">
                <Zap size={19} />
              </div>
            </div>
          </div>
        </section>

        {/* ------------------------ Défilement catégories ------------------------ */}
        <Reveal className="mt-6">
          <div
            className="glass rounded-[28px] py-1.5"
            aria-label="Catégories populaires"
          >
            <AutoMarquee className="marquee-mask px-1 py-2.5" speed={0.055}>
              {categories.map((category) => (
                <button
                  key={category.name}
                  onClick={() => openCategory(category.name)}
                  className="marquee-chip glass-chip inline-flex shrink-0 items-center gap-3 rounded-full py-2 pl-2 pr-5 text-sm font-extrabold text-slate-800"
                >
                  <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-2xl bg-white shadow-md ring-2 ring-white">
                    <img
                      src={category.image}
                      alt=""
                      draggable={false}
                      className="h-full w-full object-cover"
                    />
                  </span>
                  {category.name}
                </button>
              ))}
            </AutoMarquee>
          </div>
        </Reveal>

        {/* ------------------------------ CATÉGORIES ------------------------------ */}
        <Reveal className="mt-10 sm:mt-12">
          <section>
            <div className="mb-5 sm:mb-6">
              <p className="mb-1.5 flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[.18em] text-emerald-700 sm:text-[11px]">
                <Sparkles size={14} /> À explorer
              </p>
              <h2 className="text-xl font-black tracking-tight text-slate-900 sm:text-2xl">
                Parcourir les catégories
              </h2>
              <p className="mt-1.5 text-sm text-slate-500">
                Trouvez rapidement ce qui vous intéresse.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 sm:gap-4 lg:grid-cols-9">
              {categories.map((category, index) => (
                <button
                  key={category.name}
                  onClick={() => openCategory(category.name)}
                  className="category-card group relative aspect-[4/5] w-full overflow-hidden rounded-[22px] border text-left sm:aspect-square sm:rounded-[26px]"
                  style={{ animationDelay: `${index * 45}ms` }}
                  aria-label={`Catégorie ${category.name}`}
                >
                  <img
                    src={category.image}
                    alt={category.name}
                    loading="lazy"
                    draggable={false}
                    className="absolute inset-0 h-full w-full object-cover transition duration-700 ease-out group-hover:scale-110"
                  />
                  <span className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-slate-950/45 to-transparent" />
                  <span className="glass-chip absolute inset-x-1.5 bottom-1.5 flex items-center justify-between gap-1 rounded-2xl px-2.5 py-2 text-[11px] font-extrabold text-slate-800 sm:inset-x-2 sm:bottom-2 sm:text-xs">
                    <span className="truncate">{category.name}</span>
                    <ChevronRight
                      size={14}
                      className="shrink-0 text-emerald-700 transition group-hover:translate-x-1"
                    />
                  </span>
                </button>
              ))}
            </div>
          </section>
        </Reveal>

        {/* ------------------------------ POPULAIRES ------------------------------ */}
        <Reveal className="mt-11 sm:mt-14">
          <section>
            <SectionHeading
              eyebrow="À ne pas manquer"
              title="Produits populaires"
              subtitle="Des articles à découvrir sur MARCHIVA"
              icon={<TrendingUp size={22} />}
            />

            {loading ? (
              <div className="horizontal-scroll flex gap-3 overflow-x-auto pb-4">
                {Array.from({ length: 5 }).map((_, index) => (
                  <SkeletonProduct key={index} />
                ))}
              </div>
            ) : popularProducts.length > 0 ? (
              <AutoMarquee
                loop={popularProducts.length >= 3}
                className="-mx-1 px-1 pb-8 pt-4"
              >
                {popularProducts.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    index={index}
                  />
                ))}
              </AutoMarquee>
            ) : (
              <EmptyState
                icon={<Package size={28} />}
                title="Les produits arrivent bientôt"
                description="Les produits des boutiques actives apparaîtront ici."
                href="/recherche"
                action="Explorer le marché"
              />
            )}
          </section>
        </Reveal>

        {/* ------------------------------ NOUVEAUTÉS ------------------------------ */}
        <Reveal className="mt-6 sm:mt-8">
          <section>
            <SectionHeading
              eyebrow="Tout juste ajoutés"
              title="Dernières nouveautés"
              subtitle="Découvrez les produits récemment publiés"
              icon={<Zap size={21} />}
              blue
            />

            {loading ? (
              <div className="horizontal-scroll flex gap-3 overflow-x-auto pb-4">
                {Array.from({ length: 5 }).map((_, index) => (
                  <SkeletonProduct key={index} />
                ))}
              </div>
            ) : recentProducts.length > 0 ? (
              <AutoMarquee
                loop={recentProducts.length >= 3}
                speed={0.045}
                className="-mx-1 px-1 pb-8 pt-4"
              >
                {recentProducts.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    index={index}
                  />
                ))}
              </AutoMarquee>
            ) : (
              <EmptyState
                icon={<Package size={28} />}
                title="Aucune nouveauté pour le moment"
                description="Revenez bientôt pour découvrir les derniers ajouts."
                href="/recherche"
                action="Explorer le marché"
              />
            )}
          </section>
        </Reveal>

        {/* ------------------------------ BOUTIQUES ------------------------------ */}
        <Reveal className="mt-6 sm:mt-8">
          <section>
            <SectionHeading
              eyebrow="Commerces à découvrir"
              title="Boutiques populaires"
              subtitle="Découvrez les vendeurs et leurs produits"
              icon={<Store size={21} />}
            />

            {loading ? (
              <div className="horizontal-scroll flex gap-3 overflow-x-auto pb-4">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div
                    key={index}
                    className="glass w-[190px] shrink-0 rounded-[25px] p-2.5"
                  >
                    <div className="marchiva-skeleton h-32 rounded-[19px]" />
                    <div className="space-y-3 px-1.5 py-4">
                      <div className="marchiva-skeleton h-3 w-4/5 rounded-full" />
                      <div className="marchiva-skeleton h-3 w-3/5 rounded-full" />
                    </div>
                  </div>
                ))}
              </div>
            ) : visibleStores.length > 0 ? (
              <AutoMarquee
                loop={visibleStores.length >= 3}
                speed={0.04}
                className="-mx-1 px-1 pb-8 pt-4"
              >
                {visibleStores.map((store, index) => (
                  <StoreCard
                    key={store.id}
                    store={store}
                    index={index}
                  />
                ))}
              </AutoMarquee>
            ) : (
              <EmptyState
                icon={<Store size={28} />}
                title="Les boutiques seront bientôt ici"
                description="Les boutiques actives seront présentées dans cette rubrique."
                href="/boutiques"
                action="Découvrir les boutiques"
              />
            )}
          </section>
        </Reveal>

        {/* ------------------------------ ACCÈS RAPIDE ------------------------------ */}
        <Reveal className="mt-6 sm:mt-8">
          <section>
            <div className="mb-5">
              <p className="mb-1.5 flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[.18em] text-emerald-700 sm:text-[11px]">
                <Compass size={14} /> Accès rapide
              </p>
              <h2 className="text-xl font-black tracking-tight text-slate-900 sm:text-2xl">
                Explorez MARCHIVA
              </h2>
              <p className="mt-1.5 text-sm text-slate-500">
                Retrouvez vos rubriques préférées en un instant.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <QuickAction
                icon={<Store size={21} />}
                title="Boutiques"
                description="Trouvez vos vendeurs"
                href="/boutiques"
                from="from-sky-400"
                to="to-blue-600"
              />
              <QuickAction
                icon={<MapPin size={21} />}
                title="Autour de moi"
                description="Explorez les environs"
                href="/autour-de-moi"
                from="from-amber-400"
                to="to-orange-600"
              />
              <QuickAction
                icon={<Heart size={21} />}
                title="Mes favoris"
                description="Retrouvez vos préférés"
                href="/favoris"
                from="from-pink-400"
                to="to-rose-600"
              />
            </div>
          </section>
        </Reveal>

        <Reveal className="my-9 flex justify-center sm:my-11">
          <button
            onClick={refresh}
            disabled={refreshing}
            className="marchiva-button glass-chip inline-flex items-center gap-2.5 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            {refreshing ? "Actualisation en cours..." : "Actualiser les données"}
          </button>
        </Reveal>

        {/* ------------------------------ FOOTER ------------------------------ */}
        <Reveal>
          <footer className="glass relative mb-3 overflow-hidden rounded-[28px]">
            <div className="h-1 w-full bg-gradient-to-r from-emerald-400 via-teal-500 to-lime-400" />
            <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[1.25fr_1fr] lg:p-10">
              <div>
                <Link href="/" className="inline-flex items-center gap-3">
                  <BrandMark />
                  <span>
                    <span className="block text-xl font-black tracking-[-.04em] text-slate-900">
                      MARCHIVA<span className="text-emerald-500">.</span>
                    </span>
                    <span className="mt-1 block text-[10px] font-bold uppercase tracking-[.15em] text-slate-400">
                      Le marché à portée de main
                    </span>
                  </span>
                </Link>
                <p className="mt-5 max-w-md text-sm leading-7 text-slate-500">
                  Découvrez des produits, explorez les boutiques et trouvez
                  ce dont vous avez besoin grâce à une expérience de recherche
                  simple et pratique.
                </p>
                <div className="glass-chip mt-5 inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-bold text-emerald-800">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-50">
                    <Check size={14} />
                  </span>
                  Votre marché, partout avec vous.
                </div>
                <div className="mt-6">
<h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-slate-700">                     Contactez-nous                   </h3>                   <div className="flex flex-wrap gap-3">                     <a href="https://chat.whatsapp.com/GAfyDJnXzVaH3mson6xAys?s=cl&p=a&ilr=1" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2.5 rounded-2xl border border-emerald-100 bg-white/80 px-4 py-3 text-sm font-bold text-slate-700 shadow-sm transition hover:-translate-y-1 hover:shadow-md">                       <img src="/assets/image/whatsapp-logo-icon-isolated-on-transparent-background-free-png.png" alt="WhatsApp" className="h-7 w-7 object-contain" />                       WhatsApp                     </a>                     <a href="mailto:marketrdc7@gmail.com" className="inline-flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-sm font-bold text-slate-700 shadow-sm transition hover:-translate-y-1 hover:shadow-md">                       <img src="/assets/image/gmail-icon-free-png.png" alt="Gmail" className="h-7 w-7 object-contain" />                       Gmail                     </a>                   </div>                 </div>
              </div>

              <div className="grid grid-cols-2 gap-6 sm:grid-cols-3">
                <div>
                  <h3 className="mb-4 text-[10px] font-extrabold uppercase tracking-[.16em] text-slate-800">
                    Découvrir
                  </h3>
                  <div className="flex flex-col items-start gap-3.5">
                    <FooterLink href="/recherche">Recherche</FooterLink>
                    <FooterLink href="/produits">Produits</FooterLink>
                    <FooterLink href="/boutiques">Boutiques</FooterLink>
                  </div>
                </div>
                <div>
                  <h3 className="mb-4 text-[10px] font-extrabold uppercase tracking-[.16em] text-slate-800">
                    Mon espace
                  </h3>
                  <div className="flex flex-col items-start gap-3.5">
                    <FooterLink href="/favoris">Mes favoris</FooterLink>
                    <FooterLink href="/profil">Mon profil</FooterLink>
                    <FooterLink href="/notifications">Notifications</FooterLink>
                  </div>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <h3 className="mb-4 text-[10px] font-extrabold uppercase tracking-[.16em] text-slate-800">
                    À proximité
                  </h3>
                  <div className="flex flex-col items-start gap-3.5">
                    <FooterLink href="/autour-de-moi">
                      Autour de moi
                    </FooterLink>
                    <FooterLink href="/recherche">
                      Trouver un produit
                    </FooterLink>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2 border-t border-white/60 bg-white/40 px-6 py-4 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-8">
              <span>
                © {new Date().getFullYear()} MARCHIVA. Tous droits réservés.
              </span>
              <span className="font-medium">
                Pensé pour faciliter vos achats.
              </span>
            </div>
          </footer>
        </Reveal>
      </div>

      <nav
        aria-label="Navigation mobile"
        className="glass-strong fixed inset-x-0 bottom-0 z-50 border-t px-2 pb-[max(env(safe-area-inset-bottom),8px)] pt-2 md:hidden"
      >
        <div className="mx-auto flex max-w-lg items-center justify-around">
          <MobileNavItem
            href="/"
            icon={<Home size={20} />}
            label="Accueil"
            active
          />
          <MobileNavItem
            href="/recherche"
            icon={<Search size={20} />}
            label="Recherche"
          />
          <MobileNavItem
            href="/autour-de-moi"
            icon={<Compass size={20} />}
            label="Autour"
          />
          <MobileNavItem
            href="/favoris"
            icon={<Heart size={20} />}
            label="Favoris"
          />
          <MobileNavItem
            href="/profil"
            icon={<UserRound size={20} />}
            label="Profil"
          />
        </div>
      </nav>
    </main>
  );
}

function EmptyState({
  icon,
  title,
  description,
  href,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  href: string;
  action: string;
}) {
  return (
    <div className="empty-state glass rounded-[26px] border-dashed px-5 py-10 text-center sm:py-12">
      <Icon3D
        icon={icon}
        from="from-emerald-400"
        to="to-teal-600"
        size="lg"
        className="hero-bob mx-auto"
      />
      <h3 className="mt-5 text-base font-extrabold text-slate-800">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
        {description}
      </p>
      <Link
        href={href}
        className="marchiva-button mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 px-4 py-3 text-sm font-bold text-white"
      >
        {action} <ArrowRight size={15} />
      </Link>
    </div>
  );
}
