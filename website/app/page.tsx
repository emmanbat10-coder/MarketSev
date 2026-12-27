"use client";

import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bell,
  ChevronRight,
  Heart,
  MapPin,
  Package,
  RefreshCw,
  Search,
  Store,
  UserRound,
  WifiOff,
  X,
} from "lucide-react";
import { supabase } from "../lib/supabase";

/* ---------------------------------- Types --------------------------------- */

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
};

type StoreItem = {
  id: number | string;
  nom_boutique?: string | null;
  ville?: string | null;
  image?: string | null;
};

type Rates = Record<string, number>;

/* -------------------------------- Constantes ------------------------------ */

const CATEGORIES = [
  { name: "Montres", image: "/icons/icone-01.jpeg" },
  { name: "Mode", image: "/icons/icone-02.jpeg" },
  { name: "Électronique", image: "/icons/icone-03.jpeg" },
  { name: "Électroménager", image: "/icons/icone-04.jpeg" },
  { name: "Chaussures", image: "/icons/icone-05.jpeg" },
  { name: "Beauté", image: "/icons/icone-06.jpeg" },
  { name: "Téléphones", image: "/icons/icone-07.jpeg" },
  { name: "Alimentation", image: "/icons/icone-08.jpeg" },
  { name: "Sacs", image: "/icons/icone-09.jpeg" },
];

const QUICK_LINKS = [
  { href: "/boutiques", title: "Boutiques", desc: "Trouvez vos vendeurs", Icon: Store },
  { href: "/autour-de-moi", title: "Autour de moi", desc: "Explorez les environs", Icon: MapPin },
  { href: "/favoris", title: "Mes favoris", desc: "Retrouvez vos préférés", Icon: Heart },
  { href: "/recherche", title: "Recherche", desc: "Trouvez un produit", Icon: Search },
];

const STEPS = [
  { title: "Cherchez", text: "Tapez le nom d'un article ou choisissez une catégorie." },
  { title: "Comparez", text: "Regardez les prix proposés par les différentes boutiques." },
  { title: "Visitez la boutique", text: "Ouvrez sa page pour découvrir ses autres articles." },
];

const WHATSAPP_URL = "https://chat.whatsapp.com/GAfyDJnXzVaH3mson6xAys?s=cl&p=a&ilr=1";
const WHATSAPP_ICON = "/assets/image/whatsapp-logo-icon-isolated-on-transparent-background-free-png.png";
const GMAIL_ICON = "/assets/image/gmail-icon-free-png.png";

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=75";
const EMPTY_PIXEL = "data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==";

const PRODUCT_GRID = "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 xl:grid-cols-6";
const STORE_GRID = "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4";

const priceFormatter = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });

/* --------------------------------- Helpers -------------------------------- */

function getProductName(product: Product) {
  return product.nom || product.name || "Produit";
}

function getImageSources(product: Product): string[] {
  const value = String(product.image1 || product.image || product.image_url || "").trim();
  if (!value) return [];
  if (/^(https?:|data:|blob:)/i.test(value) || value.startsWith("/")) return [value];

  const path = value.replace(/^\/+/, "").replace(/^products\//i, "");
  const urls = ["products", "product-images", "images"].map(
    (bucket) => supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl
  );
  return Array.from(new Set(urls.filter(Boolean)));
}

// Le taux (francs pour 1 $) est celui fixé par chaque boutique
function getPrice(product: Product, rate?: number) {
  const prix = Number(product.prix) || 0;
  const prixCdf = Number(product.prix_cdf) || 0;
  const isCdf = (product.monnaie || "").toUpperCase().includes("CDF");
  const fc = (value: number) => `${priceFormatter.format(Math.round(value))} FC`;
  const usd = (value: number) => `${priceFormatter.format(value)} $`;

  const cdfAmount = isCdf ? prixCdf || prix : prix > 0 ? 0 : prixCdf;
  if (cdfAmount > 0) {
    return { main: fc(cdfAmount), secondary: rate ? `≈ ${usd(cdfAmount / rate)}` : "" };
  }
  if (prix > 0) {
    const converted = rate ? prix * rate : prixCdf;
    return converted > 0
      ? { main: fc(converted), secondary: `≈ ${usd(prix)}` }
      : { main: usd(prix), secondary: "" };
  }
  return null;
}

function getProductQuality(product: Product) {
  let score = 0;
  if (getImageSources(product).length > 0) score += 5;
  if (getProductName(product) !== "Produit") score += 2;
  if (product.description?.trim()) score += 1;
  if (product.category || product.categorie) score += 1;
  if (getPrice(product)) score += 1;
  return score;
}

function sortPopularProducts(items: Product[]) {
  return items
    .map((product) => ({
      product,
      score: getProductQuality(product),
      date: new Date(product.created_at || 0).getTime(),
    }))
    .sort((a, b) => b.score - a.score || b.date - a.date)
    .map((entry) => entry.product);
}

function subscribeNetwork(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function useOnline() {
  return useSyncExternalStore(subscribeNetwork, () => navigator.onLine, () => true);
}

/* ------------------------------- Composants ------------------------------- */

function Brand() {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="Marchiva, accueil">
      <img src="/logo-marchiva.jpeg" alt="" width={40} height={40} className="h-10 w-10 rounded-xl bg-white object-contain" />
      <span className="text-xl font-extrabold tracking-tight text-neutral-900">
        Marchiva<span className="text-emerald-600">.</span>
      </span>
    </Link>
  );
}

function SearchForm({ className = "" }: { className?: string }) {
  const router = useRouter();
  const [search, setSearch] = useState("");

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = search.trim();
    router.push(query ? `/recherche?q=${encodeURIComponent(query)}` : "/recherche");
  };

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className={`items-center gap-2 rounded-xl border-2 border-emerald-600/20 bg-white py-1 pl-3 pr-1 transition focus-within:border-emerald-600 ${className}`}
    >
      <Search size={18} className="shrink-0 text-emerald-700" />
      <input
        type="search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Que recherchez-vous ?"
        aria-label="Rechercher un produit ou une boutique"
        className="w-full min-w-0 bg-transparent py-1.5 text-base text-neutral-900 outline-none placeholder:text-neutral-400 md:text-sm [&::-webkit-search-cancel-button]:hidden"
      />
      {search && (
        <button type="button" onClick={() => setSearch("")} aria-label="Effacer la recherche" className="p-1 text-neutral-400 hover:text-neutral-700">
          <X size={16} />
        </button>
      )}
      <button type="submit" aria-label="Lancer la recherche" className="flex h-9 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white hover:bg-emerald-700">
        <ArrowRight size={17} />
      </button>
    </form>
  );
}

function SectionTitle({ title, subtitle, href }: { title: string; subtitle: string; href?: string }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-3">
      <div className="min-w-0 border-l-4 border-emerald-600 pl-3">
        <h2 className="text-xl font-extrabold tracking-tight text-neutral-900 sm:text-2xl">{title}</h2>
        <p className="mt-0.5 text-sm text-neutral-600">{subtitle}</p>
      </div>
      {href && (
        <Link href={href} className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 sm:text-sm">
          Voir tout <ChevronRight size={15} />
        </Link>
      )}
    </div>
  );
}

function ProductImage({ sources, alt }: { sources: string[]; alt: string }) {
  const [attempt, setAttempt] = useState(0);
  const source = sources[attempt];

  if (!source) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 bg-emerald-50 text-emerald-700">
        <Package size={30} strokeWidth={1.5} />
        <span className="text-xs">Photo à venir</span>
      </div>
    );
  }

  return (
    <img
      key={source}
      src={source}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setAttempt((value) => value + 1)}
      className="h-full w-full object-contain p-2 transition duration-300 group-hover:scale-105"
    />
  );
}

const ProductCard = memo(function ProductCard({ product, rate }: { product: Product; rate?: number }) {
  const sources = getImageSources(product);
  const name = getProductName(product);
  const price = getPrice(product, rate);
  const category = product.category || product.categorie;

  return (
    <Link
      href={`/produits/${product.id}`}
      className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white transition hover:-translate-y-1 hover:border-emerald-500 hover:shadow-xl hover:shadow-emerald-900/10"
    >
      <div className="relative aspect-square overflow-hidden border-b border-neutral-100 bg-white">
        <ProductImage key={sources.join("|")} sources={sources} alt={name} />
        {category && (
          <span className="absolute left-2 top-2 max-w-[85%] truncate rounded-md bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-800">
            {category}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-3">
        <h3 className="line-clamp-2 min-h-10 text-[15px] font-extrabold leading-5 text-neutral-900">{name}</h3>
        {product.description && (
          <p className="mt-1 line-clamp-1 text-xs text-neutral-500">{product.description}</p>
        )}
        <div className="mt-auto pt-2">
          <p className={`font-extrabold text-emerald-700 ${price ? "text-lg" : "text-sm"}`}>
            {price ? price.main : "Prix sur demande"}
          </p>
          <p className="min-h-4 text-xs font-semibold text-neutral-500">{price?.secondary}</p>
        </div>
      </div>
    </Link>
  );
});

function StoreImage({ src, alt }: { src?: string | null; alt: string }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="flex h-full items-center justify-center text-emerald-700">
        <Store size={32} strokeWidth={1.5} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
    />
  );
}

function StoreCard({ store }: { store: StoreItem }) {
  const name = store.nom_boutique || "Boutique";

  return (
    <Link href={`/boutiques/${store.id}`} className="group min-w-0 overflow-hidden rounded-2xl border border-neutral-200 bg-white transition hover:border-emerald-500 hover:shadow-lg">
      <div className="aspect-[5/3] overflow-hidden bg-emerald-50">
        <StoreImage key={store.image || ""} src={store.image} alt={name} />
      </div>
      <div className="p-3">
        <h3 className="line-clamp-1 text-[15px] font-extrabold text-neutral-900">{name}</h3>
        <p className="mt-1 flex items-center gap-1 text-xs text-neutral-600">
          <MapPin size={13} className="shrink-0 text-emerald-700" />
          <span className="line-clamp-1">{store.ville || "RDC"}</span>
        </p>
        <span className="mt-3 flex items-center justify-center gap-1 rounded-lg bg-emerald-50 py-2 text-xs font-bold text-emerald-800 group-hover:bg-emerald-600 group-hover:text-white">
          Visiter <ArrowRight size={13} />
        </span>
      </div>
    </Link>
  );
}

function EmptyState({ title, description, href, action }: { title: string; description: string; href: string; action: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-emerald-300 bg-white px-5 py-10 text-center">
      <h3 className="font-bold text-neutral-900">{title}</h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-neutral-600">{description}</p>
      <Link href={href} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700">
        {action} <ArrowRight size={15} />
      </Link>
    </div>
  );
}

function Skeletons({ count, grid, ratio }: { count: number; grid: string; ratio: string }) {
  return (
    <div className={grid} aria-busy="true" aria-label="Chargement">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="animate-pulse rounded-2xl border border-neutral-200 bg-white p-2">
          <div className={`${ratio} rounded-xl bg-emerald-50`} />
          <div className="mt-3 h-4 w-4/5 rounded bg-neutral-100" />
          <div className="mt-2 h-4 w-1/2 rounded bg-neutral-100" />
        </div>
      ))}
    </div>
  );
}

function ProductSection({
  title,
  subtitle,
  products,
  rates,
  loading,
  emptyTitle,
  emptyText,
}: {
  title: string;
  subtitle: string;
  products: Product[];
  rates: Rates;
  loading: boolean;
  emptyTitle: string;
  emptyText: string;
}) {
  return (
    <section className="mt-12 sm:mt-16">
      <SectionTitle title={title} subtitle={subtitle} href="/produits" />
      {loading ? (
        <Skeletons count={12} grid={PRODUCT_GRID} ratio="aspect-square" />
      ) : products.length ? (
        <div className={PRODUCT_GRID}>
          {products.map((product) => (
            <ProductCard key={product.id} product={product} rate={rates[String(product.store_id)]} />
          ))}
        </div>
      ) : (
        <EmptyState title={emptyTitle} description={emptyText} href="/recherche" action="Explorer le marché" />
      )}
    </section>
  );
}

function ContactButtons() {
  const style =
    "inline-flex items-center gap-3 rounded-xl border border-neutral-200 bg-white px-5 py-3 text-sm font-bold text-neutral-800 transition hover:border-emerald-500 hover:shadow-md";

  return (
    <div className="flex flex-wrap gap-3">
      <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className={style}>
        <img src={WHATSAPP_ICON} alt="" width={28} height={28} className="h-7 w-7 object-contain" />
        WhatsApp
      </a>
      <a href="mailto:marketrdc7@gmail.com" className={style}>
        <img src={GMAIL_ICON} alt="" width={28} height={28} className="h-7 w-7 object-contain" />
        Gmail
      </a>
    </div>
  );
}

function FooterColumn({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <h3 className="mb-3 text-sm font-bold text-neutral-900">{title}</h3>
      <div className="flex flex-col items-start gap-2.5">
        {links.map(([href, label]) => (
          <Link key={label} href={href} className="text-sm text-neutral-600 hover:text-emerald-700">
            {label}
          </Link>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------- Page ---------------------------------- */

export default function HomePage() {
  const online = useOnline();
  const [products, setProducts] = useState<Product[]>([]);
  const [stores, setStores] = useState<StoreItem[]>([]);
  const [rates, setRates] = useState<Rates>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState("");

  const loadHomeData = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setNotice("");

    const errorMessage = "Les informations ne sont pas disponibles. Vérifiez votre connexion puis réessayez.";

    try {
      const { data: activeRows, error: activeError } = await supabase.rpc("get_active_store_ids");
      if (activeError) throw activeError;

      const activeIds = (activeRows || [])
        .map((row: { store_id?: number | string | null }) => row.store_id)
        .filter((id: number | string | null | undefined): id is number | string => id != null);

      if (!activeIds.length) {
        setProducts([]);
        setStores([]);
        return;
      }

      const [productResult, storeResult, rateResult] = await Promise.all([
        supabase
          .from("products")
          .select("*")
          .eq("disponible", true)
          .eq("status", "active")
          .in("store_id", activeIds)
          .order("created_at", { ascending: false })
          .limit(80),
        supabase
          .from("stores")
          .select("id, nom_boutique, ville, image")
          .in("id", activeIds)
          .order("created_at", { ascending: false })
          .limit(12),
        supabase.from("stores").select("id, taux_change").in("id", activeIds),
      ]);

      if (rateResult.error) console.error(rateResult.error);
      else {
        setRates(
          Object.fromEntries(
            (rateResult.data || []).map((s) => [String(s.id), Number(s.taux_change) || 0])
          )
        );
      }

      if (productResult.error) console.error(productResult.error);
      else setProducts((productResult.data || []) as Product[]);

      if (storeResult.error) console.error(storeResult.error);
      else setStores((storeResult.data || []) as StoreItem[]);

      if (productResult.error || storeResult.error) setNotice(errorMessage);
    } catch (error) {
      console.error("Erreur chargement accueil Marchiva :", error);
      setNotice(errorMessage);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadHomeData();
  }, [loadHomeData]);

  const popularProducts = useMemo(() => sortPopularProducts(products).slice(0, 12), [products]);
  const recentProducts = useMemo(() => products.slice(0, 12), [products]);

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#f6fbf8] text-neutral-900 [color-scheme:only_light]">
      <header className="sticky top-0 z-40 border-b border-emerald-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
          <Brand />
          <SearchForm className="mx-auto hidden w-full max-w-xl md:flex" />
          <nav className="ml-auto flex shrink-0 items-center gap-1" aria-label="Mon espace">
            {[
              { href: "/notifications", label: "Notifications", Icon: Bell },
              { href: "/favoris", label: "Mes favoris", Icon: Heart },
              { href: "/profil", label: "Mon profil", Icon: UserRound },
            ].map(({ href, label, Icon }) => (
              <Link key={href} href={href} aria-label={label} className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-800 hover:bg-emerald-100">
                <Icon size={19} />
              </Link>
            ))}
          </nav>
        </div>
        <div className="px-4 pb-3 md:hidden">
          <SearchForm className="flex" />
        </div>
      </header>

      {!online && (
        <div className="flex items-center justify-center gap-2 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800">
          <WifiOff size={15} /> Vous êtes hors ligne. Certaines informations peuvent ne pas être à jour.
        </div>
      )}

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {notice && (
          <div role="status" className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice("")} aria-label="Fermer le message">
              <X size={16} />
            </button>
          </div>
        )}

        {/* Bannière */}
        <section className="mt-4 grid overflow-hidden rounded-3xl bg-emerald-700 text-white shadow-xl shadow-emerald-700/20 sm:mt-6 lg:min-h-[420px] lg:grid-cols-2">
          <div className="flex flex-col justify-center px-6 py-10 sm:px-10 sm:py-14 lg:px-14">
            <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
              Le bon produit,
              <br />
              <span className="text-emerald-200">près de chez vous.</span>
            </h1>
            <p className="mt-5 max-w-md text-base leading-7 text-emerald-50">
              Explorez les boutiques locales et comparez leurs offres, sans créer de compte.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/recherche" className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-emerald-800 hover:bg-emerald-50">
                Trouver un produit <ArrowRight size={16} />
              </Link>
              <Link href="/autour-de-moi" className="inline-flex items-center gap-2 rounded-xl border border-white/50 px-6 py-3 text-sm font-bold hover:bg-white/10">
                <MapPin size={16} /> Autour de moi
              </Link>
            </div>
          </div>
          <picture className="relative hidden lg:block">
            <source media="(min-width: 1024px)" srcSet={HERO_IMAGE} />
            <img src={EMPTY_PIXEL} alt="Personnes faisant du shopping" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
          </picture>
        </section>

        {/* Catégories en rectangles */}
        <section className="mt-10 sm:mt-14">
          <SectionTitle title="Catégories" subtitle="Trouvez rapidement ce qui vous intéresse" />
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5 sm:gap-3 lg:grid-cols-9">
            {CATEGORIES.map((category) => (
              <Link
                key={category.name}
                href={`/recherche?q=${encodeURIComponent(category.name)}`}
                className="group min-w-0 overflow-hidden rounded-xl border border-neutral-200 bg-white transition hover:-translate-y-0.5 hover:border-emerald-500 hover:shadow-md"
              >
                <span className="flex aspect-[4/3] items-center justify-center bg-white p-2">
                  <img src={category.image} alt="" loading="lazy" decoding="async" className="h-full w-full object-contain transition group-hover:scale-105" />
                </span>
                <span className="block truncate border-t border-emerald-100 bg-emerald-50 px-1 py-2 text-center text-[11px] font-bold text-emerald-900 sm:text-xs">
                  {category.name}
                </span>
              </Link>
            ))}
          </div>
        </section>

        <ProductSection
          title="Produits populaires"
          subtitle="Des articles bien renseignés et récemment publiés"
          products={popularProducts}
          rates={rates}
          loading={loading}
          emptyTitle="Les produits arrivent bientôt"
          emptyText="Les produits des boutiques actives apparaîtront ici."
        />

        <ProductSection
          title="Dernières nouveautés"
          subtitle="Les produits récemment publiés"
          products={recentProducts}
          rates={rates}
          loading={loading}
          emptyTitle="Aucune nouveauté pour le moment"
          emptyText="Revenez bientôt pour découvrir les derniers ajouts."
        />

        {/* Boutiques */}
        <section className="mt-12 sm:mt-16">
          <SectionTitle title="Boutiques populaires" subtitle="Parcourez les boutiques librement" href="/boutiques" />
          {loading ? (
            <Skeletons count={8} grid={STORE_GRID} ratio="aspect-[5/3]" />
          ) : stores.length ? (
            <div className={STORE_GRID}>
              {stores.slice(0, 8).map((store) => <StoreCard key={store.id} store={store} />)}
            </div>
          ) : (
            <EmptyState title="Les boutiques seront bientôt ici" description="Les boutiques actives seront présentées dans cette rubrique." href="/boutiques" action="Découvrir les boutiques" />
          )}
        </section>

        {/* Comment ça marche */}
        <section className="mt-12 sm:mt-16">
          <SectionTitle title="Comment ça marche" subtitle="Trois étapes simples" />
          <ol className="grid gap-3 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className="flex gap-4 rounded-2xl border border-neutral-200 bg-white p-5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-600 font-extrabold text-white">
                  {index + 1}
                </span>
                <span>
                  <strong className="block font-extrabold text-neutral-900">{step.title}</strong>
                  <span className="mt-1 block text-sm text-neutral-600">{step.text}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        {/* Accès rapide */}
        <section className="mt-12 grid grid-cols-2 gap-3 sm:mt-16 lg:grid-cols-4">
          {QUICK_LINKS.map(({ href, title, desc, Icon }) => (
            <Link key={href} href={href} className="rounded-2xl border border-emerald-100 bg-emerald-50 p-5 hover:border-emerald-500">
              <span className="flex h-11 w-14 items-center justify-center rounded-lg bg-white text-emerald-700">
                <Icon size={22} />
              </span>
              <strong className="mt-4 block text-sm font-extrabold text-neutral-900">{title}</strong>
              <span className="mt-1 block text-xs text-neutral-600">{desc}</span>
            </Link>
          ))}
        </section>

        {/* Espace commerçants */}
        <section className="mt-12 flex flex-col gap-5 rounded-3xl border-2 border-emerald-200 bg-emerald-50 p-6 sm:mt-16 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-2xl font-extrabold text-emerald-900">Vous êtes commerçant ?</h2>
            <p className="mt-2 max-w-md text-sm text-neutral-700">
              Écrivez-nous pour présenter vos articles sur Marchiva.
            </p>
          </div>
          <ContactButtons />
        </section>

        <div className="flex justify-center py-10">
          <button
            type="button"
            onClick={() => void loadHomeData(true)}
            disabled={refreshing || loading}
            className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-5 py-3 text-sm font-bold text-neutral-700 hover:border-emerald-500 hover:text-emerald-800 disabled:opacity-60"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            {refreshing ? "Actualisation..." : "Actualiser les données"}
          </button>
        </div>
      </div>

      <footer className="border-t-4 border-emerald-600 bg-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1.2fr_1fr] lg:px-8">
          <div>
            <Brand />
            <p className="mt-4 max-w-md text-sm leading-7 text-neutral-600">
              Votre marché, partout avec vous. Découvrez des produits et les boutiques qui les vendent.
            </p>
            <h3 className="mb-3 mt-5 text-sm font-bold text-neutral-900">Contactez-nous</h3>
            <ContactButtons />
          </div>
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3">
            <FooterColumn title="Découvrir" links={[["/recherche", "Recherche"], ["/produits", "Produits"], ["/boutiques", "Boutiques"]]} />
            <FooterColumn title="Mon espace" links={[["/favoris", "Mes favoris"], ["/profil", "Mon profil"], ["/notifications", "Notifications"]]} />
            <FooterColumn title="À proximité" links={[["/autour-de-moi", "Autour de moi"], ["/recherche", "Trouver un produit"]]} />
          </div>
        </div>
        <p className="border-t border-neutral-100 px-4 py-4 text-center text-xs text-neutral-500">
          © {new Date().getFullYear()} Marchiva. Tous droits réservés.
        </p>
      </footer>
    </main>
  );
}