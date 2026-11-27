
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Apple,
  ArrowDownRight,
  ArrowRight,
  Baby,
  Bell,
  BookOpen,
  Car,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Compass,
  Dumbbell,
  Footprints,
  Heart,
  Home,
  Laptop,
  MapPin,
  Menu,
  Package,
  RefreshCw,
  Refrigerator,
  Search,
  Shirt,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Star,
  Store,
  TrendingUp,
  UserRound,
  Watch,
  Wifi,
  WifiOff,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import { supabase } from "../../lib/supabase";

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
  icon: ComponentType<{ size?: number; className?: string }>;
  color: string;
  background: string;
  description: string;
};

const categories: Category[] = [
  { name: "TÃ©lÃ©phones", icon: Smartphone, color: "text-blue-700", background: "bg-blue-50", description: "Mobiles et accessoires" },
  { name: "Mode", icon: Shirt, color: "text-pink-700", background: "bg-pink-50", description: "Style et vÃªtements" },
  { name: "Chaussures", icon: Footprints, color: "text-orange-700", background: "bg-orange-50", description: "Pour chaque occasion" },
  { name: "Maison", icon: Home, color: "text-emerald-700", background: "bg-emerald-50", description: "Tout pour la maison" },
  { name: "Meubles", icon: ShoppingBag, color: "text-amber-700", background: "bg-amber-50", description: "Confort et dÃ©coration" },
  { name: "Alimentation", icon: Apple, color: "text-red-700", background: "bg-red-50", description: "Produits du quotidien" },
  { name: "Automobile", icon: Car, color: "text-slate-700", background: "bg-slate-100", description: "Auto et mobilitÃ©" },
  { name: "Electronique", icon: Laptop, color: "text-violet-700", background: "bg-violet-50", description: "Technologie et audio" },
  { name: "ElectromÃ©nager", icon: Refrigerator, color: "text-cyan-700", background: "bg-cyan-50", description: "Ã‰quipements pratiques" },
  { name: "Sacs", icon: ShoppingBag, color: "text-rose-700", background: "bg-rose-50", description: "Accessoires et sacs" },
  { name: "BeautÃ©", icon: Sparkles, color: "text-fuchsia-700", background: "bg-fuchsia-50", description: "BeautÃ© et bien-Ãªtre" },
  { name: "Sport", icon: Dumbbell, color: "text-lime-800", background: "bg-lime-50", description: "Bouger et performer" },
  { name: "BÃ©bÃ©", icon: Baby, color: "text-sky-700", background: "bg-sky-50", description: "Pour les tout-petits" },
  { name: "Montres", icon: Watch, color: "text-indigo-700", background: "bg-indigo-50", description: "Le dÃ©tail qui compte" },
  { name: "Livres", icon: BookOpen, color: "text-yellow-800", background: "bg-yellow-50", description: "Lire et apprendre" },
  { name: "Services", icon: Wrench, color: "text-teal-700", background: "bg-teal-50", description: "Des services utiles" },
];

function productName(product: Product) {
  return product.nom || product.name || "Produit";
}

function productImage(product: Product): string {
  // Les colonnes de la base peuvent contenir une URL absolue ou une chaÃ®ne vide.
  // On nettoie les valeurs sans fabriquer de chemin Supabase/bucket non vÃ©rifiÃ©.
  const candidates = [product.image1, product.image, product.image_url];
  for (const candidate of candidates) {
    if (typeof candidate !== "string") continue;
    const value = candidate.trim();
    if (value) return value;
  }
  return "";
}

function formatPrice(product: Product) {
  const usd = Number(product.prix);
  const cdf = Number(product.prix_cdf);
  const currency = (product.monnaie || "").toUpperCase();

  const number = (value: number) =>
    new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(value);

  if (currency.includes("BOTH") || currency.includes("USD_CDF") || currency.includes("CDF_USD")) {
    const prices: string[] = [];
    if (Number.isFinite(usd) && usd > 0) prices.push(`${number(usd)} $`);
    if (Number.isFinite(cdf) && cdf > 0) prices.push(`${number(cdf)} FC`);
    return prices.length ? prices.join(" Â· ") : "Prix sur demande";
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
  ].join(" ").toLowerCase();

  const keywords: [string[], number][] = [
    [["iphone", "samsung", "tÃ©lÃ©phone", "telephone", "smartphone", "redmi", "tecno", "infinix"], 10],
    [["ordinateur", "laptop", "pc"], 8],
    [["vÃ©tement", "vetement", "robe", "pantalon", "chemise", "t-shirt", "mode"], 7],
    [["chaussure", "basket", "sandale"], 6],
    [["sac", "sacoche"], 5],
    [["Ecouteur", "ecouteur", "casque", "headphone"], 5],
    [["tÃ©lÃ©vision", "television", "tv"], 4],
    [["maison", "meuble", "canapÃ©", "canape", "table", "chaise"], 4],
    [["frigo", "rÃ©frigÃ©rateur", "refrigerateur", "cuisiniaire"], 4],
    [["nourriture", "aliment", "pain", "gateau", "gateau"], 3],
    [["voiture", "moto", "automobile"], 3],
  ];

  return keywords.reduce(
    (score, [terms, points]) =>
      score + (terms.some((term) => text.includes(term)) ? points : 0),
    0,
  );
}

function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span
      aria-label="Marchiva"
      className={`brand-mark relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-400 via-green-500 to-teal-700 font-black text-white shadow-lg shadow-emerald-600/20 ${
        compact ? "h-9 w-9 rounded-xl text-lg" : "h-12 w-12 text-2xl"
      }`}
    >
      <img src='/logo-marchiva.jpeg' alt='Marchiva' className='relative z-10 h-full w-full object-contain p-1'/>
      <span className="brand-mark-shine absolute inset-0 bg-gradient-to-tr from-transparent via-white/30 to-transparent" />
    </span>
  );
}

function SectionHeading({
  eyebrow,
  title,
  subtitle,
  icon,
  action,
  blue = false,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  icon: ReactNode;
  action?: () => void;
  blue?: boolean;
}) {
  return (
    <div className="mb-5 flex items-center justify-between gap-3 sm:mb-6">
      <div className="flex min-w-0 items-center gap-3">
        <div className={`section-icon flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
          blue ? "bg-blue-50 text-blue-700" : "bg-emerald-50 text-emerald-700"
        }`}>
          {icon}
        </div>
        <div className="min-w-0">
          <p className="mb-0.5 text-[10px] font-extrabold uppercase tracking-[.18em] text-emerald-700 sm:text-[11px]">
            {eyebrow}
          </p>
          <h2 className="text-lg font-black tracking-tight text-slate-900 sm:text-xl">
            {title}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">{subtitle}</p>
        </div>
      </div>
      {action && (
        <button
          onClick={action}
          className="see-all-button inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-50 sm:px-3 sm:text-sm"
        >
          Voir tout <ChevronRight size={16} />
        </button>
      )}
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
      className="product-card group w-[205px] shrink-0 cursor-pointer overflow-hidden rounded-[25px] border border-slate-200/70 bg-white sm:w-[225px]"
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
            key={image}
            src={image}
            alt={productName(product)}
            loading="lazy"
            decoding="async"
            onLoad={() => setImageError(false)}
            onError={() => {
              console.error("Marchiva : image produit impossible Ã  charger", {
                id: product.id,
                nom: productName(product),
                image1: product.image1,
                image: product.image,
                image_url: product.image_url,
                urlUtilisee: image,
              });
              setImageError(true);
            }}
            className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-110"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-emerald-300">
            <Package size={42} strokeWidth={1.4} />
            <span className="text-[10px] font-bold uppercase tracking-widest">Marchiva</span>
          </div>
        )}
        <div className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full border border-white/70 bg-white/95 px-2.5 py-1.5 text-[9px] font-extrabold tracking-wide text-emerald-800 shadow-sm">
          <CheckCircle2 size={11} /> DISPONIBLE
        </div>
        <div className="product-open absolute bottom-2.5 right-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-white text-emerald-800 shadow-lg">
          <ArrowDownRight size={17} />
        </div>
      </div>

      <div className="px-3.5 pb-4 pt-1">
        <p className="line-clamp-1 text-sm font-extrabold text-slate-800 transition-colors group-hover:text-emerald-800">
          {productName(product)}
        </p>
        <p className="mt-1.5 line-clamp-1 text-xs text-slate-500">
          {product.description || product.category || product.categorie || "Ã€ dÃ©couvrir"}
        </p>
        <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Prix</p>
            <p className="mt-0.5 line-clamp-1 text-sm font-black text-emerald-800">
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

function StoreCard({ store, index = 0 }: { store: StoreItem; index?: number }) {
  const router = useRouter();
  const [imageError, setImageError] = useState(false);

  return (
    <article
      className="store-card group w-[190px] shrink-0 cursor-pointer overflow-hidden rounded-[25px] border border-slate-200/70 bg-white sm:w-[210px]"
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
            key={store.image}
            src={store.image}
            alt={store.nom_boutique || "Boutique"}
            loading="lazy"
            decoding="async"
            onLoad={() => setImageError(false)}
            onError={() => {
              console.error("Marchiva : image boutique impossible Ã  charger", {
                id: store.id,
                nom: store.nom_boutique,
                image: store.image,
              });
              setImageError(true);
            }}
            className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
          />
        ) : (
          <div className="store-fallback flex h-16 w-16 items-center justify-center rounded-[22px] bg-white text-emerald-700 shadow-md shadow-emerald-900/5">
            <Store size={30} strokeWidth={1.6} />
          </div>
        )}
        <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full border border-white/80 bg-white/95 px-2.5 py-1.5 text-[9px] font-extrabold text-emerald-800 shadow-sm">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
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
        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
          <span className="text-xs text-slate-500">Produits disponibles</span>
          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-black text-emerald-800">
            {store.productCount || 0}
          </span>
        </div>
      </div>
    </article>
  );
}

function SkeletonProduct() {
  return (
    <div className="w-[205px] shrink-0 rounded-[25px] border border-slate-100 bg-white p-2.5 sm:w-[225px]">
      <div className="marketsev-skeleton h-40 rounded-[19px] sm:h-44" />
      <div className="space-y-3 px-1.5 pb-3 pt-4">
        <div className="marketsev-skeleton h-3 w-4/5 rounded-full" />
        <div className="marketsev-skeleton h-3 w-3/5 rounded-full" />
        <div className="marketsev-skeleton mt-4 h-5 w-2/3 rounded-full" />
      </div>
    </div>
  );
}

function QuickAction({
  icon,
  title,
  description,
  href,
  color,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  href: string;
  color: string;
}) {
  return (
    <Link href={href} className="quick-action group flex min-w-0 items-center gap-3.5 rounded-2xl border border-slate-200/70 bg-white p-4">
      <span className={`quick-icon flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${color}`}>
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-extrabold text-slate-800">{title}</span>
        <span className="mt-1 block text-xs leading-5 text-slate-500">{description}</span>
      </span>
      <ChevronRight size={17} className="shrink-0 text-slate-300 transition group-hover:translate-x-1 group-hover:text-emerald-700" />
    </Link>
  );
}

function FooterLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="footer-link text-sm text-slate-500 transition hover:text-emerald-800">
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
      className={`mobile-nav-item flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl py-2 text-[10px] font-bold transition ${
        active ? "text-emerald-800" : "text-slate-500 hover:text-emerald-700"
      }`}
    >
      <span className={`flex h-8 w-10 items-center justify-center rounded-xl transition ${active ? "bg-emerald-100" : ""}`}>
        {icon}
      </span>
      {label}
    </Link>
  );
}

export default function HomePage() {
  const router = useRouter();

  const [popularProducts, setPopularProducts] = useState<Product[]>([]);
  const [recentProducts, setRecentProducts] = useState<Product[]>([]);
  const [stores, setStores] = useState<StoreItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [online, setOnline] = useState(true);
  const [search, setSearch] = useState("");
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [notice, setNotice] = useState("");

  const visibleCategories = useMemo(
    () => showAllCategories ? categories : categories.slice(0, 8),
    [showAllCategories],
  );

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
        setNotice("Les donnÃ©es ne sont pas disponibles pour le moment.");
        return;
      }

      const activeStoreIds = (activeIdsData || [])
        .map((row: { store_id?: number | string | null }) => row.store_id)
        .filter((id: number | string | null | undefined): id is number | string => id != null);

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

      if (recentError) console.error("Erreur produits rÃ©cents :", recentError);

      setRecentProducts((recentData || []) as Product[]);

      const { data: allProductsData, error: allProductsError } = await supabase
        .from("products")
        .select("*")
        .eq("disponible", true)
        .eq("status", "active")
        .in("store_id", activeStoreIds)
        .order("created_at", { ascending: false })
        .limit(100);

      if (allProductsError) console.error("Erreur produits populaires :", allProductsError);

      const popular = ((allProductsData || []) as Product[])
        .map((product) => ({
          ...product,
          popularityScore: popularityScore(product),
        }))
        .sort((a, b) => {
          const difference = (b.popularityScore || 0) - (a.popularityScore || 0);
          if (difference !== 0) return difference;
          return new Date(b.created_at || 0).getTime() -
            new Date(a.created_at || 0).getTime();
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

      (countsData || []).forEach((product: { store_id: number | string | null }) => {
        if (product.store_id != null) {
          const key = String(product.store_id);
          counts[key] = (counts[key] || 0) + 1;
        }
      });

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
      setNotice("Une erreur est survenue. VÃ©rifie ta connexion puis rÃ©essaie.");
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
    router.push(query ? `/recherche?q=${encodeURIComponent(query)}` : "/recherche");
  };

  const openCategory = (name: string) => {
    router.push(`/recherche?q=${encodeURIComponent(name)}`);
  };

  const refresh = () => {
    setNotice("");
    void loadHomeData(true);
  };

  return (
    <main className="marketsev-page min-h-screen overflow-x-hidden bg-[#f7f9fc] pb-24 text-slate-900 md:pb-8">
      <style jsx global>{`
        @keyframes ms-rise {
          from { opacity: 0; transform: translateY(22px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes ms-float {
          0%, 100% { transform: translateY(0) rotate(0deg); }
          50% { transform: translateY(-12px) rotate(3deg); }
        }
        @keyframes ms-drift {
          0%, 100% { transform: translate(0, 0); }
          50% { transform: translate(10px, -9px); }
        }
        @keyframes ms-breathe {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.045); }
        }
        @keyframes ms-glow {
          0%, 100% { box-shadow: 0 8px 22px rgba(16,185,129,.14); }
          50% { box-shadow: 0 12px 32px rgba(16,185,129,.30); }
        }
        @keyframes ms-shimmer {
          from { background-position: 200% 0; }
          to { background-position: -200% 0; }
        }
        @keyframes ms-sparkle {
          0%, 100% { opacity: .55; transform: scale(.9) rotate(0deg); }
          50% { opacity: 1; transform: scale(1.1) rotate(12deg); }
        }
        @keyframes ms-shine {
          0% { transform: translateX(-150%) skewX(-20deg); }
          55%, 100% { transform: translateX(180%) skewX(-20deg); }
        }

        .brand-mark { isolation: isolate; animation: ms-breathe 4s ease-in-out infinite; }
        .brand-mark-shine {
          z-index: 1;
          transform: translateX(-150%) skewX(-20deg);
          animation: ms-shine 6s ease-in-out infinite;
        }
        .hero-enter { animation: ms-rise .8s cubic-bezier(.2,.8,.2,1) both; }
        .hero-enter-delay { animation: ms-rise .8s .13s cubic-bezier(.2,.8,.2,1) both; }
        .hero-enter-late { animation: ms-rise .8s .25s cubic-bezier(.2,.8,.2,1) both; }
        .hero-float { animation: ms-float 6s ease-in-out infinite; }
        .hero-drift { animation: ms-drift 7s ease-in-out infinite; }
        .hero-glow { animation: ms-glow 3.5s ease-in-out infinite; }
        .hero-sparkle { animation: ms-sparkle 3s ease-in-out infinite; }
        .section-reveal { animation: ms-rise .7s cubic-bezier(.2,.8,.2,1) both; }
        .category-card, .product-card, .store-card, .quick-action {
          animation: ms-rise .65s cubic-bezier(.2,.8,.2,1) both;
        }
        .category-card {
          transition: transform .28s ease, box-shadow .28s ease, border-color .28s ease;
        }
        .category-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 14px 30px rgba(15,23,42,.075);
          border-color: rgba(16,185,129,.32);
        }
        .category-icon { transition: transform .3s ease, box-shadow .3s ease; }
        .category-card:hover .category-icon {
          transform: translateY(-2px) rotate(-5deg) scale(1.06);
          box-shadow: 0 8px 15px rgba(15,23,42,.07);
        }
        .product-card, .store-card {
          transition: transform .3s ease, box-shadow .3s ease, border-color .3s ease;
        }
        .product-card:hover, .store-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 17px 35px rgba(15,23,42,.095);
          border-color: rgba(16,185,129,.26);
        }
        .product-open {
          opacity: 0;
          transform: translateY(5px);
          transition: opacity .25s ease, transform .25s ease;
        }
        .product-card:hover .product-open,
        .product-card:focus-visible .product-open {
          opacity: 1;
          transform: translateY(0);
        }
        .product-arrow { transition: background .25s ease, color .25s ease, transform .25s ease; }
        .product-card:hover .product-arrow {
          transform: translateX(2px);
          background: #059669;
          color: white;
        }
        .store-fallback { transition: transform .35s ease; }
        .store-card:hover .store-fallback { transform: translateY(-3px) scale(1.04); }
        .section-icon { transition: transform .3s ease; }
        .section-icon:hover { transform: rotate(-6deg) scale(1.05); }
        .quick-action {
          transition: transform .25s ease, box-shadow .25s ease, border-color .25s ease;
        }
        .quick-action:hover {
          transform: translateY(-3px);
          box-shadow: 0 12px 26px rgba(15,23,42,.07);
          border-color: rgba(16,185,129,.30);
        }
        .quick-icon { transition: transform .25s ease; }
        .quick-action:hover .quick-icon { transform: rotate(-6deg) scale(1.07); }
        .marketsev-button { transition: transform .2s ease, box-shadow .2s ease, filter .2s ease; }
        .marketsev-button:hover {
          transform: translateY(-2px);
          filter: brightness(1.035);
          box-shadow: 0 9px 24px rgba(5,150,105,.22);
        }
        .marketsev-button:active { transform: scale(.975); }
        .see-all-button svg { transition: transform .2s ease; }
        .see-all-button:hover svg { transform: translateX(3px); }
        .marketsev-skeleton {
          background: linear-gradient(100deg, #e9eef3 20%, #f9fbfc 40%, #e9eef3 60%);
          background-size: 200% 100%;
          animation: ms-shimmer 1.45s linear infinite;
        }
        .horizontal-scroll {
          scrollbar-width: none;
          -ms-overflow-style: none;
          scroll-behavior: smooth;
        }
        .horizontal-scroll::-webkit-scrollbar { display: none; }
        .footer-link { position: relative; }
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
        .footer-link:hover::after { width: 100%; }
        .mobile-nav-item span { transition: transform .2s ease, background .2s ease; }
        .mobile-nav-item:hover span { transform: translateY(-2px); }
        .header-action { transition: transform .2s ease, background .2s ease, color .2s ease; }
        .header-action:hover { transform: translateY(-1px); }
        .hero-grid-pattern {
          background-image: radial-gradient(rgba(255,255,255,.16) 1px, transparent 1px);
          background-size: 22px 22px;
          mask-image: linear-gradient(to left, black, transparent 85%);
        }

        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after {
            animation-duration: .01ms !important;
            animation-iteration-count: 1 !important;
            scroll-behavior: auto !important;
            transition-duration: .01ms !important;
          }
        }
      `}</style>

      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/90 backdrop-blur-2xl">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="group flex shrink-0 items-center gap-2.5" aria-label="Marchiva, accueil">
            <BrandMark />
            <span className="leading-tight">
              <span className="block text-xl font-black tracking-[-.055em] text-slate-900 sm:text-[23px]">
                Marchiva<span className="text-emerald-500">.</span>
              </span>
              <span className="mt-1 hidden text-[9px] font-bold uppercase tracking-[.17em] text-slate-400 sm:block">
                Le marchÃ© Ã  portÃ©e de main
              </span>
            </span>
          </Link>

          <form
            className="mx-auto hidden w-full max-w-xl items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50/90 px-3 py-2 transition focus-within:border-emerald-400 focus-within:bg-white focus-within:shadow-lg focus-within:shadow-emerald-500/10 md:flex"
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
              <button type="button" aria-label="Effacer la recherche" onClick={() => setSearch("")}>
                <X size={15} className="text-slate-400" />
              </button>
            )}
            <button type="submit" className="marketsev-button rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white">
              Rechercher
            </button>
          </form>

          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
            <Link href="/notifications" aria-label="Notifications" className="header-action relative flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-emerald-50 hover:text-emerald-800">
              <Bell size={20} />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white" />
            </Link>
            <Link href="/favoris" aria-label="Mes favoris" className="header-action flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-rose-50 hover:text-rose-700">
              <Heart size={20} />
            </Link>
            <Link href="/profil" aria-label="Mon profil" className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-800">
              <UserRound size={20} />
            </Link>
          </div>
        </div>

        <form
          className="flex items-center gap-2 border-t border-slate-100 px-4 py-2.5 md:hidden"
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
          <button type="submit" aria-label="Lancer la recherche" className="marketsev-button flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <ArrowRight size={17} />
          </button>
        </form>
      </header>

      {!online && (
        <div className="flex items-center justify-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900">
          <WifiOff size={15} />
          Vous Ãªtes hors ligne. Certaines informations peuvent ne pas Ãªtre Ã  jour.
        </div>
      )}

      {notice && (
        <div role="status" className="mx-auto mt-3 flex max-w-7xl items-center justify-between gap-3 px-4 text-sm text-amber-800">
          <span>{notice}</span>
          <button onClick={() => setNotice("")} aria-label="Fermer le message">
            <X size={16} />
          </button>
        </div>
      )}

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <section className="hero-shell relative isolate mt-5 overflow-hidden rounded-[30px] bg-gradient-to-br from-emerald-700 via-green-700 to-teal-900 px-5 py-8 text-white shadow-xl shadow-emerald-950/10 sm:mt-7 sm:rounded-[36px] sm:px-10 sm:py-12 lg:px-14 lg:py-14">
          <div className="hero-grid-pattern pointer-events-none absolute inset-0 -z-10 opacity-60" />
          <div className="hero-float pointer-events-none absolute -right-20 -top-28 -z-10 h-80 w-80 rounded-full bg-lime-300/20 blur-3xl" />
          <div className="hero-drift pointer-events-none absolute -bottom-28 left-[30%] -z-10 h-72 w-72 rounded-full bg-cyan-300/20 blur-3xl" />
          <div className="hero-float pointer-events-none absolute right-[17%] top-8 hidden h-12 w-12 rounded-2xl border border-white/20 bg-white/10 backdrop-blur-sm sm:block" />
          <div className="hero-drift pointer-events-none absolute right-[8%] top-[48%] hidden h-10 w-10 rounded-full border border-white/25 bg-white/10 sm:block" />
          <Sparkles className="hero-sparkle pointer-events-none absolute right-[34%] top-[17%] hidden text-lime-200/80 lg:block" size={22} />

          <div className="relative grid items-center gap-10 lg:grid-cols-[1.2fr_.8fr]">
            <div>
              <div className="hero-enter inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-bold text-emerald-50 backdrop-blur-md sm:text-sm">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-lime-300 text-emerald-950">
                  <Sparkles size={14} />
                </span>
                DÃ©couvrez une nouvelle faÃ§on de magasiner
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-lime-300" />
              </div>

              <h1 className="hero-enter mt-5 max-w-2xl text-[34px] font-black leading-[1.1] tracking-[-.045em] sm:mt-6 sm:text-5xl lg:text-[58px]">
                Le bon produit.
                <br />
                <span className="relative mt-1 inline-block text-lime-200">
                  Le bon endroit.
                  <span className="absolute -bottom-1 left-0 h-1 w-full origin-left rounded-full bg-lime-200/60" />
                </span>
              </h1>

              <p className="hero-enter-delay mt-5 max-w-xl text-sm leading-7 text-emerald-50/90 sm:text-base">
                Bienvenue sur Marchiva. Explorez les produits, dÃ©couvrez les boutiques et comparez les offres pour trouver ce quâ€™il vous faut, prÃ¨s de chez vous.
              </p>

              <div className="hero-enter-delay mt-7 flex flex-wrap gap-3 sm:mt-8">
                <Link href="/recherche" className="marketsev-button hero-glow inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3.5 text-sm font-extrabold text-emerald-900 shadow-lg sm:px-6">
                  <Search size={18} />
                  Trouver un produit
                  <ArrowRight size={16} />
                </Link>
                <Link href="/autour-de-moi" className="marketsev-button inline-flex items-center justify-center gap-2 rounded-2xl border border-white/30 bg-white/10 px-5 py-3.5 text-sm font-bold text-white backdrop-blur-md hover:bg-white/20 sm:px-6">
                  <Compass size={18} />
                  Autour de moi
                </Link>
              </div>

              <div className="hero-enter-late mt-7 flex flex-wrap items-center gap-x-5 gap-y-3 text-xs font-semibold text-emerald-50/90 sm:mt-8 sm:text-sm">
                <span className="inline-flex items-center gap-2"><CheckCircle2 size={16} className="text-lime-200" /> Boutiques locales</span>
                <span className="inline-flex items-center gap-2"><CheckCircle2 size={16} className="text-lime-200" /> Offres Ã  dÃ©couvrir</span>
              </div>
            </div>

            <div className="relative hidden min-h-[300px] items-center justify-center lg:flex">
              <div className="hero-float relative flex h-60 w-60 items-center justify-center rounded-[48px] border border-white/20 bg-white/[.09] shadow-2xl shadow-emerald-950/20 backdrop-blur-md">
                <div className="absolute inset-4 rounded-[36px] border border-dashed border-white/25" />
                <div className="hero-drift absolute inset-9 rounded-[30px] bg-gradient-to-br from-white/15 to-transparent" />
                <div className="relative flex h-32 w-32 items-center justify-center rounded-[34px] border border-white/60 bg-white shadow-2xl shadow-emerald-950/20">
                  <BrandMark />
                </div>
                <div className="hero-drift absolute -left-12 top-6 flex items-center gap-2.5 rounded-2xl border border-white/70 bg-white p-3 text-slate-800 shadow-xl">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800"><ShoppingBag size={20} /></span>
                  <span>
                    <span className="block text-xs font-extrabold">Vos trouvailles</span>
                    <span className="mt-1 block text-[10px] text-slate-500">En un seul endroit</span>
                  </span>
                </div>
                <div className="hero-float absolute -bottom-4 -right-9 flex items-center gap-2.5 rounded-2xl border border-white/70 bg-white p-3 text-slate-800 shadow-xl">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700"><Star size={20} /></span>
                  <span>
                    <span className="block text-xs font-extrabold">Explorez librement</span>
                    <span className="mt-1 block text-[10px] text-slate-500">Ã€ votre rythme</span>
                  </span>
                </div>
              </div>
              <div className="hero-sparkle absolute right-5 top-3 text-lime-200"><Sparkles size={25} /></div>
              <div className="hero-float absolute bottom-5 left-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-white/10 text-white backdrop-blur-sm"><Zap size={19} /></div>
            </div>
          </div>
        </section>

        <section className="section-reveal mt-10 sm:mt-12">
          <div className="mb-5 flex items-end justify-between gap-3 sm:mb-6">
            <div>
              <p className="mb-1.5 flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[.18em] text-emerald-700 sm:text-[11px]">
                <Sparkles size={14} /> Ã€ explorer
              </p>
              <h2 className="text-xl font-black tracking-tight text-slate-900 sm:text-2xl">
                Parcourir les catÃ©gories
              </h2>
              <p className="mt-1.5 text-sm text-slate-500">
                Trouvez rapidement ce qui vous intÃ©resse.
              </p>
            </div>
            <button
              onClick={() => setShowAllCategories((current) => !current)}
              className="see-all-button mb-1 shrink-0 rounded-full px-3 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-50 sm:text-sm"
            >
              {showAllCategories ? "RÃ©duire" : "Tout voir"}
              <ChevronDown size={14} className={`ml-1 inline transition-transform ${showAllCategories ? "rotate-180" : ""}`} />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4 lg:grid-cols-8">
            {visibleCategories.map((category, index) => {
              const Icon = category.icon;

              return (
                <button
                  key={category.name}
                  onClick={() => openCategory(category.name)}
                  className="category-card group flex min-h-[132px] flex-col items-start justify-between rounded-[23px] border border-slate-200/70 bg-white p-3.5 text-left shadow-sm sm:min-h-[145px] sm:p-4"
                  style={{ animationDelay: `${index * 45}ms` }}
                >
                  <span className={`category-icon flex h-11 w-11 items-center justify-center rounded-2xl ${category.background} ${category.color}`}>
                    <Icon size={22} />
                  </span>
                  <span className="mt-4 block w-full">
                    <span className="flex items-center justify-between gap-1 text-xs font-extrabold text-slate-800 transition group-hover:text-emerald-800 sm:text-sm">
                      {category.name}
                      <ChevronRight size={14} className="shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-emerald-700" />
                    </span>
                    <span className="mt-1.5 hidden text-[10px] leading-4 text-slate-400 xl:block">
                      {category.description}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="section-reveal mt-11 sm:mt-14">
          <SectionHeading
            eyebrow="Ã€ ne pas manquer"
            title="Produits populaires"
            subtitle="Des articles Ã  dÃ©couvrir sur Marchiva"
            icon={<TrendingUp size={22} />}
            action={() => router.push("/produits")}
          />

          {loading ? (
            <div className="horizontal-scroll flex gap-3 overflow-x-auto pb-4">
              {Array.from({ length: 5 }).map((_, index) => <SkeletonProduct key={index} />)}
            </div>
          ) : popularProducts.length > 0 ? (
            <div className="horizontal-scroll flex gap-3 overflow-x-auto pb-5 pt-1">
              {popularProducts.map((product, index) => (
                <ProductCard key={product.id} product={product} index={index} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<Package size={28} />}
              title="Les produits arrivent bientÃ´t"
              description="Les produits des boutiques actives apparaÃ®tront ici."
              href="/recherche"
              action="Explorer le marchÃ©"
            />
          )}
        </section>

        <section className="section-reveal mt-10 sm:mt-12">
          <SectionHeading
            eyebrow="Tout juste ajoutÃ©s"
            title="DerniÃ¨res nouveautÃ©s"
            subtitle="DÃ©couvrez les produits rÃ©cemment publiÃ©s"
            icon={<Zap size={21} />}
            blue
            action={() => router.push("/produits")}
          />

          {loading ? (
            <div className="horizontal-scroll flex gap-3 overflow-x-auto pb-4">
              {Array.from({ length: 5 }).map((_, index) => <SkeletonProduct key={index} />)}
            </div>
          ) : recentProducts.length > 0 ? (
            <div className="horizontal-scroll flex gap-3 overflow-x-auto pb-5 pt-1">
              {recentProducts.map((product, index) => (
                <ProductCard key={product.id} product={product} index={index} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<Package size={28} />}
              title="Aucune nouveautÃ© pour le moment"
              description="Revenez bientÃ´t pour dÃ©couvrir les derniers ajouts."
              href="/produits"
              action="Voir les produits"
            />
          )}
        </section>

        <section className="section-reveal mt-10 sm:mt-12">
          <SectionHeading
            eyebrow="Commerces Ã  dÃ©couvrir"
            title="Boutiques populaires"
            subtitle="DÃ©couvrez les vendeurs et leurs produits"
            icon={<Store size={21} />}
            action={() => router.push("/boutiques")}
          />

          {loading ? (
            <div className="horizontal-scroll flex gap-3 overflow-x-auto pb-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="w-[190px] shrink-0 rounded-[25px] border border-slate-100 bg-white p-2.5">
                  <div className="marketsev-skeleton h-32 rounded-[19px]" />
                  <div className="space-y-3 px-1.5 py-4">
                    <div className="marketsev-skeleton h-3 w-4/5 rounded-full" />
                    <div className="marketsev-skeleton h-3 w-3/5 rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : stores.length > 0 ? (
            <div className="horizontal-scroll flex gap-3 overflow-x-auto pb-5 pt-1">
              {stores.slice(0, 12).map((store, index) => (
                <StoreCard key={store.id} store={store} index={index} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<Store size={28} />}
              title="Les boutiques seront bientÃ´t ici"
              description="Les boutiques actives seront prÃ©sentÃ©es dans cette rubrique."
              href="/boutiques"
              action="DÃ©couvrir les boutiques"
            />
          )}
        </section>

        <section className="section-reveal mt-10 sm:mt-12">
          <div className="mb-5">
            <p className="mb-1.5 flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[.18em] text-emerald-700 sm:text-[11px]">
              <Compass size={14} /> AccÃ¨s rapide
            </p>
            <h2 className="text-xl font-black tracking-tight text-slate-900 sm:text-2xl">
              Explorez Marchiva
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Retrouvez vos rubriques prÃ©fÃ©rÃ©es en un instant.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <QuickAction icon={<Package size={21} />} title="Tous les produits" description="Parcourez le catalogue" href="/produits" color="bg-emerald-50 text-emerald-800" />
            <QuickAction icon={<Store size={21} />} title="Boutiques" description="Trouvez vos vendeurs" href="/boutiques" color="bg-blue-50 text-blue-800" />
            <QuickAction icon={<MapPin size={21} />} title="Autour de moi" description="Explorez les environs" href="/autour-de-moi" color="bg-orange-50 text-orange-800" />
            <QuickAction icon={<Heart size={21} />} title="Mes favoris" description="Retrouvez vos prÃ©fÃ©rÃ©s" href="/favoris" color="bg-rose-50 text-rose-800" />
          </div>
        </section>

        <div className="section-reveal my-9 flex justify-center sm:my-11">
          <button
            onClick={refresh}
            disabled={refreshing}
            className="marketsev-button inline-flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-bold text-slate-700 shadow-sm disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            {refreshing ? "Actualisation en cours..." : "Actualiser les donnÃ©es"}
          </button>
        </div>

        <footer className="section-reveal mb-3 overflow-hidden rounded-[28px] border border-slate-200/80 bg-white">
          <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[1.25fr_1fr] lg:p-10">
            <div>
              <Link href="/" className="inline-flex items-center gap-3">
                <BrandMark />
                <span>
                  <span className="block text-xl font-black tracking-[-.04em] text-slate-900">
                    Marchiva<span className="text-emerald-500">.</span>
                  </span>
                  <span className="mt-1 block text-[10px] font-bold uppercase tracking-[.15em] text-slate-400">
                    Le marchÃ© Ã  portÃ©e de main
                  </span>
                </span>
              </Link>
              <p className="mt-5 max-w-md text-sm leading-7 text-slate-500">
                DÃ©couvrez des produits, explorez les boutiques et trouvez ce dont vous avez besoin grÃ¢ce Ã  une expÃ©rience de recherche simple et pratique.
              </p>
              <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white"><Check size={14} /></span>
                Votre marchÃ©, partout avec vous.
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6 sm:grid-cols-3">
              <div>
                <h3 className="mb-4 text-[10px] font-extrabold uppercase tracking-[.16em] text-slate-800">DÃ©couvrir</h3>
                <div className="flex flex-col items-start gap-3.5">
                  <FooterLink href="/recherche">Recherche</FooterLink>
                  <FooterLink href="/produits">Produits</FooterLink>
                  <FooterLink href="/boutiques">Boutiques</FooterLink>
                </div>
              </div>
              <div>
                <h3 className="mb-4 text-[10px] font-extrabold uppercase tracking-[.16em] text-slate-800">Mon espace</h3>
                <div className="flex flex-col items-start gap-3.5">
                  <FooterLink href="/favoris">Mes favoris</FooterLink>
                  <FooterLink href="/profil">Mon profil</FooterLink>
                  <FooterLink href="/notifications">Notifications</FooterLink>
                </div>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <h3 className="mb-4 text-[10px] font-extrabold uppercase tracking-[.16em] text-slate-800">Ã€ proximitÃ©</h3>
                <div className="flex flex-col items-start gap-3.5">
                  <FooterLink href="/autour-de-moi">Autour de moi</FooterLink>
                  <FooterLink href="/recherche">Trouver un produit</FooterLink>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2 border-t border-slate-100 bg-slate-50/80 px-6 py-4 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <span>Â© {new Date().getFullYear()} Marchiva. Tous droits rÃ©servÃ©s.</span>
            <span className="font-medium">PensÃ© pour faciliter vos achats.</span>
          </div>
        </footer>
      </div>

      <nav aria-label="Navigation mobile" className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200/80 bg-white/95 px-2 pb-[max(env(safe-area-inset-bottom),8px)] pt-1 backdrop-blur-2xl md:hidden">
        <div className="mx-auto flex max-w-lg items-center justify-around">
          <MobileNavItem href="/" icon={<Home size={20} />} label="Accueil" active />
          <MobileNavItem href="/recherche" icon={<Search size={20} />} label="Recherche" />
          <MobileNavItem href="/autour-de-moi" icon={<Compass size={20} />} label="Autour" />
          <MobileNavItem href="/favoris" icon={<Heart size={20} />} label="Favoris" />
          <MobileNavItem href="/profil" icon={<UserRound size={20} />} label="Profil" />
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
    <div className="empty-state rounded-[26px] border border-dashed border-slate-200 bg-white px-5 py-10 text-center sm:py-12">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-[22px] bg-emerald-50 text-emerald-700">
        {icon}
      </span>
      <h3 className="mt-4 text-base font-extrabold text-slate-800">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">{description}</p>
      <Link href={href} className="marketsev-button mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white">
        {action} <ArrowRight size={15} />
      </Link>
    </div>
  );
}
